import { describe, it, expect } from 'vitest';
import {
  attemptCreateSchema,
  attemptSaveSchema,
  attemptSubmitSchema,
  attemptViewSchema,
  type AttemptState,
} from '../../packages/contracts/src/assessment-attempt.js';
import {
  canonicalAttemptPatch,
  gradeAttempt,
  immutableAttempt,
  patchAttempt,
} from '../../apps/api/src/assessments/attempt-policy.js';
import { prepareAttemptPaper } from '../../apps/api/src/assessments/attempt-paper.js';
import { attemptFixture, attemptNow, attemptSeed } from '../fixtures/assessment-attempts.js';

describe('practice attempt contracts and deterministic policy', () => {
  it.each([
    { questionCount: 0 },
    { questionCount: 71 },
    { durationMinutes: 0 },
    { durationMinutes: 181 },
    { wrongAnswerPenaltyBps: -1 },
    { wrongAnswerPenaltyBps: 10001 },
    { score: 100 },
    { ownerUid: 'another-owner' },
    { startedAt: '2026-01-01T00:00:00Z' },
    { seed: attemptSeed },
  ])('rejects unbounded or privileged creation input %j', (patch) => {
    expect(attemptCreateSchema.safeParse({ ...attemptFixture().input, ...patch }).success).toBe(
      false,
    );
  });
  it('keeps NSCT Part A practice distinct, fixed-rule and within source count limits', () => {
    const value = {
      mode: 'nsct-part-a-practice',
      bank: { id: 'bank', version: 'v1' },
      programme: 'CS',
      questionCount: 60,
    };
    expect(attemptCreateSchema.safeParse(value).success).toBe(true);
    for (const patch of [
      { durationMinutes: 1 },
      { wrongAnswerPenaltyBps: 2500 },
      { questionCount: 100 },
      { programme: 'unknown' },
    ])
      expect(attemptCreateSchema.safeParse({ ...value, ...patch }).success).toBe(false);
  });
  it('strictly validates save/submit fields and duplicated selections, responses and flags', () => {
    const base = { expectedRevision: 0 },
      id = 'question';
    expect(attemptSubmitSchema.safeParse(base).success).toBe(true);
    expect(attemptSaveSchema.safeParse(base).success).toBe(false);
    expect(attemptSaveSchema.safeParse({ ...base, flaggedQuestionIds: [] }).success).toBe(true);
    for (const patch of [
      { answers: [{ questionId: id, selectedOptionIds: ['a', 'a'] }] },
      {
        answers: [
          { questionId: id, text: '' },
          { questionId: id, text: 'Changed' },
        ],
      },
      { flaggedQuestionIds: [id, id] },
      { answers: [{ questionId: id, text: 'x'.repeat(6001) }] },
      { answers: [{ questionId: id, selectedOptionIds: ['a'], score: 100 }] },
      { expectedRevision: -1 },
      { deadlineAt: '2099-01-01T00:00:00Z' },
    ])
      expect(attemptSubmitSchema.safeParse({ ...base, ...patch }).success).toBe(false);
  });
  it('canonicalizes retries without mutating the caller or trimming written evidence', () => {
    const input = {
      expectedRevision: 0,
      answers: [
        { questionId: 'z', selectedOptionIds: ['b', 'a'] },
        { questionId: 'a', text: '  exact draft\n' },
      ],
      flaggedQuestionIds: ['z', 'a'],
    };
    const before = structuredClone(input),
      result = canonicalAttemptPatch(input);
    expect(result.answers![0]).toEqual({ questionId: 'a', text: '  exact draft\n' });
    expect(result.answers![1]).toEqual({ questionId: 'z', selectedOptionIds: ['a', 'b'] });
    expect(result.flaggedQuestionIds).toEqual(['a', 'z']);
    expect(input).toEqual(before);
  });
  it('applies patches only to issued questions with compatible response types', () => {
    const f = attemptFixture();
    const result = patchAttempt(f.state, {
      expectedRevision: 0,
      answers: [
        { questionId: f.objective.question.id, selectedOptionIds: ['b'] },
        { questionId: f.subjective.question.id, text: 'My reason.' },
      ],
      flaggedQuestionIds: [f.subjective.question.id],
    });
    expect(result.answers).toHaveLength(2);
    expect(f.state.answers).toHaveLength(0);
    const invalid = [
      { answers: [{ questionId: 'unknown', selectedOptionIds: [] }] },
      { answers: [{ questionId: f.objective.question.id, selectedOptionIds: ['unknown'] }] },
      { answers: [{ questionId: f.objective.question.id, selectedOptionIds: ['a', 'b'] }] },
      { answers: [{ questionId: f.objective.question.id, text: 'Wrong response kind' }] },
      { answers: [{ questionId: f.subjective.question.id, selectedOptionIds: ['a'] }] },
      { flaggedQuestionIds: ['unknown'] },
    ];
    for (const input of invalid)
      expect(() => patchAttempt(f.state, { expectedRevision: 0, ...input })).toThrow();
  });
  it.each([{ selection: ['b'] }, { selection: ['a'] }, { selection: [] }])(
    'grades objective selection %j while leaving subjective work pending',
    ({ selection }) => {
      const f = attemptFixture(),
        state: AttemptState = {
          ...f.state,
          status: 'submitted',
          submittedAt: new Date(attemptNow.getTime() + 15000).toISOString(),
          submissionReason: 'manual',
          answers: [
            { questionId: f.objective.question.id, selectedOptionIds: selection },
            { questionId: f.subjective.question.id, text: 'My draft.' },
          ],
        };
      const result = gradeAttempt(state, f.prepared.keys);
      expect(result.objective.earnedUnits).toBe(
        selection[0] === 'b' ? 10000 : selection.length ? -2500 : 0,
      );
      expect(result.objective.byCourse[0]!.possibleUnits).toBe(10000);
      expect(result.objective.byTopic[0]!.possibleUnits).toBe(10000);
      expect(result.pendingSubjectiveCount).toBe(1);
      expect(
        result.questions.find((q) => q.questionId === f.subjective.question.id)!.earnedUnits,
      ).toBeNull();
      expect(result.elapsedSeconds).toBe(15);
      expect(result.masteryAwarded).toBe(false);
      expect(result.overallPass).toBeNull();
    },
  );
  it('keeps missing responses unanswered and subjective-only results ungraded', () => {
    const f = attemptFixture(),
      submitted: AttemptState = {
        ...f.state,
        status: 'submitted',
        submittedAt: f.state.deadlineAt,
        submissionReason: 'deadline',
      };
    expect(gradeAttempt(submitted, f.prepared.keys).objective.unanswered).toBe(1);
    const result = gradeAttempt({ ...submitted, questions: [f.subjective.question] }, []);
    expect(result.objective.percentage).toBeNull();
    expect(result.objective.possibleUnits).toBe(0);
    expect(result.pendingSubjectiveCount).toBe(1);
  });
  it('excludes mutable responses/revision from paper identity and forbids active result DTOs', () => {
    const f = attemptFixture(),
      state: AttemptState = {
        ...f.state,
        status: 'submitted',
        submittedAt: f.state.deadlineAt,
        submissionReason: 'deadline',
        revision: 1,
      };
    const result = gradeAttempt(state, f.prepared.keys);
    expect(immutableAttempt(state)).toEqual(immutableAttempt(f.state));
    expect(
      attemptViewSchema.safeParse({ ...f.state, result, serverTime: f.state.startedAt }).success,
    ).toBe(false);
    expect(
      attemptViewSchema.safeParse({ ...state, result: null, serverTime: state.deadlineAt }).success,
    ).toBe(false);
    expect(
      attemptViewSchema.safeParse({ ...state, result, serverTime: state.deadlineAt }).success,
    ).toBe(true);
  });
  it('prepares pinned mixed papers deterministically without altering the bank and rejects shortages/source mismatch', () => {
    const f = attemptFixture(),
      before = structuredClone(f.snapshot);
    expect(prepareAttemptPaper(f.input, f.snapshot, attemptSeed)).toEqual(f.prepared);
    expect(f.snapshot).toEqual(before);
    expect(f.prepared.keys[0]!.question).toEqual(
      f.prepared.paper.questions.find((q) => q.id === f.objective.question.id),
    );
    expect(() =>
      prepareAttemptPaper({ ...f.input, questionCount: 3 }, f.snapshot, attemptSeed),
    ).toThrow('fewer questions');
    expect(() =>
      prepareAttemptPaper(
        { mode: 'nsct-part-a-practice', bank: f.input.bank, programme: 'CS', questionCount: 60 },
        f.snapshot,
        attemptSeed,
      ),
    ).toThrow('active NSCT');
  });
});
