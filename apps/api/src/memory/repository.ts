import { createHash } from 'node:crypto';
import { FieldPath, type Firestore } from 'firebase-admin/firestore';
import {
  memoryMapSchema,
  memoryStateSchema,
  masteryPolicySchema,
  evidenceInputSchema,
  memoryRecommendationInputSchema,
  type MemoryRecommendationInput,
  type MemoryMap,
  type MemoryState,
  type PersonalMemory,
  type MasteryPolicy,
  type EvidenceInput,
  type MemoryHistoryEvent,
} from '@competencyprep/contracts';
import { ApiError } from '../domain.js';
import type { Identity } from '../domain.js';
import { emptyMemory, proposedPolicy } from './progress.js';

const hash = (v: unknown) => createHash('sha256').update(JSON.stringify(v)).digest('hex');
export function memoryRepository(db: Firestore, now = () => new Date()) {
  const maps = (uid: string) =>
    db.collection('users').doc(encodeURIComponent(uid)).collection('memoryMaps');
  const mapRef = (uid: string, id: string) => maps(uid).doc(id);
  const bounded = (v: unknown) => {
    if (Buffer.byteLength(JSON.stringify(v), 'utf8') > 600000)
      throw new ApiError(
        413,
        'MEMORY_TOO_LARGE',
        'This personal record exceeds the bounded memory limit. Reduce optional content.',
      );
  };
  return {
    async list(uid: string): Promise<MemoryMap[]> {
      return (await maps(uid).orderBy('createdAt', 'desc').limit(20).get()).docs.map((d) =>
        memoryMapSchema.parse(d.data().value),
      );
    },
    async get(uid: string, id: string): Promise<MemoryMap> {
      const d = await mapRef(uid, id).get();
      if (!d.exists) throw new ApiError(404, 'NOT_FOUND', 'Memory map not found.');
      return memoryMapSchema.parse(d.data()!.value);
    },
    async create(uid: string, map: MemoryMap): Promise<MemoryMap> {
      return db.runTransaction(async (tx) => {
        const target = mapRef(uid, map.id),
          previous = await tx.get(target),
          requestHash = hash({
            title: map.title,
            curriculum: map.curriculum,
            programme: map.programme,
            timeZone: map.timeZone,
            id: map.id,
            createdAt: null,
          });
        if (previous.exists) {
          if (previous.data()!.requestHash !== requestHash)
            throw new ApiError(
              409,
              'IDEMPOTENCY_CONFLICT',
              'This map identifier belongs to different content.',
            );
          return memoryMapSchema.parse(previous.data()!.value);
        }
        const quota = maps(uid).parent!.collection('private').doc('memoryMapQuota');
        const count = (await tx.get(quota)).data()?.count ?? 0;
        if (!Number.isSafeInteger(count) || count < 0)
          throw new ApiError(
            503,
            'QUOTA_UNAVAILABLE',
            'Memory limits are temporarily unavailable.',
          );
        if (count >= 20)
          throw new ApiError(
            429,
            'MEMORY_LIMIT',
            'An account may retain 20 versioned memory maps.',
          );
        tx.create(target, { value: map, createdAt: map.createdAt, requestHash, graphRevision: 0 });
        tx.set(quota, { count: count + 1 });
        tx.create(target.collection('history').doc(), {
          at: now().toISOString(),
          action: 'created',
        });
        return map;
      });
    },
    async rename(uid: string, id: string, expectedRevision: number, title: string) {
      return db.runTransaction(async (tx) => {
        const target = mapRef(uid, id),
          doc = await tx.get(target);
        if (!doc.exists) throw new ApiError(404, 'NOT_FOUND', 'Memory map not found.');
        const current = memoryMapSchema.parse(doc.data()!.value);
        if (current.revision !== expectedRevision)
          throw new ApiError(
            409,
            'REVISION_CONFLICT',
            'The map title changed elsewhere. Reload before saving.',
          );
        const next = memoryMapSchema.parse({ ...current, title, revision: current.revision + 1 });
        tx.update(target, { value: next });
        tx.create(target.collection('history').doc(), {
          at: now().toISOString(),
          action: 'title.updated',
        });
        return next;
      });
    },
    async states(uid: string, id: string): Promise<Map<string, MemoryState>> {
      const docs = await mapRef(uid, id).collection('topics').limit(2001).get();
      if (docs.size > 2000)
        throw new ApiError(503, 'MEMORY_UNAVAILABLE', 'Memory exceeds the supported topic bound.');
      return new Map(docs.docs.map((d) => [d.id, memoryStateSchema.parse(d.data())]));
    },
    async replacePersonal(
      uid: string,
      id: string,
      topicId: string,
      revision: number,
      personal: PersonalMemory,
      validate: (map: MemoryMap, states: Map<string, MemoryState>) => void,
      clearRecommendations = false,
    ): Promise<MemoryState> {
      return db.runTransaction(async (tx) => {
        const target = mapRef(uid, id),
          map = await tx.get(target);
        if (!map.exists) throw new ApiError(404, 'NOT_FOUND', 'Memory map not found.');
        const all = await tx.get(target.collection('topics').limit(2001));
        if (all.size > 2000)
          throw new ApiError(
            503,
            'MEMORY_UNAVAILABLE',
            'Memory exceeds the supported topic bound.',
          );
        const states = new Map(all.docs.map((d) => [d.id, memoryStateSchema.parse(d.data())]));
        const previous = states.get(topicId) ?? emptyMemory();
        if (previous.revision !== revision)
          throw new ApiError(
            409,
            'REVISION_CONFLICT',
            'Your memory changed elsewhere. Reload before saving.',
          );
        validate(memoryMapSchema.parse(map.data()!.value), states);
        const next = memoryStateSchema.parse({
          ...previous,
          personal,
          revision: previous.revision + 1,
          recommendations: clearRecommendations ? [] : previous.recommendations,
        });
        bounded(next);
        tx.set(target.collection('topics').doc(topicId), next);
        // Fence all dependency edits so concurrent edits cannot create a cycle.
        tx.update(target, { graphRevision: Number(map.data()!.graphRevision) + 1 });
        tx.create(target.collection('history').doc(), {
          at: now().toISOString(),
          action:
            hash(personal) === hash(emptyMemory().personal)
              ? 'personal.cleared'
              : 'personal.updated',
          topicId,
        });
        return next;
      });
    },
    async recordRecommendation(
      uid: string,
      id: string,
      topicId: string,
      expectedRevision: number,
      input: MemoryRecommendationInput,
    ) {
      const parsed = memoryRecommendationInputSchema.parse(input);
      return db.runTransaction(async (tx) => {
        const target = mapRef(uid, id),
          parent = await tx.get(target);
        if (!parent.exists) throw new ApiError(404, 'NOT_FOUND', 'Memory map not found.');
        const topic = target.collection('topics').doc(topicId),
          doc = await tx.get(topic);
        const previous = doc.exists ? memoryStateSchema.parse(doc.data()) : emptyMemory();
        const existing = previous.recommendations.find((r) => r.sourceId === parsed.sourceId);
        if (existing) {
          const { recordedAt: _at, ...stored } = existing;
          void _at;
          if (hash(stored) !== hash(parsed))
            throw new ApiError(
              409,
              'RECOMMENDATION_CONFLICT',
              'Recommendation identifier belongs to different content.',
            );
          return previous;
        }
        if (previous.revision !== expectedRevision)
          throw new ApiError(
            409,
            'REVISION_CONFLICT',
            'Personal memory changed while the recommendation was prepared.',
          );
        const next = memoryStateSchema.parse({
          ...previous,
          revision: previous.revision + 1,
          recommendations: [
            ...previous.recommendations,
            { ...parsed, recordedAt: now().toISOString() },
          ].slice(-10),
        });
        bounded(next);
        tx.set(topic, next);
        tx.update(target, { graphRevision: Number(parent.data()!.graphRevision) + 1 });
        tx.create(target.collection('history').doc(), {
          at: now().toISOString(),
          action: 'recommendation.saved',
          topicId,
        });
        return next;
      });
    },
    // Internal grading-service adapter only. No HTTP route accepts this input.
    async recordEvidence(
      uid: string,
      id: string,
      topicId: string,
      input: EvidenceInput,
    ): Promise<MemoryState> {
      const parsed = evidenceInputSchema.parse(input);
      return db.runTransaction(async (tx) => {
        const target = mapRef(uid, id),
          parent = await tx.get(target);
        if (!parent.exists) throw new ApiError(404, 'NOT_FOUND', 'Memory map not found.');
        const topic = target.collection('topics').doc(topicId);
        const receipt = topic.collection('evidence').doc(parsed.sourceId);
        const oldReceipt = await tx.get(receipt),
          snapshot = await tx.get(topic);
        const state = snapshot.exists ? memoryStateSchema.parse(snapshot.data()) : emptyMemory();
        if (oldReceipt.exists) {
          if (oldReceipt.data()!.requestHash !== hash(parsed))
            throw new ApiError(409, 'EVIDENCE_CONFLICT', 'Graded evidence is immutable.');
          return state;
        }
        const evidence = { ...parsed, recordedAt: now().toISOString() };
        const next = memoryStateSchema.parse({
          ...state,
          revision: state.revision + 1,
          attempts: state.attempts + 1,
          evidence: [...state.evidence, evidence].slice(-50),
        });
        bounded(next);
        tx.create(receipt, { value: evidence, requestHash: hash(parsed) });
        tx.set(topic, next);
        tx.update(target, { graphRevision: Number(parent.data()!.graphRevision) + 1 });
        tx.create(target.collection('history').doc(), {
          at: evidence.recordedAt,
          action: `assessed.${parsed.kind}`,
          topicId,
        });
        return next;
      });
    },
    async history(
      uid: string,
      id: string,
      cursor?: string,
    ): Promise<{ events: MemoryHistoryEvent[]; nextCursor: string | null }> {
      await this.get(uid, id);
      const ref = mapRef(uid, id).collection('history');
      let q = ref.orderBy('at', 'desc').orderBy(FieldPath.documentId(), 'desc');
      if (cursor) {
        const d = await ref.doc(cursor).get();
        if (!d.exists)
          throw new ApiError(400, 'INVALID_CURSOR', 'History cursor was not found in this map.');
        q = q.startAfter(d);
      }
      const docs = (await q.limit(101).get()).docs;
      return {
        events: docs.slice(0, 100).map((d) => ({ id: d.id, ...d.data() }) as MemoryHistoryEvent),
        nextCursor: docs.length > 100 ? docs[99]!.id : null,
      };
    },
    async evidence(uid: string, id: string, topicId: string, cursor?: string) {
      await this.get(uid, id);
      const ref = mapRef(uid, id).collection('topics').doc(topicId).collection('evidence');
      let q = ref.orderBy('value.recordedAt', 'desc').orderBy(FieldPath.documentId(), 'desc');
      if (cursor) {
        const d = await ref.doc(cursor).get();
        if (!d.exists)
          throw new ApiError(400, 'INVALID_CURSOR', 'Evidence cursor was not found in this topic.');
        q = q.startAfter(d);
      }
      const docs = (await q.limit(101).get()).docs;
      return {
        evidence: docs
          .slice(0, 100)
          .map((d) => d.data().value as import('@competencyprep/contracts').MemoryEvidence),
        nextCursor: docs.length > 100 ? docs[99]!.id : null,
      };
    },
    async policy(): Promise<{ approved: boolean; policy: MasteryPolicy }> {
      const doc = await db.collection('masteryPolicySettings').doc('active').get();
      return doc.exists
        ? { approved: true, policy: masteryPolicySchema.parse(doc.data()!.policy) }
        : { approved: false, policy: proposedPolicy };
    },
    async publishPolicy(identity: Identity, policy: MasteryPolicy, expectedVersion: string | null) {
      if (!identity.emailVerified || !identity.capabilities.includes('curriculum:publish'))
        throw new ApiError(
          403,
          'FORBIDDEN',
          'A verified curriculum publisher must approve mastery policy.',
        );
      const parsed = masteryPolicySchema.parse(policy),
        active = db.collection('masteryPolicySettings').doc('active'),
        version = db.collection('masteryPolicies').doc(parsed.version);
      await db.runTransaction(async (tx) => {
        const previous = await tx.get(active),
          existing = await tx.get(version);
        if ((previous.data()?.policy?.version ?? null) !== expectedVersion)
          throw new ApiError(
            409,
            'POLICY_CONFLICT',
            'The active mastery policy changed. Reload before publishing.',
          );
        if (existing.exists)
          throw new ApiError(
            409,
            'VERSION_EXISTS',
            'Published mastery policy versions are immutable.',
          );
        const value = { policy: parsed, approvedAt: now().toISOString(), approvedBy: identity.uid };
        tx.create(version, value);
        tx.set(active, value);
        tx.create(db.collection('auditEvents').doc(), {
          actorId: identity.uid,
          action: 'mastery-policy.publish',
          version: parsed.version,
          createdAt: value.approvedAt,
        });
      });
      return { approved: true, policy: parsed };
    },
  };
}
export type MemoryRepository = ReturnType<typeof memoryRepository>;
