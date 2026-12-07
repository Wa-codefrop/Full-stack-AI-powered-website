import { describe, expect, it } from 'vitest';
import { assembleNsctPaper } from '../../apps/api/src/assessments/assembler.js';
import { nsctBlueprint } from '../../apps/api/src/assessments/blueprint.js';
import type { BankQuestion } from '../../apps/api/src/assessments/questions.js';

const input = { programme: 'CS', questionCount: 60 };
const seed = 'synthetic-server-seed-one';
function bankFixture() {
  const b = nsctBlueprint(input);
  return b.courses.flatMap((course) =>
    b.jointCognitiveGa.flatMap((cell) =>
      Array.from({ length: 6 }, (_, index): BankQuestion => {
        const id = `${course.id}-${cell.level.toLowerCase()}-${cell.ga.toLowerCase()}-${index}`;
        return {
          question: {
            id,
            version: 'v1',
            courseId: course.id,
            topicId: 'synthetic-topic',
            kind: 'single',
            prompt: `Synthetic reviewed practice question ${id}?`,
            options: [
              { id: 'a', text: 'First' },
              { id: 'b', text: 'Second' },
              { id: 'c', text: 'Third' },
              { id: 'd', text: 'Fourth' },
            ],
            maxMarks: 1,
            cognitiveLevel: cell.level,
            graduateAttribute: cell.ga,
            provenance: 'authored-practice',
          },
          key: ['b'],
          explanation: 'Synthetic explanation; not official examination content.',
          review: {
            status: 'published',
            reviewerUid: 'synthetic-reviewer',
            reviewedAt: '2026-12-05T00:00:00Z',
          },
        };
      }),
    ),
  );
}
describe('reviewed NSCT paper assembly', () => {
  it('satisfies both course and joint cognitive/GA counts with unique questions and no DTO keys', () => {
    const bank = bankFixture();
    const before = JSON.stringify(bank);
    const { publicPaper, privateQuestions } = assembleNsctPaper(input, bank, seed);
    expect(publicPaper.questions).toHaveLength(60);
    expect(new Set(publicPaper.questions.map((q) => q.id)).size).toBe(60);
    for (const course of publicPaper.blueprint.courses)
      expect(publicPaper.questions.filter((q) => q.courseId === course.id)).toHaveLength(
        course.count,
      );
    for (const cell of publicPaper.blueprint.jointCognitiveGa)
      expect(
        publicPaper.questions.filter(
          (q) => q.cognitiveLevel === cell.level && q.graduateAttribute === cell.ga,
        ),
      ).toHaveLength(cell.count);
    const dto = JSON.stringify(publicPaper);
    expect(dto).not.toContain('synthetic-reviewer');
    expect(dto).not.toContain('"key"');
    expect(dto).not.toContain('"explanation"');
    expect(dto).not.toContain(seed);
    expect(privateQuestions.every((q) => q.key[0] === 'b')).toBe(true);
    expect(JSON.stringify(bank)).toBe(before);
  });
  it('is deterministic for retries and input ordering, but varies selection/order with a new private seed', () => {
    const bank = bankFixture();
    const first = assembleNsctPaper(input, bank, seed);
    expect(assembleNsctPaper(input, [...bank].reverse(), seed)).toEqual(first);
    expect(
      assembleNsctPaper(input, bank, 'synthetic-server-seed-two').publicPaper.questions.map(
        (q) => q.id,
      ),
    ).not.toEqual(first.publicPaper.questions.map((q) => q.id));
    expect(() => assembleNsctPaper(input, bank, 'short')).toThrow();
  });
  it('rejects insufficient or incompatible bank capacity instead of dropping courses or weakening the blueprint', () => {
    const bank = bankFixture();
    const firstCourse = nsctBlueprint(input).courses[0]!.id;
    expect(() =>
      assembleNsctPaper(
        input,
        bank.filter((q) => q.question.courseId !== firstCourse),
        seed,
      ),
    ).toThrow('No partial paper');
    expect(() =>
      assembleNsctPaper(
        input,
        bank.map((q) => ({ ...q, question: { ...q.question, maxMarks: 2 } })),
        seed,
      ),
    ).toThrow('No partial paper');
    expect(() =>
      assembleNsctPaper(
        input,
        bank.map((q) => ({ ...q, question: { ...q.question, kind: 'multiple' } })),
        seed,
      ),
    ).toThrow('No partial paper');
    expect(() =>
      assembleNsctPaper(
        input,
        bank.filter((q) => q.question.graduateAttribute !== 'GA4'),
        seed,
      ),
    ).toThrow('No partial paper');
  });
  it('reroutes earlier choices when a later course has only one usable cell', () => {
    const blueprint = nsctBlueprint(input);
    const last = blueprint.courses.at(-1)!;
    // Earlier courses fill Understand first; the last course can only use that
    // cell. A valid solution must reverse an earlier course-to-cell assignment.
    const restricted = bankFixture().filter(
      ({ question: q }) => q.courseId !== last.id || q.cognitiveLevel === 'Understand',
    );
    const paper = assembleNsctPaper(input, restricted, seed).publicPaper;
    expect(
      paper.questions.filter((q) => q.courseId === last.id && q.cognitiveLevel === 'Understand'),
    ).toHaveLength(last.count);
    expect(paper.questions).toHaveLength(60);
  });
});
