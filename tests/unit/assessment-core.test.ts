import { describe, expect, it } from 'vitest';
import {
  assessmentRubricSchema,
  nsctBlueprintInputSchema,
  objectiveAnswerSchema,
  objectiveQuestionSchema,
} from '../../packages/contracts/src/assessment.js';
import {
  bankQuestionSchema,
  gradeObjective,
  publicQuestion,
  validatePublishedBank,
} from '../../apps/api/src/assessments/questions.js';
import { allocateCounts, nsctBlueprint } from '../../apps/api/src/assessments/blueprint.js';
import { activeExamFramework } from '../../apps/api/src/exams/framework.js';

const record = () => ({
  question: {
    id: 'synthetic-question',
    version: 'v1',
    courseId: 'programming-fundamentals',
    topicId: 'variables',
    kind: 'single' as const,
    prompt: 'Which value does this synthetic variable contain?',
    options: [
      { id: 'a', text: 'One' },
      { id: 'b', text: 'Two' },
      { id: 'c', text: 'Three' },
      { id: 'd', text: 'Four' },
    ],
    maxMarks: 3,
    cognitiveLevel: 'Apply' as const,
    graduateAttribute: 'GA2' as const,
    provenance: 'authored-practice' as const,
  },
  key: ['b'],
  explanation: 'The synthetic assignment stores the value two.',
  review: {
    status: 'published' as const,
    reviewerUid: 'synthetic-reviewer',
    reviewedAt: '2026-12-05T00:00:00Z',
  },
});
describe('reviewed objective bank and deterministic grading', () => {
  it('constructs a public DTO without keys, explanations or reviewer identity', () => {
    const bank = record();
    const dto = publicQuestion(bank);
    expect(Object.keys(dto).sort()).toEqual(Object.keys(record().question).sort());
    expect(JSON.stringify(dto)).not.toContain('synthetic-reviewer');
    expect(objectiveQuestionSchema.safeParse({ ...dto, key: ['b'] }).success).toBe(false);
    expect(objectiveQuestionSchema.safeParse({ ...dto, explanation: 'leaked' }).success).toBe(
      false,
    );
    dto.options[0]!.text = 'Changed public copy';
    expect(bank.question.options[0]!.text).toBe('One');
  });
  it.each(['single', 'scenario', 'code-output', 'debugging'] as const)(
    'grades %s questions without executing text/code',
    (kind) => {
      const q = record();
      const bank = { ...q, question: { ...q.question, kind } };
      expect(gradeObjective(bank, { selectedOptionIds: ['b'] })).toEqual({
        outcome: 'correct',
        earnedUnits: 30000,
        possibleUnits: 30000,
      });
      expect(gradeObjective(bank, { selectedOptionIds: ['a'] }).outcome).toBe('incorrect');
    },
  );
  it('grades true/false by stable option ID, independent of option order', () => {
    const q = record();
    const bank = {
      ...q,
      question: {
        ...q.question,
        kind: 'true-false',
        options: [
          { id: 'yes', text: 'True' },
          { id: 'no', text: 'False' },
        ],
      },
      key: ['no'],
    };
    expect(gradeObjective(bank, { selectedOptionIds: ['no'] }).outcome).toBe('correct');
    bank.question.options.reverse();
    expect(gradeObjective(bank, { selectedOptionIds: ['yes'] }).outcome).toBe('incorrect');
  });
  it('uses order-independent exact-set multiple answers with no partial credit', () => {
    const q = record();
    const bank = { ...q, question: { ...q.question, kind: 'multiple' }, key: ['a', 'c'] };
    expect(gradeObjective(bank, { selectedOptionIds: ['c', 'a'] }).outcome).toBe('correct');
    for (const selection of [['a'], ['a', 'c', 'd'], ['b', 'd']])
      expect(gradeObjective(bank, { selectedOptionIds: selection }).outcome).toBe('incorrect');
  });
  it('leaves unanswered questions at zero and applies exact configurable wrong-answer penalties', () => {
    expect(gradeObjective(record(), { selectedOptionIds: [] }, 2500)).toEqual({
      outcome: 'unanswered',
      earnedUnits: 0,
      possibleUnits: 30000,
    });
    expect(gradeObjective(record(), { selectedOptionIds: ['a'] }, 2500).earnedUnits).toBe(-7500);
    expect(gradeObjective(record(), { selectedOptionIds: ['a'] }, 0).earnedUnits).toBe(0);
    expect(gradeObjective(record(), { selectedOptionIds: ['a'] }, 10000).earnedUnits).toBe(-30000);
    expect(gradeObjective(record(), { selectedOptionIds: ['b'] }, 2500).earnedUnits).toBe(30000);
  });
  it.each([-1, 10001, 0.5, NaN, Infinity])('rejects invalid penalty %s', (penalty) => {
    expect(() => gradeObjective(record(), { selectedOptionIds: [] }, penalty)).toThrow();
  });
  it.each([
    { selectedOptionIds: ['a', 'a'] },
    { selectedOptionIds: ['unknown'] },
    { selectedOptionIds: ['a', 'b'] },
    { selectedOptionIds: ['b'], score: 100 },
    { selectedOptionIds: ['b'], ownerUid: 'other-user' },
    { selectedOptionIds: ['b'], key: ['b'] },
    { selectedOptionIds: 'b' },
    {},
  ])('rejects malformed or privileged answer input %j', (answer) => {
    expect(() => gradeObjective(record(), answer)).toThrow();
  });
  it('rejects duplicate keys, missing option IDs and non-single keys', () => {
    for (const key of [[], ['unknown'], ['b', 'b'], ['a', 'b']])
      expect(bankQuestionSchema.safeParse({ ...record(), key }).success).toBe(false);
  });
  it('rejects duplicate/ambiguous option text and malformed true/false choices', () => {
    const q = record();
    expect(
      objectiveQuestionSchema.safeParse({
        ...q.question,
        options: [
          { id: 'a', text: 'Ａ  value' },
          { id: 'b', text: 'a value' },
        ],
      }).success,
    ).toBe(false);
    expect(
      objectiveQuestionSchema.safeParse({
        ...q.question,
        options: [
          { id: 'a', text: 'First' },
          { id: 'a', text: 'Other' },
        ],
      }).success,
    ).toBe(false);
    expect(objectiveQuestionSchema.safeParse({ ...q.question, kind: 'true-false' }).success).toBe(
      false,
    );
    expect(
      objectiveQuestionSchema.safeParse({
        ...q.question,
        kind: 'true-false',
        options: [
          { id: 'a', text: 'True' },
          { id: 'b', text: 'Maybe' },
        ],
      }).success,
    ).toBe(false);
  });
  it('fails closed on draft questions in DTO, grading and published bank validation', () => {
    const draft = { ...record(), review: { status: 'draft' } };
    expect(bankQuestionSchema.safeParse(draft).success).toBe(true);
    expect(() => publicQuestion(draft)).toThrow();
    expect(() => gradeObjective(draft, { selectedOptionIds: ['b'] })).toThrow();
    expect(() => validatePublishedBank([draft])).toThrow();
    expect(
      bankQuestionSchema.safeParse({ ...record(), review: { status: 'published' } }).success,
    ).toBe(false);
  });
  it('validates bounded reviewed banks and rejects duplicate identities and normalized prompts', () => {
    expect(validatePublishedBank([record()])).toHaveLength(1);
    expect(() => validatePublishedBank([])).toThrow();
    const q = record();
    expect(() =>
      validatePublishedBank([
        q,
        {
          ...q,
          question: { ...q.question, prompt: 'Different question with same immutable identity?' },
        },
      ]),
    ).toThrow();
    expect(() =>
      validatePublishedBank([
        q,
        {
          ...q,
          question: { ...q.question, id: 'different-id', prompt: q.question.prompt.toUpperCase() },
        },
      ]),
    ).toThrow();
    expect(() => validatePublishedBank(Array.from({ length: 1001 }, record))).toThrow();
  });
  it('does not accept a source-unsupported official provenance or client grading fields', () => {
    expect(
      objectiveQuestionSchema.safeParse({
        ...record().question,
        provenance: 'official-previous-paper',
      }).success,
    ).toBe(false);
    expect(objectiveQuestionSchema.safeParse({ ...record().question, score: 100 }).success).toBe(
      false,
    );
    expect(objectiveAnswerSchema.safeParse({ selectedOptionIds: [] }).success).toBe(true);
  });
});

