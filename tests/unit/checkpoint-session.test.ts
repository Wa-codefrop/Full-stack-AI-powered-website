import { describe, it, expect } from 'vitest';
import {
  checkpointSessionCreateSchema,
  checkpointSessionViewSchema,
  checkpointSessionStateSchema,
  checkpointSubmissionSchema,
} from '../../packages/contracts/src/checkpoint-session.js';
import {
  prepareCheckpointSession,
  gradeCheckpointSubmission,
} from '../../apps/api/src/assessments/checkpoint-session-policy.js';
import { immutableAttempt, patchAttempt } from '../../apps/api/src/assessments/attempt-policy.js';
import { checkpointSessionFixture } from '../fixtures/checkpoint-session.js';
describe('checkpoint session contracts and frozen paper', () => {
  it.each([
    { score: 100 },
    { ownerUid: 'other' },
    { durationMinutes: 1 },
    { minimumObjectivePercentage: 1 },
    { mode: 'practice' },
    { seed: 'x' },
    { startedAt: '2099-01-01T00:00:00Z' },
    { practicalGrades: [] },
  ])('rejects client-controlled checkpoint settings %j', (patch) => {
    expect(
      checkpointSessionCreateSchema.safeParse({ ...checkpointSessionFixture().input, ...patch })
        .success,
    ).toBe(false);
  });
  it('requires a memory map UUID and approved definition reference', () => {
    const f = checkpointSessionFixture();
    expect(checkpointSessionCreateSchema.parse(f.input)).toEqual(f.input);
    for (const patch of [
      { memoryMapId: 'bad' },
      { checkpoint: { id: 'bad!', version: 'v1' } },
      { checkpoint: { id: 'valid', version: 'v1', score: 100 } },
    ])
      expect(checkpointSessionCreateSchema.safeParse({ ...f.input, ...patch }).success).toBe(false);
  });
  it('pins all required questions/rubrics and deterministic private ordering without mutating publication material', () => {
    const f = checkpointSessionFixture(),
      before = structuredClone(f.material);
    const paper = prepareCheckpointSession(
      f.material,
      f.input.memoryMapId,
      '2026-12-06T09:00:00Z',
      f.prepared.seed,
    );
    expect(paper).toEqual(f.prepared);
    expect(f.material).toEqual(before);
    expect(paper.paper.questions.map((q) => q.id).sort()).toEqual(
      [...f.definition.objectiveQuestions, ...f.definition.practicalQuestions]
        .map((q) => q.id)
        .sort(),
    );
    expect(paper.paper.durationSeconds).toBe(1800);
    expect(JSON.stringify(paper.paper)).not.toContain('reviewerUid');
    expect(JSON.stringify(paper.paper)).not.toContain('"key"');
  });
  it('deduplicates reused rubrics and retains the original approved duration', () => {
    const f = checkpointSessionFixture(),
      material = structuredClone(f.material),
      q = {
        ...material.practical[0]!.question,
        id: 'another-practical',
        prompt: 'Give a second boundary example for this problem.',
      };
    material.definition.practicalQuestions.push({ id: q.id, version: q.version });
    material.practical.push({ question: q, rubric: material.practical[0]!.rubric });
    expect(
      prepareCheckpointSession(material, f.input.memoryMapId, f.state.approvedAt, f.prepared.seed)
        .paper.rubrics,
    ).toHaveLength(1);
  });
  it.each([3, 4, 5])(
    'grades %i correct objective responses without awarding practical marks or mastery',
    (correct) => {
      const f = checkpointSessionFixture();
      const state = patchAttempt(
        {
          ...f.state,
          status: 'submitted' as const,
          submittedAt: f.state.deadlineAt,
          submissionReason: 'deadline' as const,
        },
        {
          expectedRevision: 0,
          answers: [
            ...f.material.objective.map((q, i) => ({
              questionId: q.question.id,
              selectedOptionIds: i < correct ? ['b'] : ['a'],
            })),
            { questionId: f.subjective.question.id, text: '  My exact practical answer.\n' },
          ],
        },
      );
      const result = gradeCheckpointSubmission(state, f.prepared.material);
      expect(result.objective).toMatchObject({ percentage: correct * 20, passed: correct >= 4 });
      expect(result.outcome).toBe(
        correct >= 4 ? 'pending-practical-review' : 'needs-corrective-practice',
      );
      expect(result).toMatchObject({
        pendingPracticalCount: 1,
        evaluationStatus: 'not-evaluated',
        masteryAwarded: false,
        elapsedSeconds: 1800,
      });
      expect(result.questions.every((q) => q.correctOptionIds[0] === 'b')).toBe(true);
    },
  );
  it('keeps unanswered questions zero and prevents active result or fabricated practical grade DTOs', () => {
    const f = checkpointSessionFixture(),
      state = {
        ...f.state,
        status: 'submitted' as const,
        submittedAt: f.state.deadlineAt,
        submissionReason: 'deadline' as const,
      },
      result = gradeCheckpointSubmission(state, f.prepared.material);
    expect(result.objective.unanswered).toBe(5);
    expect(result.objective.earnedUnits).toBe(0);
    expect(
      checkpointSessionViewSchema.safeParse({ ...f.state, result, serverTime: f.state.startedAt })
        .success,
    ).toBe(false);
    expect(
      checkpointSessionViewSchema.safeParse({
        ...state,
        result: null,
        serverTime: state.deadlineAt,
      }).success,
    ).toBe(false);
    expect(
      checkpointSessionViewSchema.safeParse({ ...state, result, serverTime: state.deadlineAt })
        .success,
    ).toBe(true);
    expect(checkpointSubmissionSchema.safeParse({ ...result, masteryAwarded: true }).success).toBe(
      false,
    );
    expect(checkpointSubmissionSchema.safeParse({ ...result, outcome: 'passed' }).success).toBe(
      false,
    );
    expect(checkpointSubmissionSchema.safeParse({ ...result, practicalScore: 100 }).success).toBe(
      false,
    );
    expect(immutableAttempt(state)).toEqual(immutableAttempt(f.state));
  });
  it('rejects duplicate stored responses/flags and bounded state overflow', () => {
    const f = checkpointSessionFixture(),
      id = f.state.questions[0]!.id;
    for (const patch of [
      {
        answers: [
          { questionId: id, text: '' },
          { questionId: id, text: 'changed' },
        ],
      },
      { flaggedQuestionIds: [id, id] },
      { revision: 1002 },
      { questions: [] },
    ])
      expect(checkpointSessionStateSchema.safeParse({ ...f.state, ...patch }).success).toBe(false);
  });
});
