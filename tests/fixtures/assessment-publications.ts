import { randomUUID } from 'node:crypto';
import { memoryCurriculum } from './memory.js';
import { questionPublicationSchema } from '../../apps/api/src/assessments/publication-policy.js';
import {
  bankPublicationSchema,
  rubricPublicationSchema,
} from '../../packages/contracts/src/index.js';

export const assessmentCurriculum = () => memoryCurriculum();
export function objectivePublication(id = `question-${randomUUID()}`) {
  const parsed = questionPublicationSchema.parse({
    curriculum: { id: 'synthetic-memory', version: 'v1' },
    question: {
      id,
      version: 'v1',
      courseId: 'foundations',
      topicId: 'topic-1',
      kind: 'single',
      prompt: `Synthetic reviewed practice question ${id}: which value was assigned?`,
      options: [
        { id: 'a', text: 'First value' },
        { id: 'b', text: 'Second value' },
      ],
      maxMarks: 1,
      cognitiveLevel: 'Apply',
      graduateAttribute: 'GA2',
      provenance: 'authored-practice',
    },
    key: ['b'],
    explanation: 'Synthetic private answer explanation.',
    reviewed: true,
  });
  if (!('key' in parsed)) throw new Error('Invalid objective fixture.');
  return parsed;
}
export function rubricPublication(id = `rubric-${randomUUID()}`) {
  return rubricPublicationSchema.parse({
    curriculum: { id: 'synthetic-memory', version: 'v1' },
    courseId: 'foundations',
    topicId: 'topic-1',
    rubric: {
      id,
      version: 'v1',
      kind: 'practical',
      criteria: [
        {
          id: 'reasoning',
          title: 'Explain the reasoning',
          weight: 100,
          minimumLevel: 2,
          levels: ['Missing', 'Limited', 'Partial', 'Sound', 'Complete'],
        },
      ],
    },
    reviewed: true,
  });
}
export function subjectivePublication(
  rubric: { id: string; version: string },
  id = `subjective-${randomUUID()}`,
) {
  const objective = objectivePublication(id),
    { options: _options, ...question } = objective.question;
  void _options;
  return questionPublicationSchema.parse({
    curriculum: objective.curriculum,
    question: {
      ...question,
      kind: 'practical',
      rubric: { id: rubric.id, version: rubric.version },
    },
    reviewed: true,
  });
}
export function bankPublication(
  questions: { id: string; version: string }[],
  id = `bank-${randomUUID()}`,
) {
  return bankPublicationSchema.parse({
    id,
    version: 'v1',
    title: 'Synthetic reviewed practice bank',
    curriculum: { id: 'synthetic-memory', version: 'v1' },
    questions: questions.map(({ id, version }) => ({ id, version })),
    reviewed: true,
  });
}
