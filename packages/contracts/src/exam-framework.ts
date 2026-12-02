import { z } from 'zod';

const course = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    contentPage: z.number().int().min(27).max(76),
  })
  .passthrough();
const levels = z.enum(['Understand', 'Apply', 'Analyze', 'Evaluate']);
const ga = z.enum(['GA2', 'GA3', 'GA4', 'GA5']);
export const examFrameworkSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.literal('nsct-2027'),
    version: z.literal('framework-v1'),
    title: z.string(),
    source: z
      .object({
        sha256: z.string().regex(/^[a-f0-9]{64}$/),
        independentlyAuthenticated: z.literal(false),
      })
      .passthrough(),
    totalDurationMinutes: z.literal(150),
    partsScoredSeparately: z.literal(true),
    combinedScoreRule: z.null(),
    overallPassingScore: z.null(),
    partA: z
      .object({
        durationMinutes: z.literal(120),
        fixedQuestionCount: z.null(),
        approximateQuestionCount: z.object({ min: z.literal(50), max: z.literal(70) }),
        optionsPerQuestion: z.literal(4),
        correctOptionsPerQuestion: z.literal(1),
        negativeMarking: z.literal(false),
        wrongAnswerPenalty: z.literal(0),
        passingScore: z.null(),
        sectionI: z
          .object({
            weightPercentOfPartA: z.literal(75),
            courses: z
              .array(
                course.extend({
                  weightPercentWithinSection: z.literal(10),
                  weightPercentOfPartA: z.literal(7.5),
                  order: z.number().int(),
                }),
              )
              .length(10),
          })
          .passthrough(),
        sectionII: z
          .object({
            weightPercentOfPartA: z.literal(25),
            coursesPerProgramme: z.literal(3),
            equalCourseShareOfPartA: z.object({
              numerator: z.literal(25),
              denominator: z.literal(3),
            }),
            programmes: z
              .array(
                z
                  .object({
                    code: z.enum(['CS', 'SE', 'AI', 'DS', 'CY', 'BI', 'ISY', 'MG', 'IT', 'CE']),
                    name: z.string(),
                    summaryPage: z.number().int(),
                    courses: z.array(course).length(3),
                  })
                  .passthrough(),
              )
              .length(10),
          })
          .passthrough(),
        cognitiveTargetsPercent: z.record(levels, z.number().nonnegative()),
        graduateAttributeTargetsPercent: z.record(ga, z.number().nonnegative()),
        cognitiveGaMatrixPercent: z.array(
          z.object({ level: levels, ga, percent: z.number().positive() }),
        ),
        industryCompetencies: z.array(z.string()).length(10),
      })
      .passthrough(),
    partB: z
      .object({
        durationMinutes: z.literal(30),
        taskCount: z.literal(1),
        totalMarks: z.literal(100),
        scoredSeparately: z.literal(true),
        candidateAiAccess: z.literal(false),
        candidateInternetAccess: z.literal(false),
        expectedWordCount: z.object({
          min: z.literal(300),
          max: z.literal(600),
          hardLimit: z.literal(false),
          lengthScored: z.literal(false),
        }),
        rubric: z
          .object({
            criteria: z
              .array(
                z
                  .object({
                    id: z.enum(['C1', 'C2', 'C3', 'C4', 'C5']),
                    name: z.string(),
                    graduateAttribute: z.string().nullable(),
                    weight: z.number().positive(),
                    indicators: z.array(z.string()),
                    levelRules: z.record(z.string(), z.unknown()),
                  })
                  .passthrough(),
              )
              .length(5),
            bands: z.array(z.object({ minimum: z.number(), label: z.string() })).length(4),
            gaAttainmentMinimumCriterionLevel: z.literal(2),
          })
          .passthrough(),
      })
      .passthrough(),
    interpretationNotes: z.array(z.string()),
  })
  .passthrough()
  .superRefine((value, context) => {
    const issue = (message: string) => context.addIssue({ code: 'custom', message });
    if (new Set(value.partA.sectionII.programmes.map((p) => p.code)).size !== 10)
      issue('Missing/duplicate programme.');
    if (new Set(value.partA.sectionI.courses.map((c) => c.id)).size !== 10)
      issue('Missing/duplicate core course.');
    if (value.partA.sectionI.courses.some((course, index) => course.order !== index + 1))
      issue('Core course order mismatch.');
    if (
      value.partA.sectionII.programmes.some(
        (programme) => new Set(programme.courses.map((course) => course.id)).size !== 3,
      )
    )
      issue('Duplicate domain course.');
    if (
      value.partB.rubric.criteria.reduce((sum, c) => sum + c.weight, 0) !== 100 ||
      new Set(value.partB.rubric.criteria.map((c) => c.id)).size !== 5
    )
      issue('Invalid rubric coverage.');
    const weights = [20, 25, 25, 20, 10];
    const attributes = ['GA1', 'GA2', 'GA3', 'GA4', null];
    if (
      value.partB.rubric.criteria.some(
        (criterion, index) =>
          criterion.id !== `C${index + 1}` ||
          criterion.weight !== weights[index] ||
          criterion.graduateAttribute !== attributes[index],
      )
    )
      issue('Part B criterion/GA mapping mismatch.');
    for (const [level, target] of Object.entries(value.partA.cognitiveTargetsPercent))
      if (
        value.partA.cognitiveGaMatrixPercent
          .filter((cell) => cell.level === level)
          .reduce((sum, c) => sum + c.percent, 0) !== target
      )
        issue('Cognitive matrix row mismatch.');
    for (const [attribute, target] of Object.entries(value.partA.graduateAttributeTargetsPercent))
      if (
        value.partA.cognitiveGaMatrixPercent
          .filter((cell) => cell.ga === attribute)
          .reduce((sum, c) => sum + c.percent, 0) !== target
      )
        issue('GA matrix column mismatch.');
    if (value.partA.cognitiveGaMatrixPercent.reduce((sum, c) => sum + c.percent, 0) !== 100)
      issue('Blueprint must total 100%.');
  });
export type ExamFramework = z.infer<typeof examFrameworkSchema>;
