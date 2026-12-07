import { describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  checkpointAnswersSchema,
  checkpointDefinitionSchema,
  checkpointEvaluationsSchema,
  practicalEvaluationSchema,
} from '../../packages/contracts/src/checkpoint.js';
import {
  gradeCheckpoint,
  gradePractical,
  prepareCheckpoint,
  checkpointResponseDigest,
} from '../../apps/api/src/assessments/checkpoint-grading.js';
import { checkpointFixture } from '../fixtures/checkpoint.js';

describe('checkpoint definition and source binding', () => {
  it('accepts an approved interview rubric as the practical checkpoint component without executing work', () => {
    const f = checkpointFixture(),
      p = f.material.practical[0]!;
    p.question.kind = 'interview';
    p.rubric.kind = 'interview';
    expect(gradeCheckpoint(f.material, f.answers, [f.evaluationEntry]).outcome).toBe('passed');
  });
  it('uses explicit defaults and verified curriculum authority without modifying source inputs', () => {
    const f = checkpointFixture(),
      before = structuredClone({
        definition: f.definition,
        snapshot: f.snapshot,
        source: f.source,
      });
    const p = prepareCheckpoint(f.identity, f.definition, f.source, f.snapshot);
    expect(p.definition).toMatchObject({
      minimumObjectivePercentage: 80,
      minimumPracticalPercentage: 80,
      durationMinutes: 30,
    });
    expect(p.objective).toHaveLength(5);
    expect(p.practical).toHaveLength(1);
    expect({ definition: f.definition, snapshot: f.snapshot, source: f.source }).toEqual(before);
    expect(p.objective[0]).not.toBe(f.snapshot.entries[0]);
  });
  it.each([
    { emailVerified: false },
    { capabilities: [] },
    { capabilities: ['assessment:publish'] },
    { capabilities: ['operations:read'] },
  ])('rejects unauthorized checkpoint requirement configuration %j', (patch) => {
    const f = checkpointFixture();
    expect(() =>
      prepareCheckpoint({ ...f.identity, ...patch }, f.definition, f.source, f.snapshot),
    ).toThrow(expect.objectContaining({ status: 403 }));
  });
  it.each([
    { minimumObjectivePercentage: 0 },
    { minimumObjectivePercentage: 101 },
    { minimumObjectivePercentage: 79.5 },
    { minimumPracticalPercentage: 0 },
    { minimumPracticalPercentage: 101 },
    { durationMinutes: 0 },
    { durationMinutes: 181 },
    { durationMinutes: 1.5 },
    { objectiveQuestions: [] },
    { practicalQuestions: [] },
    { reviewed: false },
    { ownerUid: 'student' },
    { masteryAwarded: true },
    { score: 100 },
    { approved: true },
  ])('rejects invalid, unreviewed or privileged definition fields %j', (patch) => {
    expect(
      checkpointDefinitionSchema.safeParse({ ...checkpointFixture().definition, ...patch }).success,
    ).toBe(false);
  });
  it('rejects excessive/duplicate/version-conflicting references including cross-kind duplication', () => {
    const f = checkpointFixture(),
      ref = f.definition.objectiveQuestions[0]!;
    for (const patch of [
      {
        objectiveQuestions: Array.from({ length: 51 }, (_, i) => ({ id: `q-${i}`, version: 'v1' })),
      },
      {
        practicalQuestions: Array.from({ length: 11 }, (_, i) => ({ id: `p-${i}`, version: 'v1' })),
      },
      { objectiveQuestions: [ref, ref] },
      { objectiveQuestions: [ref, { ...ref, version: 'v2' }] },
      { practicalQuestions: [ref] },
    ])
      expect(checkpointDefinitionSchema.safeParse({ ...f.definition, ...patch }).success).toBe(
        false,
      );
  });
  it.each([
    'source-id',
    'source-version',
    'missing-topic',
    'malformed-source',
    'bank-id',
    'bank-version',
    'bank-curriculum',
    'missing-entry',
    'entry-curriculum',
    'manifest-reference',
    'missing-rubric',
    'rubric-curriculum',
    'rubric-course',
    'rubric-topic',
  ])('fails closed on %s before checkpoint material is accepted', (fault) => {
    const f = checkpointFixture();
    if (fault === 'source-id') f.source.id = 'wrong';
    if (fault === 'source-version') f.source.version = 'v2';
    if (fault === 'missing-topic') f.definition.topicId = 'missing';
    if (fault === 'malformed-source') f.source.courses = [];
    if (fault === 'bank-id') f.snapshot.bank.id = 'wrong';
    if (fault === 'bank-version') f.snapshot.bank.version = 'v2';
    if (fault === 'bank-curriculum') f.snapshot.bank.curriculum = { id: 'wrong', version: 'v1' };
    if (fault === 'missing-entry') f.snapshot.entries = f.snapshot.entries.slice(1);
    if (fault === 'entry-curriculum')
      f.snapshot.entries[0]!.publication.curriculum = { id: 'wrong', version: 'v1' };
    if (fault === 'manifest-reference')
      f.snapshot.bank.questions = f.snapshot.bank.questions.slice(1);
    if (fault === 'missing-rubric') f.snapshot.rubrics = [];
    if (fault === 'rubric-curriculum')
      f.snapshot.rubrics[0]!.curriculum = { id: 'wrong', version: 'v1' };
    if (fault === 'rubric-course') f.snapshot.rubrics[0]!.courseId = 'wrong';
    if (fault === 'rubric-topic') f.snapshot.rubrics[0]!.topicId = 'wrong';
    expect(() => prepareCheckpoint(f.identity, f.definition, f.source, f.snapshot)).toThrow(
      expect.objectContaining({ code: 'CHECKPOINT_MATERIAL_INVALID' }),
    );
  });
  it('rejects assigning a subjective question as objective and the reverse', () => {
    const f = checkpointFixture();
    [f.definition.objectiveQuestions, f.definition.practicalQuestions] = [
      f.definition.practicalQuestions,
      f.definition.objectiveQuestions,
    ];
    expect(() => prepareCheckpoint(f.identity, f.definition, f.source, f.snapshot)).toThrow();
    f.definition.practicalQuestions = f.definition.objectiveQuestions;
    f.definition.objectiveQuestions = [{ id: f.objective.question.id, version: 'v1' }];
    f.definition.practicalQuestions = [{ id: f.material.objective[1]!.question.id, version: 'v1' }];
    expect(() => prepareCheckpoint(f.identity, f.definition, f.source, f.snapshot)).toThrow();
  });
});

