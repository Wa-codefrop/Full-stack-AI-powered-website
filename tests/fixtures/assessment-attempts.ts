import { randomUUID } from 'node:crypto';
import { attemptStateSchema, type AttemptCreate } from '../../packages/contracts/src/index.js';
import { prepareAttemptPaper } from '../../apps/api/src/assessments/attempt-paper.js';
import {
  objectivePublication,
  rubricPublication,
  subjectivePublication,
  bankPublication,
} from './assessment-publications.js';

export const attemptNow = new Date('2026-12-05T10:00:00Z');
export const attemptSeed = '7'.repeat(64);
export function attemptFixture() {
  const objective = objectivePublication(),
    rubric = rubricPublication(),
    subjective = subjectivePublication(rubric.rubric);
  const bank = bankPublication([objective.question, subjective.question]);
  const snapshot = {
    bank,
    entries: [objective, subjective].map((publication) => ({
      publication,
      review: { reviewerUid: 'synthetic-reviewer', reviewedAt: '2026-12-05T09:00:00Z' },
    })),
    rubrics: [rubric],
  };
  const input: AttemptCreate = {
    mode: 'practice',
    bank: { id: bank.id, version: bank.version },
    questionCount: 2,
    durationMinutes: 1,
    wrongAnswerPenaltyBps: 2500,
  };
  const prepared = prepareAttemptPaper(input, snapshot, attemptSeed);
  const state = attemptStateSchema.parse({
    ...prepared.paper,
    id: randomUUID(),
    startedAt: attemptNow.toISOString(),
    deadlineAt: new Date(attemptNow.getTime() + 60000).toISOString(),
    status: 'active',
    submittedAt: null,
    submissionReason: null,
    revision: 0,
    answers: [],
    flaggedQuestionIds: [],
  });
  return { objective, subjective, rubric, snapshot, input, prepared, state };
}