const rubric = () => ({
  id: 'synthetic-practical',
  version: 'v1',
  kind: 'practical',
  criteria: [
    {
      id: 'reasoning',
      title: 'Reasoning',
      weight: 60,
      levels: ['Missing', 'Limited', 'Partial', 'Sound', 'Complete'],
      minimumLevel: 2,
    },
    {
      id: 'application',
      title: 'Application',
      weight: 40,
      levels: ['Missing', 'Limited', 'Partial', 'Sound', 'Complete'],
      minimumLevel: 3,
    },
  ],
});
describe('versioned subjective rubric contract', () => {
  it.each(['short-answer', 'practical', 'programming', 'interview'])(
    'supports %s without implying a grader/executor',
    (kind) => {
      expect(assessmentRubricSchema.parse({ ...rubric(), kind }).version).toBe('v1');
    },
  );
  it('requires a complete weighted rubric with distinct IDs and bounded levels', () => {
    const r = rubric();
    for (const patch of [
      { criteria: [] },
      { criteria: [{ ...r.criteria[0]!, weight: 90 }] },
      { criteria: r.criteria.map((c) => ({ ...c, id: 'same-id' })) },
      { criteria: r.criteria.map((c) => ({ ...c, levels: ['Only one'] })) },
      { criteria: r.criteria.map((c) => ({ ...c, minimumLevel: 5 })) },
      { version: '' },
      { score: 100 },
    ])
      expect(assessmentRubricSchema.safeParse({ ...r, ...patch }).success).toBe(false);
  });
});