describe('practical rubric arithmetic and exact evidence', () => {
  it('binds exact UTF-16 text including lone surrogates, whitespace and normalization differences', () => {
    const texts = ['x\ud800', 'x\ud801', 'x\ufffd', 'x', 'x ', 'e\u0301', '\u00e9'];
    expect(new Set(texts.map(checkpointResponseDigest)).size).toBe(texts.length);
    expect(checkpointResponseDigest('exact')).toBe(checkpointResponseDigest('exact'));
  });
  it('computes integer weighted levels, labels human/AI assistance and preserves exact text', () => {
    const f = checkpointFixture(),
      before = structuredClone(f.evaluation);
    const human = gradePractical(f.rubric.rubric, f.text, f.evaluation);
    expect(human).toMatchObject({
      percentage: 100,
      weightedLevelUnits: 400,
      passed: true,
      assistance: 'human-reviewed',
      gradingVersion: 'rubric-levels-v1',
    });
    const ai = gradePractical(f.rubric.rubric, f.text, {
      ...f.evaluation,
      assistance: 'ai-assisted',
      providerId: 'synthetic-provider',
      model: 'synthetic-model',
    });
    expect(ai.assistance).toBe('ai-assisted');
    expect(ai.percentage).toBe(human.percentage);
    expect(JSON.stringify(ai)).not.toContain('arrival order');
    expect(f.evaluation).toEqual(before);
  });
  it('does not let a high weighted average hide a failed required criterion', () => {
    const f = checkpointFixture();
    f.evaluation.ratings[1]!.level = 2;
    expect(gradePractical(f.rubric.rubric, f.text, f.evaluation)).toMatchObject({
      percentage: 95,
      meetsMinimumPercentage: true,
      passed: false,
    });
  });
  it('uses both configured percentage and criterion minima, including exact threshold equality', () => {
    const f = checkpointFixture();
    f.evaluation.ratings.forEach((r) => (r.level = 3));
    expect(gradePractical(f.rubric.rubric, f.text, f.evaluation).passed).toBe(false);
    expect(gradePractical(f.rubric.rubric, f.text, f.evaluation, 75).passed).toBe(true);
    f.rubric.rubric.criteria[0]!.weight = 99;
    f.rubric.rubric.criteria[1]!.weight = 1;
    f.evaluation.ratings[0]!.level = 4;
    expect(gradePractical(f.rubric.rubric, f.text, f.evaluation, 100)).toMatchObject({
      percentage: 99.75,
      passed: false,
    });
  });
  it.each([
    'missing-rating',
    'extra-rating',
    'no-positive-evidence',
    'backwards-span',
    'beyond-response',
    'wrong-quote',
    'whitespace-quote',
    'blank-response',
  ])('rejects unsupported practical evidence: %s', (fault) => {
    const f = checkpointFixture(),
      r = f.evaluation.ratings[0]!,
      e = r.evidence[0]!;
    if (fault === 'missing-rating') f.evaluation.ratings.pop();
    if (fault === 'extra-rating') f.evaluation.ratings[1]!.criterionId = 'unknown';
    if (fault === 'no-positive-evidence') r.evidence = [];
    if (fault === 'backwards-span') e.end = e.start;
    if (fault === 'beyond-response') e.end = f.text.length + 1;
    if (fault === 'wrong-quote') e.quote = 'Fabricated justification';
    if (fault === 'whitespace-quote') {
      e.start = 0;
      e.end = 2;
      e.quote = '  ';
    }
    expect(() =>
      gradePractical(f.rubric.rubric, fault === 'blank-response' ? '  ' : f.text, f.evaluation),
    ).toThrow(expect.objectContaining({ code: 'CHECKPOINT_EVALUATION_INVALID' }));
  });
  it('allows honest zero-level missing work and fails the practical gate', () => {
    const f = checkpointFixture();
    f.evaluation.ratings.forEach((r) => {
      r.level = 0;
      r.evidence = [];
    });
    expect(gradePractical(f.rubric.rubric, '', f.evaluation)).toMatchObject({
      percentage: 0,
      passed: false,
    });
  });
  it('uses UTF-16 spans exactly without Unicode normalization or whitespace trimming', () => {
    const f = checkpointFixture(),
      text = ' e\u0301🙂\n';
    f.evaluation.ratings.forEach((r) => {
      r.evidence = [{ start: 1, end: 5, quote: 'e\u0301🙂' }];
    });
    expect(gradePractical(f.rubric.rubric, text, f.evaluation).passed).toBe(true);
    expect(() => gradePractical(f.rubric.rubric, text.normalize('NFC'), f.evaluation)).toThrow();
  });
  it('strictly rejects duplicate/unknown evaluator grade fields, levels and missing AI attribution', () => {
    const f = checkpointFixture(),
      e = f.evaluation;
    for (const patch of [
      { score: 100 },
      { passed: true },
      { masteryAwarded: true },
      { evaluationId: 'bad' },
      { assistance: 'ai-assisted' },
      { assistance: 'ai-assisted', providerId: 'p', model: '' },
      { ratings: [e.ratings[0], e.ratings[0]] },
      { ratings: [{ ...e.ratings[0], level: 5 }] },
      { ratings: [{ ...e.ratings[0], level: -1 }] },
      { ratings: [{ ...e.ratings[0], level: 3.5 }] },
      { ratings: [{ ...e.ratings[0], evidence: [{ start: -1, end: 1, quote: 'x' }] }] },
    ])
      expect(practicalEvaluationSchema.safeParse({ ...e, ...patch }).success).toBe(false);
    expect(() => gradePractical(f.rubric.rubric, 'x'.repeat(6001), e)).toThrow();
    expect(() => gradePractical(f.rubric.rubric, f.text, e, 0)).toThrow();
  });
});

