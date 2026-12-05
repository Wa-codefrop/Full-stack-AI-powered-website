import { z } from 'zod';
import { nsctBlueprintInputSchema } from '@competencyprep/contracts';
import { activeExamFramework } from '../exams/framework.js';

const allocationInput = z
  .object({
    total: z.number().int().min(0).max(1000),
    weights: z
      .array(
        z
          .object({
            id: z.string().min(1).max(160),
            weight: z.number().int().min(1).max(10000),
          })
          .strict(),
      )
      .min(1)
      .max(100),
  })
  .strict();

// Hamilton allocation, tied remainders resolved in supplied source order.
// This is an explicit practice policy, not an official NSCT rounding rule.
export function allocateCounts(total: number, weights: { id: string; weight: number }[]) {
  allocationInput.parse({ total, weights });
  if (new Set(weights.map((item) => item.id)).size !== weights.length)
    throw new Error('Duplicate allocation identifier.');
  const denominator = weights.reduce((sum, item) => sum + item.weight, 0);
  const rows = weights.map((item, index) => ({
    id: item.id,
    count: Math.floor((total * item.weight) / denominator),
    remainder: (total * item.weight) % denominator,
    index,
  }));
  const remaining = total - rows.reduce((sum, item) => sum + item.count, 0);
  const priority = [...rows].sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const row of priority.slice(0, remaining)) row.count++;
  return rows.map(({ id, count }) => ({ id, count }));
}

export function nsctBlueprint(input: unknown) {
  const { programme, questionCount } = nsctBlueprintInputSchema.parse(input);
  const source = activeExamFramework;
  const domain = source.partA.sectionII.programmes.find((item) => item.code === programme)!;
  const sections = allocateCounts(questionCount, [
    { id: 'core', weight: 75 },
    { id: 'domain', weight: 25 },
  ]);
  const core = allocateCounts(
    sections[0]!.count,
    source.partA.sectionI.courses.map((item) => ({ id: item.id, weight: 1 })),
  );
  const specialized = allocateCounts(
    sections[1]!.count,
    domain.courses.map((item) => ({ id: item.id, weight: 1 })),
  );
  const matrix = source.partA.cognitiveGaMatrixPercent;
  const joint = allocateCounts(
    questionCount,
    matrix.map((item) => ({ id: `${item.level}:${item.ga}`, weight: item.percent })),
  );
  const cells = matrix.map((item, index) => ({ ...item, count: joint[index]!.count }));
  const courses = [
    ...core.map((item) => ({
      ...item,
      section: 'core' as const,
      targetPercentNumerator: 75,
      targetPercentDenominator: 10,
    })),
    ...specialized.map((item) => ({
      ...item,
      section: 'domain' as const,
      targetPercentNumerator: 25,
      targetPercentDenominator: 3,
    })),
  ];
  return {
    profileId: source.id,
    profileVersion: source.version,
    policyVersion: 'practice-largest-remainder-v1' as const,
    officialRoundingRule: false as const,
    programme,
    questionCount,
    durationMinutes: 120,
    wrongAnswerPenaltyBps: 0,
    sections,
    courses,
    jointCognitiveGa: cells,
    cognitiveCounts: Object.fromEntries(
      Object.keys(source.partA.cognitiveTargetsPercent).map((level) => [
        level,
        cells.filter((cell) => cell.level === level).reduce((sum, cell) => sum + cell.count, 0),
      ]),
    ),
    graduateAttributeCounts: Object.fromEntries(
      Object.keys(source.partA.graduateAttributeTargetsPercent).map((ga) => [
        ga,
        cells.filter((cell) => cell.ga === ga).reduce((sum, cell) => sum + cell.count, 0),
      ]),
    ),
    exactCourseWeights: courses.every(
      (item) =>
        item.count * 100 * item.targetPercentDenominator ===
        questionCount * item.targetPercentNumerator,
    ),
    partB: { durationMinutes: 30, maximumMarks: 100, scoredSeparately: true as const },
    combinedScore: null,
    overallPassingScore: null,
  };
}