describe('explicit NSCT practice integer blueprint', () => {
  it('uses largest remainders with stable source-order ties and preserves input', () => {
    const weights = [
      { id: 'a', weight: 1 },
      { id: 'b', weight: 1 },
      { id: 'c', weight: 1 },
    ];
    expect(allocateCounts(5, weights)).toEqual([
      { id: 'a', count: 2 },
      { id: 'b', count: 2 },
      { id: 'c', count: 1 },
    ]);
    expect(allocateCounts(0, weights).map((r) => r.count)).toEqual([0, 0, 0]);
    expect(weights.every((w) => w.weight === 1)).toBe(true);
  });
  it.each([
    [-1, [{ id: 'a', weight: 1 }]],
    [1.5, [{ id: 'a', weight: 1 }]],
    [1001, [{ id: 'a', weight: 1 }]],
    [1, []],
    [1, [{ id: 'a', weight: 0 }]],
    [
      1,
      [
        { id: 'a', weight: 1 },
        { id: 'a', weight: 2 },
      ],
    ],
  ])('rejects invalid allocations %j', (total, weights) => {
    expect(() =>
      allocateCounts(total as number, weights as { id: string; weight: number }[]),
    ).toThrow();
  });
  it.each([49, 71, 100, 60.5, '60'])('rejects non-framework counts %s', (questionCount) => {
    expect(nsctBlueprintInputSchema.safeParse({ programme: 'CS', questionCount }).success).toBe(
      false,
    );
  });
  it('rejects unknown programmes and request-side rule overrides', () => {
    expect(() => nsctBlueprint({ programme: 'unknown', questionCount: 60 })).toThrow();
    expect(() =>
      nsctBlueprint({ programme: 'CS', questionCount: 60, wrongAnswerPenaltyBps: 2500 }),
    ).toThrow();
  });
  it('discloses the 60-question practice allocations and preserves separate Part B scoring', () => {
    const b = nsctBlueprint({ programme: 'CS', questionCount: 60 });
    expect(b.sections.map((r) => r.count)).toEqual([45, 15]);
    expect(b.courses.filter((c) => c.section === 'core').map((c) => c.count)).toEqual([
      5, 5, 5, 5, 5, 4, 4, 4, 4, 4,
    ]);
    expect(b.courses.filter((c) => c.section === 'domain').map((c) => c.count)).toEqual([5, 5, 5]);
    expect(b.jointCognitiveGa.map((c) => c.count)).toEqual([15, 9, 9, 15, 10, 2]);
    expect(b.officialRoundingRule).toBe(false);
    expect(b.exactCourseWeights).toBe(false);
    expect(b.wrongAnswerPenaltyBps).toBe(0);
    expect(b.partB).toEqual({ durationMinutes: 30, maximumMarks: 100, scoredSeparately: true });
    expect(b.overallPassingScore).toBeNull();
    expect(b.combinedScore).toBeNull();
  });
  it('preserves count/course/joint-cell coverage for every 50–70 count and all ten programmes', () => {
    for (const programme of activeExamFramework.partA.sectionII.programmes)
      for (let n = 50; n <= 70; n++) {
        const b = nsctBlueprint({ programme: programme.code, questionCount: n });
        expect(b.courses).toHaveLength(13);
        expect(new Set(b.courses.map((course) => course.id)).size).toBe(13);
        expect(b.courses.reduce((s, c) => s + c.count, 0)).toBe(n);
        expect(b.courses.every((c) => c.count > 0)).toBe(true);
        expect(b.courses.filter((c) => c.section === 'domain').map((c) => c.id)).toEqual(
          programme.courses.map((c) => c.id),
        );
        expect(
          b.courses.every(
            (c) =>
              Math.abs(
                c.count - (n * c.targetPercentNumerator) / c.targetPercentDenominator / 100,
              ) < 1,
          ),
        ).toBe(true);
        expect(b.jointCognitiveGa.reduce((s, c) => s + c.count, 0)).toBe(n);
        expect(b.jointCognitiveGa.every((c) => Math.abs(c.count - (n * c.percent) / 100) < 1)).toBe(
          true,
        );
        expect(Object.values(b.cognitiveCounts).reduce((s, count) => s + count, 0)).toBe(n);
        expect(Object.values(b.graduateAttributeCounts).reduce((s, count) => s + count, 0)).toBe(n);
        expect(b).toEqual(nsctBlueprint({ programme: programme.code, questionCount: n }));
      }
  });
});