describe('checkpoint decision cannot itself award mastery', () => {
  it.each([3, 4, 5])(
    'uses deterministic objective arithmetic at the 80%% boundary: %i of 5',
    (correct) => {
      const f = checkpointFixture();
      for (let i = correct; i < 5; i++)
        f.answers[i] = {
          questionId: f.material.objective[i]!.question.id,
          selectedOptionIds: ['a'],
        };
      const result = gradeCheckpoint(f.material, f.answers, [f.evaluationEntry]);
      expect(result.objective).toMatchObject({
        correct,
        incorrect: 5 - correct,
        unanswered: 0,
        percentage: correct * 20,
        passed: correct >= 4,
      });
      expect(result.outcome).toBe(correct >= 4 ? 'passed' : 'needs-corrective-practice');
      expect(result.masteryAwarded).toBe(false);
    },
  );
  it('honors administrator thresholds rather than a client score or floating rounded display', () => {
    const f = checkpointFixture();
    f.material.definition.minimumObjectivePercentage = 81;
    f.answers[0] = { questionId: f.objective.question.id, selectedOptionIds: ['a'] };
    expect(gradeCheckpoint(f.material, f.answers, [f.evaluationEntry]).outcome).toBe(
      'needs-corrective-practice',
    );
  });
  it('keeps unreviewed practical work pending and requests correction for failed components', () => {
    const f = checkpointFixture();
    expect(gradeCheckpoint(f.material, f.answers, [])).toMatchObject({
      outcome: 'pending-practical-review',
      pendingPracticalCount: 1,
      masteryAwarded: false,
    });
    expect(gradeCheckpoint(f.material, [], [])).toMatchObject({
      outcome: 'needs-corrective-practice',
      objective: { unanswered: 5, earnedUnits: 0 },
      pendingPracticalCount: 1,
    });
    f.evaluation.ratings[1]!.level = 2;
    expect(gradeCheckpoint(f.material, f.answers, [f.evaluationEntry]).outcome).toBe(
      'needs-corrective-practice',
    );
  });
  it('requires every practical question to meet its own rubric and percentage', () => {
    const f = checkpointFixture(),
      ref = { id: 'second-practical', version: 'v1' };
    f.material.definition.practicalQuestions.push(ref);
    f.material.practical.push({
      ...f.material.practical[0]!,
      question: {
        ...f.material.practical[0]!.question,
        ...ref,
        prompt: 'Provide another practical boundary example.',
      },
    });
    expect(gradeCheckpoint(f.material, f.answers, [f.evaluationEntry]).pendingPracticalCount).toBe(
      1,
    );
    const missing = {
      ...f.evaluationEntry,
      question: ref,
      responseDigest: checkpointResponseDigest(''),
      evaluation: {
        ...f.evaluation,
        evaluationId: randomUUID(),
        ratings: f.evaluation.ratings.map((r) => ({ ...r, level: 0, evidence: [] })),
      },
    };
    expect(gradeCheckpoint(f.material, f.answers, [f.evaluationEntry, missing]).outcome).toBe(
      'needs-corrective-practice',
    );
  });
  it('supports reviewed programming text without executing it', () => {
    const f = checkpointFixture(),
      p = f.material.practical[0]!;
    p.question.kind = 'programming';
    p.rubric.kind = 'programming';
    const text = 'process.exit(99); throw new Error("student code stays inert");';
    const answer = { questionId: p.question.id, text };
    f.evaluation.ratings.forEach((r) => {
      r.evidence = [{ start: 0, end: text.length, quote: text }];
    });
    f.evaluationEntry.responseDigest = checkpointResponseDigest(text);
    const result = gradeCheckpoint(
      f.material,
      [...f.answers.slice(0, 5), answer],
      [f.evaluationEntry],
    );
    expect(result.outcome).toBe('passed');
  });
  it('uses exact sets for multi-select and treats missing/empty objective answers as unanswered', () => {
    const f = checkpointFixture(),
      q = f.material.objective[0]!;
    q.question.kind = 'multiple';
    q.key = ['a', 'b'];
    f.answers[0] = { questionId: q.question.id, selectedOptionIds: ['b', 'a'] };
    expect(gradeCheckpoint(f.material, f.answers, []).objective.correct).toBe(5);
    f.answers[0] = { questionId: q.question.id, selectedOptionIds: ['a'] };
    expect(gradeCheckpoint(f.material, f.answers, []).objective.incorrect).toBe(1);
    f.answers[0] = { questionId: q.question.id, selectedOptionIds: [] };
    expect(gradeCheckpoint(f.material, f.answers, []).objective.unanswered).toBe(1);
  });
  it.each(['unknown-question', 'objective-text', 'practical-selection', 'wrong-option'])(
    'rejects incompatible checkpoint responses: %s',
    (fault) => {
      const f = checkpointFixture();
      const answer =
        fault === 'unknown-question'
          ? { questionId: 'unknown', text: '' }
          : fault === 'objective-text'
            ? { questionId: f.objective.question.id, text: '' }
            : fault === 'practical-selection'
              ? { questionId: f.subjective.question.id, selectedOptionIds: [] }
              : { questionId: f.objective.question.id, selectedOptionIds: ['unknown'] };
      expect(() => gradeCheckpoint(f.material, [answer], [])).toThrow();
    },
  );
  it('rejects replaying evaluations across question or rubric versions and duplicate ratings', () => {
    const f = checkpointFixture();
    for (const patch of [
      { question: { ...f.evaluationEntry.question, version: 'v2' } },
      { rubric: { ...f.evaluationEntry.rubric, version: 'v2' } },
      { responseDigest: checkpointResponseDigest(`${f.text} Additional unreviewed text.`) },
    ])
      expect(() =>
        gradeCheckpoint(f.material, f.answers, [{ ...f.evaluationEntry, ...patch }]),
      ).toThrow();
    expect(
      checkpointEvaluationsSchema.safeParse([f.evaluationEntry, f.evaluationEntry]).success,
    ).toBe(false);
    expect(
      checkpointEvaluationsSchema.safeParse([
        f.evaluationEntry,
        { ...f.evaluationEntry, question: { id: 'different-question', version: 'v1' } },
      ]).success,
    ).toBe(false);
    expect(checkpointAnswersSchema.safeParse([f.answers[0], f.answers[0]]).success).toBe(false);
    expect(
      checkpointAnswersSchema.safeParse({ result: { objective: { percentage: 100 } } }).success,
    ).toBe(false);
  });
  it.each([
    'wrong-objective-count',
    'wrong-practical-count',
    'duplicate-id',
    'duplicate-prompt',
    'wrong-course',
    'wrong-topic',
    'draft-key',
    'wrong-marks',
    'objective-version',
    'practical-version',
    'rubric-version',
    'rubric-kind',
    'non-practical',
  ])('revalidates pinned material before grading: %s', (fault) => {
    const f = checkpointFixture(),
      m = f.material,
      q = m.objective[0]!,
      p = m.practical[0]!;
    if (fault === 'wrong-objective-count') m.objective.pop();
    if (fault === 'wrong-practical-count')
      m.definition.practicalQuestions.push({ id: 'missing', version: 'v1' });
    if (fault === 'duplicate-id') m.objective[1]!.question.id = q.question.id;
    if (fault === 'duplicate-prompt')
      m.objective[1]!.question.prompt = q.question.prompt.toUpperCase();
    if (fault === 'wrong-course') q.question.courseId = 'wrong';
    if (fault === 'wrong-topic') q.question.topicId = 'wrong';
    if (fault === 'draft-key') q.review = { status: 'draft' };
    if (fault === 'wrong-marks') q.question.maxMarks = 2;
    if (fault === 'objective-version') q.question.version = 'v2';
    if (fault === 'practical-version') p.question.version = 'v2';
    if (fault === 'rubric-version') p.rubric.version = 'v2';
    if (fault === 'rubric-kind') p.rubric.kind = 'short-answer';
    if (fault === 'non-practical') {
      p.question.kind = 'short-answer';
      p.rubric.kind = 'short-answer';
    }
    expect(() => gradeCheckpoint(m, f.answers, [])).toThrow(
      expect.objectContaining({ code: 'CHECKPOINT_MATERIAL_INVALID' }),
    );
  });
});
