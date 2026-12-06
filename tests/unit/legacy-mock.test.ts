import { describe, it, expect } from 'vitest';
import { attemptFixture, attemptSeed } from '../fixtures/assessment-attempts.js';
import { prepareAttemptPaper } from '../../apps/api/src/assessments/attempt-paper.js';
import { legacyCurriculum } from '../../apps/api/src/learning/legacy.js';
import { attemptCreateSchema, attemptStateSchema } from '../../packages/contracts/src/index.js';
function fixture() {
  const f = attemptFixture();
  f.snapshot.bank.curriculum = { id: legacyCurriculum.id, version: legacyCurriculum.version };
  f.snapshot.entries = legacyCurriculum.courses.flatMap((c) =>
    Array.from({ length: c.weight.numerator / c.weight.denominator + 2 }, (_, i) => {
      const p = structuredClone(f.snapshot.entries[0]!);
      p.publication.question = {
        ...p.publication.question,
        id: `${c.id}-${i}`,
        courseId: c.id,
        topicId: c.topics[0]!.id,
        prompt: `Synthetic legacy question ${c.id} number ${i} with reviewed answer.`,
      };
      return p;
    }),
  );
  return f;
}
describe('separate historical weighted mock', () => {
  it('issues exactly one hundred reviewed objective items with all ten exact source quotas and private shuffled order', () => {
    const f = fixture(),
      input = attemptCreateSchema.parse({
        mode: 'legacy-weighted-mock',
        bank: { id: f.snapshot.bank.id, version: f.snapshot.bank.version },
        durationMinutes: 120,
      }),
      paper = prepareAttemptPaper(input, f.snapshot, attemptSeed);
    expect(paper.paper.questions).toHaveLength(100);
    for (const c of legacyCurriculum.courses)
      expect(paper.paper.questions.filter((q) => q.courseId === c.id)).toHaveLength(
        c.weight.numerator / c.weight.denominator,
      );
    expect(paper.keys).toHaveLength(100);
    expect(paper.paper.blueprint).toBeNull();
    expect(paper.paper.durationSeconds).toBe(7200);
    expect(JSON.stringify(paper.paper)).not.toContain('"key"');
    expect(
      prepareAttemptPaper(input, f.snapshot, '8'.repeat(64)).paper.questions.map((q) => q.id),
    ).not.toEqual(paper.paper.questions.map((q) => q.id));
    expect(attemptStateSchema.safeParse({ ...f.state, ...paper.paper }).success).toBe(true);
  });
  it('fails the entire paper if one subject is short or the source is active NSCT', () => {
    const f = fixture(),
      input = attemptCreateSchema.parse({
        mode: 'legacy-weighted-mock',
        bank: { id: f.snapshot.bank.id, version: 'v1' },
        durationMinutes: 120,
      });
    f.snapshot.entries = f.snapshot.entries.filter(
      (e) => e.publication.question.courseId !== legacyCurriculum.courses[0]!.id,
    );
    expect(() => prepareAttemptPaper(input, f.snapshot, attemptSeed)).toThrow(
      expect.objectContaining({ status: 422 }),
    );
    f.snapshot.bank.curriculum = { id: 'nsct-2027', version: 'curriculum-v1' };
    expect(() => prepareAttemptPaper(input, f.snapshot, attemptSeed)).toThrow(
      expect.objectContaining({ status: 400 }),
    );
  });
  it('keeps generic practice at seventy and active NSCT at fifty to seventy, without optional legacy overrides', () => {
    expect(
      attemptCreateSchema.safeParse({
        mode: 'practice',
        bank: { id: 'bank', version: 'v1' },
        questionCount: 100,
        durationMinutes: 120,
      }).success,
    ).toBe(false);
    expect(
      attemptCreateSchema.safeParse({
        mode: 'legacy-weighted-mock',
        bank: { id: 'bank', version: 'v1' },
        durationMinutes: 120,
        questionCount: 70,
      }).success,
    ).toBe(false);
  });
});
