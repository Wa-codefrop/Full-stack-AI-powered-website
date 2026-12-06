import { createHash } from 'node:crypto';
import { FieldPath, type DocumentSnapshot, type Firestore } from 'firebase-admin/firestore';
import { z } from 'zod';
import {
  checkpointDefinitionSchema,
  checkpointMetadataSchema,
  assessmentVersionRefSchema,
  type CheckpointDefinition,
} from '@competencyprep/contracts';
import { ApiError, type Identity } from '../domain.js';
import { canonicalCheckpointDefinition, requireCheckpointPublisher } from './checkpoint-policy.js';

const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const checkpointResourceId = (ref: { id: string; version: string }) =>
  digest([ref.id, ref.version]);
const hash = z.string().regex(/^[a-f0-9]{64}$/);
const rootSchema = z
  .object({
    definition: checkpointDefinitionSchema,
    digest: hash,
    metadata: checkpointMetadataSchema,
    metadataDigest: hash,
    approval: z
      .object({
        actorUid: z.string().min(1).max(128),
        approvedAt: z.string().datetime(),
        requestId: z.string().uuid(),
        auditId: hash,
      })
      .strict(),
  })
  .strict();
const requestSchema = z
  .object({
    actorUid: z.string().min(1).max(128),
    resource: assessmentVersionRefSchema,
    digest: hash,
  })
  .strict();
const invalid = () =>
  new ApiError(503, 'CHECKPOINT_DATA_INVALID', 'Published checkpoint data is unavailable.');
function stored<T>(parse: () => T): T {
  try {
    return parse();
  } catch {
    throw invalid();
  }
}
function metadata(value: CheckpointDefinition, approvedAt: string) {
  const { objectiveQuestions, practicalQuestions, reviewed: _reviewed, ...requirements } = value;
  void _reviewed;
  return checkpointMetadataSchema.parse({
    ...requirements,
    objectiveCount: objectiveQuestions.length,
    practicalCount: practicalQuestions.length,
    approvedAt,
  });
}
function read(doc: DocumentSnapshot, reference: { id: string; version: string }) {
  if (!doc.exists) throw new ApiError(404, 'NOT_FOUND', 'Published checkpoint version not found.');
  return stored(() => {
    const row = rootSchema.parse(doc.data());
    if (
      doc.id !== checkpointResourceId(reference) ||
      row.definition.id !== reference.id ||
      row.definition.version !== reference.version ||
      row.digest !== digest(row.definition) ||
      row.metadataDigest !== digest(row.metadata) ||
      digest(row.metadata) !== digest(metadata(row.definition, row.approval.approvedAt))
    )
      throw invalid();
    return row;
  });
}
export function checkpointRepository(db: Firestore, now = () => new Date()) {
  const collection = db.collection('checkpointDefinitionVersions');
  async function write(
    identity: Identity,
    input: unknown,
    key: unknown,
    requestId: unknown,
    create: boolean,
  ) {
    requireCheckpointPublisher(identity);
    const value = canonicalCheckpointDefinition(input),
      uuid = z.string().uuid().parse(key).toLowerCase(),
      request = z.string().uuid().parse(requestId),
      reference = { id: value.id, version: value.version },
      resource = collection.doc(checkpointResourceId(reference)),
      binding = db.collection('checkpointDefinitionRequests').doc(digest([identity.uid, uuid])),
      expected = { actorUid: identity.uid, resource: reference, digest: digest(value) };
    return db.runTransaction(async (tx) => {
      const [doc, previous] = await tx.getAll(resource, binding);
      if (previous!.exists) {
        const bound = stored(() => requestSchema.parse(previous!.data()));
        if (digest(bound) !== digest(expected))
          throw new ApiError(
            409,
            'IDEMPOTENCY_CONFLICT',
            'This checkpoint publication UUID was used with different content.',
          );
        if (!doc!.exists) throw invalid();
      }
      if (doc!.exists) {
        const row = read(doc!, reference);
        if (row.digest !== expected.digest)
          throw new ApiError(
            409,
            'VERSION_EXISTS',
            'Checkpoint versions are immutable. Choose a new version.',
          );
        if (!previous!.exists) tx.create(binding, expected);
        return { created: false, publication: row.metadata };
      }
      if (!create) return null;
      const approvedAt = now().toISOString(),
        publication = metadata(value, approvedAt),
        auditId = digest(['checkpoint.publish', identity.uid, uuid]);
      if ((await tx.get(db.collection('auditEvents').doc(auditId))).exists) throw invalid();
      tx.create(
        resource,
        rootSchema.parse({
          definition: value,
          digest: expected.digest,
          metadata: publication,
          metadataDigest: digest(publication),
          approval: { actorUid: identity.uid, approvedAt, requestId: request, auditId },
        }),
      );
      tx.create(binding, expected);
      tx.create(db.collection('auditEvents').doc(auditId), {
        actorId: identity.uid,
        action: 'assessment.checkpoint.publish',
        requestId: request,
        resourceId: value.id,
        version: value.version,
        createdAt: approvedAt,
        outcome: 'success',
      });
      return { created: true, publication };
    });
  }
  return {
    existing(identity: Identity, input: unknown, key: unknown, requestId: unknown) {
      return write(identity, input, key, requestId, false);
    },
    async publish(identity: Identity, input: unknown, key: unknown, requestId: unknown) {
      return (await write(identity, input, key, requestId, true))!;
    },
    async get(reference: { id: string; version: string }) {
      const ref = assessmentVersionRefSchema.parse(reference);
      const row = read(await collection.doc(checkpointResourceId(ref)).get(), ref);
      return { definition: row.definition, publication: row.metadata };
    },
    async list(limit: number, cursor?: string) {
      let query = collection.orderBy(FieldPath.documentId()).limit(limit + 1);
      if (cursor) query = query.startAfter(cursor);
      const documents = (await query.get()).docs,
        page = documents.slice(0, limit);
      return {
        items: page.map((doc) => {
          const ref = stored(() =>
            assessmentVersionRefSchema.parse({
              id: doc.data().metadata?.id,
              version: doc.data().metadata?.version,
            }),
          );
          return read(doc, ref).metadata;
        }),
        nextCursor: documents.length > limit ? page.at(-1)!.id : null,
      };
    },
  };
}
export type CheckpointRepository = ReturnType<typeof checkpointRepository>;
