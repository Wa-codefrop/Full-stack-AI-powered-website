import { promptRunsSchema, promptRatingSchema, type PromptState } from '@competencyprep/contracts';
import { z } from 'zod';
import { activeExamFramework } from '../exams/framework.js';
import { ApiError } from '../domain.js';
const rulesSchema = z.record(
  z.string(),
  z.object({
    minimumIndicators: z.number().int(),
    requiredAll: z.array(z.string()).optional(),
    requiredAny: z.array(z.string()).optional(),
  }),
);
export function gradePromptRun(text: string, input: unknown) {
  const rating = promptRatingSchema.parse(input);
  if (new Set(rating.criteria.map((c) => c.criterionId)).size !== 5)
    throw new ApiError(422, 'PROMPT_EVIDENCE_INVALID', 'Each criterion must be evaluated once.');
  return activeExamFramework.partB.rubric.criteria.map((criterion) => {
    const r = rating.criteria.find((c) => c.criterionId === criterion.id)!,
      credited = new Set(r.indicators.map((i) => i.indicatorId));
    if (
      credited.size !== r.indicators.length ||
      r.indicators.some(
        (i) =>
          !criterion.indicators.includes(i.indicatorId) ||
          i.end <= i.start ||
          i.end > text.length ||
          text.slice(i.start, i.end) !== i.quote ||
          !i.quote.trim() ||
          i.quote.trim().split(/\s+/u).length > 25,
      )
    )
      throw new ApiError(
        422,
        'PROMPT_EVIDENCE_INVALID',
        'Indicator evidence must quote the exact response in at most 25 words.',
      );
    const rules = rulesSchema.parse(criterion.levelRules);
    let level = 0;
    if (text.trim() && !rating.offTopic)
      for (const n of [4, 3, 2, 1]) {
        const rule = rules[String(n)]!;
        if (
          credited.size >= rule.minimumIndicators &&
          (rule.requiredAll ?? []).every((id) => credited.has(id)) &&
          (!rule.requiredAny || rule.requiredAny.some((id) => credited.has(id)))
        ) {
          level = n;
          break;
        }
      }
    if (r.clearTechnicalError) level = Math.min(level, 3);
    if (r.genericOnly && ['C1', 'C4'].includes(criterion.id) && text.trim() && !rating.offTopic)
      level = 1;
    return {
      criterionId: criterion.id,
      level,
      weight: criterion.weight,
      marks: (criterion.weight * level) / 4,
      confidence: r.confidence,
    };
  });
}
function copyShare(text: string, scenario: string) {
  const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [],
    a = words(text),
    b = words(scenario),
    grams = new Set<string>();
  for (let i = 0; i + 5 <= b.length; i++) grams.add(b.slice(i, i + 5).join(' '));
  const copied = new Set<number>();
  for (let i = 0; i + 5 <= a.length; i++)
    if (grams.has(a.slice(i, i + 5).join(' '))) for (let j = i; j < i + 5; j++) copied.add(j);
  return a.length ? copied.size / a.length : 0;
}
export function gradePrompt(state: PromptState, input: unknown, sampled = false) {
  const runs = promptRunsSchema.parse(input),
    grades = runs.map((r) => gradePromptRun(state.text, r.rating)),
    flags: string[] = [];
  if (!state.text.trim() || runs.some((r) => r.rating.offTopic)) flags.push('blank_or_off_topic');
  if (runs.some((r) => r.rating.examinerDirectedText)) flags.push('examiner_directed_text');
  const copiedScenarioShare = copyShare(state.text, state.task.scenario);
  if (copiedScenarioShare > 0.5) flags.push('copied_scenario_share_over_50_percent');
  if (grades.some((g) => g.some((c) => c.confidence < 0.8))) flags.push('low_confidence');
  if (grades[0]!.some((c, i) => Math.abs(c.level - grades[1]![i]!.level) > 1))
    flags.push('criterion_run_difference_over_1_level');
  const criteria = grades[0]!.map((c, i) => ({
      criterionId: c.criterionId,
      level: (c.level + grades[1]![i]!.level) / 2,
      marks: (c.marks + grades[1]![i]!.marks) / 2,
    })),
    totalMarks = criteria.reduce((s, c) => s + c.marks, 0),
    band = activeExamFramework.partB.rubric.bands.find((b) => totalMarks >= b.minimum)!.label,
    borderline = [50, 65, 80].some((boundary) => Math.abs(totalMarks - boundary) <= 3);
  if (borderline) flags.push('band_boundary');
  if (sampled) flags.push('random_moderation_sample');
  return {
    gradingVersion: 'nsct-prompt-v1',
    rubric: state.task.rubric,
    totalMarks,
    maximumMarks: 100,
    band,
    criteria,
    runs,
    flags,
    copiedScenarioShare,
    moderationRequired: flags.length > 0,
    status: flags.length ? 'pending-human-moderation' : 'evaluated',
    assistance: 'ai-assisted',
    wordCount: state.text.trim() ? state.text.trim().split(/\s+/u).length : 0,
    lengthScored: false,
    overallPass: null,
    combinedScore: null,
    gaAttainment: Object.fromEntries(
      criteria.slice(0, 4).map((c, i) => [`GA${i + 1}`, c.level >= 2]),
    ),
    gaScope: 'Part B criteria C1-C4 only; Part A is reported separately',
    evaluationNotice:
      'AI-assisted practice evaluation. Different models are preferred; these runs use the configured model. Human calibration and live vendor quality remain unverified.',
  };
}
