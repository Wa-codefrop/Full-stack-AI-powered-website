import { randomUUID } from 'node:crypto';
import type { Identity } from '../../apps/api/src/domain.js';
import {
  prepareCheckpoint,
  checkpointResponseDigest,
} from '../../apps/api/src/assessments/checkpoint-grading.js';
import { attemptFixture } from './assessment-attempts.js';
import { assessmentCurriculum, objectivePublication } from './assessment-publications.js';

export function checkpointFixture() {
  const f = attemptFixture(),
    extra = Array.from({ length: 4 }, () => objectivePublication()),
    publications = [f.objective, ...extra],
    objectiveRefs = publications.map(({ question: { id, version } }) => ({ id, version }));
  f.rubric.rubric.criteria = [
    { ...f.rubric.rubric.criteria[0]!, id: 'reasoning', weight: 90, minimumLevel: 3 },
    { ...f.rubric.rubric.criteria[0]!, id: 'boundary', weight: 10, minimumLevel: 3 },
  ];
  f.snapshot.bank.questions = [...objectiveRefs, { id: f.subjective.question.id, version: 'v1' }];
  f.snapshot.entries.push(
    ...extra.map((publication) => ({
      publication,
      review: { reviewerUid: 'synthetic-reviewer', reviewedAt: '2026-12-05T09:00:00Z' },
    })),
  );
  const identity: Identity = {
    uid: 'synthetic-curriculum-publisher',
    email: 'publisher@example.test',
    emailVerified: true,
    displayName: 'Synthetic Publisher',
    authTime: 0,
    capabilities: ['curriculum:publish'],
  };
  const definition = {
    id: `checkpoint-${randomUUID()}`,
    version: 'v1',
    curriculum: f.snapshot.bank.curriculum,
    courseId: 'foundations',
    topicId: 'topic-1',
    bank: { id: f.snapshot.bank.id, version: f.snapshot.bank.version },
    objectiveQuestions: objectiveRefs,
    practicalQuestions: [{ id: f.subjective.question.id, version: 'v1' }],
    reviewed: true,
  };
  const source = assessmentCurriculum(),
    material = prepareCheckpoint(identity, definition, source, f.snapshot),
    text = '  A queue preserves arrival order. Empty is a boundary case. 🙂',
    evaluation = {
      evaluationId: randomUUID(),
      assistance: 'human-reviewed' as const,
      ratings: f.rubric.rubric.criteria.map((criterion) => ({
        criterionId: criterion.id,
        level: 4,
        explanation: 'Synthetic reviewed response evidence.',
        evidence: [{ start: 2, end: text.length, quote: text.slice(2) }],
      })),
    },
    evaluationEntry = {
      question: { id: f.subjective.question.id, version: 'v1' },
      rubric: { id: f.rubric.rubric.id, version: 'v1' },
      responseDigest: checkpointResponseDigest(text),
      evaluation,
    },
    answers = [
      ...objectiveRefs.map((ref) => ({ questionId: ref.id, selectedOptionIds: ['b'] })),
      { questionId: f.subjective.question.id, text },
    ];
  return {
    ...f,
    identity,
    definition,
    source,
    material,
    text,
    evaluation,
    evaluationEntry,
    answers,
  };
}
