import { createHash } from 'node:crypto';
import type { Firestore, Transaction } from 'firebase-admin/firestore';
import {
  masteryPolicySchema,
  memoryMapSchema,
  memoryStateSchema,
  evidenceInputSchema,
  type Curriculum,
} from '@competencyprep/contracts';
import { ApiError } from '../domain.js';
import { buildMemoryView } from './topology.js';
import { emptyMemory, proposedPolicy } from './progress.js';
import type { gradeCheckpoint } from '../assessments/checkpoint-grading.js';

function receiptId(session: string, kind: string) {
  const hex = createHash('sha256')
    .update(JSON.stringify(['checkpoint-evidence-v1', session, kind]))
    .digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
// Internal adapter: result, component receipts, topic state and graph fence commit together.
export async function stageCheckpointEvidence(
  db: Firestore,
  tx: Transaction,
  uid: string,
  mapId: string,
  topicId: string,
  sessionId: string,
  curriculum: Curriculum,
  grade: ReturnType<typeof gradeCheckpoint>,
  at: Date,
) {
  const target = db
      .collection('users')
      .doc(encodeURIComponent(uid))
      .collection('memoryMaps')
      .doc(mapId),
    parent = await tx.get(target),
    policyDoc = await tx.get(db.collection('masteryPolicySettings').doc('active'));
  if (!parent.exists) throw new ApiError(404, 'NOT_FOUND', 'Memory map not found.');
  const map = memoryMapSchema.parse(parent.data()!.value);
  if (map.curriculum.id !== curriculum.id || map.curriculum.version !== curriculum.version)
    throw new ApiError(
      409,
      'CHECKPOINT_MAP_MISMATCH',
      'The checkpoint curriculum and memory map differ.',
    );
  const rows = await tx.get(target.collection('topics').limit(2001));
  if (rows.size > 2000)
    throw new ApiError(503, 'MEMORY_UNAVAILABLE', 'Memory exceeds its supported topic bound.');
  const states = new Map(rows.docs.map((d) => [d.id, memoryStateSchema.parse(d.data())])),
    policy = {
      approved: policyDoc.exists,
      policy: policyDoc.exists
        ? masteryPolicySchema.parse(policyDoc.data()!.policy)
        : proposedPolicy,
    },
    before = buildMemoryView(map, curriculum, states, policy, at),
    node = before.nodes.find((n) => n.kind === 'topic' && n.id === topicId);
  if (!node || !node.progress.prerequisitesMet)
    throw new ApiError(
      409,
      'CHECKPOINT_PREREQUISITES',
      'Prerequisite mastery must still be satisfied when evidence is committed.',
    );
  if (grade.pendingPracticalCount)
    throw new ApiError(409, 'CHECKPOINT_PENDING', 'Practical evaluation is incomplete.');
  const old = states.get(topicId) ?? emptyMemory(),
    practical = Math.min(...grade.practical.map((p) => p.grade!.percentage)),
    repeated = old.evidence.some(
      (e) => e.gradingPolicyVersion === 'checkpoint-evidence-v1' && e.kind === 'practical',
    ),
    mistakes = grade.questions
      .filter((q) => q.outcome !== 'correct')
      .map((q) => `Review objective question ${q.questionId}`.slice(0, 200))
      .slice(0, 10),
    entries = (
      [
        ['objective', grade.objective.percentage],
        ['practical', practical],
        ...(repeated ? [['revision', Math.min(grade.objective.percentage, practical)]] : []),
      ] as const
    ).map(([kind, score]) =>
      evidenceInputSchema.parse({
        sourceId: receiptId(sessionId, String(kind)),
        kind,
        score,
        misconceptions: [],
        mistakes,
        gradingPolicyVersion: 'checkpoint-evidence-v1',
        gateSatisfied:
          kind === 'objective'
            ? grade.objective.passed
            : kind === 'practical'
              ? grade.practical.every((p) => p.grade!.passed)
              : grade.outcome === 'passed',
      }),
    );
  const topic = target.collection('topics').doc(topicId),
    receipts = await tx.getAll(...entries.map((e) => topic.collection('evidence').doc(e.sourceId)));
  if (receipts.some((r) => r.exists))
    throw new ApiError(
      503,
      'CHECKPOINT_RECEIPT_INVALID',
      'Checkpoint evidence already exists without its result.',
    );
  const evidence = entries.map((e) => ({ ...e, recordedAt: at.toISOString() })),
    next = memoryStateSchema.parse({
      ...old,
      revision: old.revision + 1,
      attempts: old.attempts + 1,
      evidence: [...old.evidence, ...evidence].slice(-50),
    });
  if (Buffer.byteLength(JSON.stringify(next)) > 600000)
    throw new ApiError(413, 'MEMORY_TOO_LARGE', 'Memory exceeds its saved-content limit.');
  states.set(topicId, next);
  const after = buildMemoryView(map, curriculum, states, policy, at),
    progress = after.nodes.find((n) => n.kind === 'topic' && n.id === topicId)!.progress;
  return {
    receiptIds: evidence.map((e) => e.sourceId),
    progress,
    write() {
      evidence.forEach((e) =>
        tx.create(topic.collection('evidence').doc(e.sourceId), {
          value: e,
          requestHash: createHash('sha256')
            .update(JSON.stringify(entries.find((v) => v.sourceId === e.sourceId)))
            .digest('hex'),
        }),
      );
      tx.set(topic, next);
      tx.update(target, { graphRevision: Number(parent.data()!.graphRevision) + 1 });
      tx.create(target.collection('history').doc(sessionId), {
        at: at.toISOString(),
        action: 'assessed.checkpoint',
        topicId,
      });
    },
  };
}
