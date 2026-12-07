import { randomUUID } from 'node:crypto';
import { checkpointSessionStateSchema } from '../../packages/contracts/src/checkpoint-session.js';
import { prepareCheckpointSession } from '../../apps/api/src/assessments/checkpoint-session-policy.js';
import { checkpointFixture } from './checkpoint.js';
export const checkpointSessionNow = new Date('2026-12-06T10:00:00Z');
export function checkpointSessionFixture() {
  const base = checkpointFixture(),
    memoryMapId = randomUUID(),
    seed = '8'.repeat(64),
    approvedAt = '2026-12-06T09:00:00Z';
  const prepared = prepareCheckpointSession(base.material, memoryMapId, approvedAt, seed);
  const state = checkpointSessionStateSchema.parse({
    ...prepared.paper,
    id: randomUUID(),
    startedAt: checkpointSessionNow.toISOString(),
    deadlineAt: new Date(
      checkpointSessionNow.getTime() + prepared.paper.durationSeconds * 1000,
    ).toISOString(),
    status: 'active',
    revision: 0,
    submittedAt: null,
    submissionReason: null,
    answers: [],
    flaggedQuestionIds: [],
  });
  return {
    ...base,
    prepared,
    state,
    input: { checkpoint: { id: base.definition.id, version: 'v1' }, memoryMapId },
  };
}
