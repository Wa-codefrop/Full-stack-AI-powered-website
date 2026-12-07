import type {
  MasteryPolicy,
  MemoryProgress,
  MemoryState,
  MemoryEvidence,
} from '@competencyprep/contracts';
import { addDays, civilDays, todayInZone } from '../roadmaps/calendar.js';

export const proposedPolicy: MasteryPolicy = {
  version: 'proposal-v1',
  weights: { objective: 50, practical: 30, revision: 20 },
  masteryThreshold: 80,
  componentThreshold: 80,
  weakThreshold: 50,
  consistencyWindow: 5,
  consistencyThreshold: 0.8,
  repeatedMisconceptionLimit: 2,
  revisionDays: 7,
  retentionHalfLifeDays: 30,
};
export const emptyMemory = (): MemoryState => ({
  recommendations: [],
  revision: 0,
  attempts: 0,
  evidence: [],
  personal: {
    confidence: null,
    currentlyLearning: false,
    notes: '',
    mistakes: [],
    subtopics: [],
    relatedTopicIds: [],
    dependencyTopicIds: [],
    studySessions: [],
  },
});
export function projectProgress(
  state: MemoryState,
  policy: MasteryPolicy,
  approved: boolean,
  now: Date,
  zone: string,
): MemoryProgress {
  const { personal: p, evidence } = state;
  const componentScores = Object.fromEntries(
    (['objective', 'practical', 'revision'] as const).map((kind) => [
      kind,
      evidence.filter((e) => e.kind === kind).at(-1)?.score ?? null,
    ]),
  ) as Record<MemoryEvidence['kind'], number | null>;
  const complete = Object.values(componentScores).every((v) => v !== null);
  const gatesSatisfied = (['objective', 'practical', 'revision'] as const).every(
    (kind) => evidence.filter((e) => e.kind === kind).at(-1)?.gateSatisfied !== false,
  );
  const recent = evidence.slice(-policy.consistencyWindow);
  const consistency = recent.length
    ? recent.filter((e) => e.score >= policy.componentThreshold && e.gateSatisfied !== false)
        .length / recent.length
    : null;
  const counts = new Map<string, number>();
  for (const e of recent)
    for (const m of new Set(e.misconceptions)) counts.set(m, (counts.get(m) ?? 0) + 1);
  const misconceptions = [...counts.keys()];
  const repeated = [...counts.values()].some((n) => n >= policy.repeatedMisconceptionLimit);
  const raw = complete
    ? (Object.entries(policy.weights) as [MemoryEvidence['kind'], number][]).reduce(
        (n, [k, w]) => n + (componentScores[k]! * w) / 100,
        0,
      )
    : null;
  const score =
    approved && raw !== null
      ? Math.round(
          (!gatesSatisfied || repeated || consistency! < policy.consistencyThreshold
            ? Math.min(raw, policy.masteryThreshold - 1)
            : raw) * 100,
        ) / 100
      : null;
  const mastered =
    score !== null &&
    score >= policy.masteryThreshold &&
    Object.values(componentScores).every((v) => v! >= policy.componentThreshold) &&
    !repeated &&
    gatesSatisfied &&
    consistency! >= policy.consistencyThreshold;
  const lastSuccessfulAt =
    evidence.filter((e) => e.score >= policy.componentThreshold && e.gateSatisfied !== false).at(-1)
      ?.recordedAt ?? null;
  const successDay = lastSuccessfulAt ? todayInZone(new Date(lastSuccessfulAt), zone) : null;
  const today = todayInZone(now, zone);
  const nextRevisionOn = successDay ? addDays(successDay, policy.revisionDays) : null;
  const revisionDue = nextRevisionOn !== null && nextRevisionOn <= today;
  const days = successDay ? Math.max(0, civilDays(successDay, today)) : 0;
  const retentionEstimate =
    score !== null && successDay
      ? Math.round(score * Math.pow(0.5, days / policy.retentionHalfLifeDays) * 100) / 100
      : null;
  const weak =
    approved &&
    (Object.values(componentScores).some((v) => v !== null && v < policy.weakThreshold) ||
      repeated);
  const stateName = weak
    ? 'weak'
    : mastered
      ? revisionDue
        ? 'revision-due'
        : 'mastered'
      : evidence.length
        ? 'needs-practice'
        : p.currentlyLearning || p.studySessions.length
          ? 'learning'
          : 'not-started';
  return {
    state: stateName,
    score,
    retentionEstimate,
    confidence: p.confidence,
    attempts: state.attempts,
    studyMinutes: p.studySessions.reduce((n, s) => n + s.minutes, 0),
    lastStudiedOn:
      p.studySessions
        .map((s) => s.studiedOn)
        .sort()
        .at(-1) ?? null,
    lastSuccessfulAt,
    nextRevisionOn,
    revisionDue,
    consistency,
    misconceptions,
    prerequisitesMet: true,
    componentScores,
    explanation: !approved
      ? 'Mastery policy awaits curriculum administrator approval. Study and confidence are self-reported.'
      : !complete
        ? 'Insufficient evidence: objective, practical and scored revision results are all required.'
        : !gatesSatisfied
          ? 'A required checkpoint threshold or practical criterion was not met. Corrective practice and a successful reassessment are required, even when the numeric component score is high.'
          : repeated
            ? 'Repeated misconceptions cap mastery below the threshold.'
            : consistency! < policy.consistencyThreshold
              ? 'Inconsistent recent assessments cap mastery below the threshold.'
              : `Weighted evidence: objective ${policy.weights.objective}%, practical ${policy.weights.practical}%, scored revision ${policy.weights.revision}%. Each component must reach ${policy.componentThreshold}% and the total ${policy.masteryThreshold}%. Retention is an estimate, not a measurement.`,
    nextAction: weak
      ? 'Revisit the identified mistakes and practise with a different example.'
      : revisionDue
        ? 'Review this topic; a scored revision can update assessed evidence.'
        : mastered
          ? 'Practise an application or continue to a prerequisite-ready topic.'
          : evidence.length
            ? 'Complete the missing or weak assessment components when assessments are available.'
            : 'Study this topic and record optional notes; opening it does not award mastery.',
  };
}
