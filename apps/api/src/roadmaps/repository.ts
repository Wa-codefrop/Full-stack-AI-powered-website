import { createHash } from 'node:crypto';
import type { Firestore, Transaction, DocumentReference } from 'firebase-admin/firestore';
import {
  roadmapSchema,
  roadmapProposalSchema,
  type Roadmap,
  type RoadmapProposal,
  type RoadmapSummary,
  type RoadmapEvent,
} from '@competencyprep/contracts';
import { ApiError } from '../domain.js';

export function requestHash(value: unknown) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}
export interface RoadmapRepository {
  list(uid: string): Promise<RoadmapSummary[]>;
  get(uid: string, id: string): Promise<Roadmap>;
  created(uid: string, id: string, hash: string): Promise<Roadmap | null>;
  create(uid: string, value: Roadmap, hash: string): Promise<Roadmap>;
  change(
    uid: string,
    id: string,
    revision: number,
    update: (current: Roadmap) => Roadmap,
    event: Omit<RoadmapEvent, 'id' | 'at'>,
  ): Promise<Roadmap>;
  propose(
    uid: string,
    id: string,
    proposalId: string,
    revision: number,
    hash: string,
    build: (current: Roadmap) => RoadmapProposal,
  ): Promise<RoadmapProposal>;
  proposals(uid: string, id: string): Promise<RoadmapProposal[]>;
  approve(uid: string, id: string, proposalId: string, revision: number): Promise<Roadmap>;
  history(uid: string, id: string): Promise<RoadmapEvent[]>;
}
export function roadmapRepository(db: Firestore, now = () => new Date()): RoadmapRepository {
  const collection = (uid: string) =>
    db.collection('users').doc(encodeURIComponent(uid)).collection('roadmaps');
  const ref = (uid: string, id: string) => collection(uid).doc(id);
  const summary = (v: Roadmap): RoadmapSummary => ({
    id: v.id,
    title: v.input.title,
    status: v.status,
    revision: v.revision,
    targetDate: v.input.settings.targetDate,
    timeZone: v.input.settings.timeZone,
    feasible: v.result.feasible,
    remainingMinutes: v.result.remainingMinutes,
  });
  const read = async (tx: Transaction, target: DocumentReference) => {
    const doc = await tx.get(target);
    if (!doc.exists) throw new ApiError(404, 'NOT_FOUND', 'Roadmap not found.');
    return roadmapSchema.parse(doc.data()!.value);
  };
  const checkRevision = (current: Roadmap, revision: number) => {
    if (current.revision !== revision)
      throw new ApiError(
        409,
        'REVISION_CONFLICT',
        'This roadmap changed elsewhere. Reload before changing it.',
      );
  };
  const bounded = (value: unknown) => {
    if (Buffer.byteLength(JSON.stringify(value), 'utf8') > 700000)
      throw new ApiError(
        413,
        'ROADMAP_TOO_LARGE',
        'This roadmap exceeds the saved-plan limit. Use fewer custom details or separate goals.',
      );
  };
  const event = (tx: Transaction, target: DocumentReference, data: Omit<RoadmapEvent, 'id'>) =>
    tx.create(target.collection('events').doc(), data);
  return {
    async list(uid) {
      return (
        await collection(uid).orderBy('updatedAt', 'desc').limit(50).select('summary').get()
      ).docs.map((d) => d.data().summary as RoadmapSummary);
    },
    async get(uid, id) {
      const doc = await ref(uid, id).get();
      if (!doc.exists) throw new ApiError(404, 'NOT_FOUND', 'Roadmap not found.');
      return roadmapSchema.parse(doc.data()!.value);
    },
    async created(uid, id, hash) {
      const doc = await ref(uid, id).get();
      if (!doc.exists) return null;
      if (doc.data()!.createHash !== hash)
        throw new ApiError(
          409,
          'IDEMPOTENCY_CONFLICT',
          'This request identifier was already used for different content.',
        );
      return roadmapSchema.parse(doc.data()!.value);
    },
    async create(uid, value, hash) {
      bounded(value);
      return db.runTransaction(async (tx) => {
        const target = ref(uid, value.id),
          previous = await tx.get(target);
        if (previous.exists) {
          if (previous.data()!.createHash !== hash)
            throw new ApiError(
              409,
              'IDEMPOTENCY_CONFLICT',
              'This request identifier was already used for different content.',
            );
          return roadmapSchema.parse(previous.data()!.value);
        }
        const quota = db
          .collection('users')
          .doc(encodeURIComponent(uid))
          .collection('private')
          .doc('roadmapQuota');
        const count = Number((await tx.get(quota)).data()?.count ?? 0);
        if (!Number.isSafeInteger(count) || count < 0)
          throw new ApiError(
            503,
            'QUOTA_UNAVAILABLE',
            'Saved-plan limits are temporarily unavailable.',
          );
        if (count >= 50)
          throw new ApiError(
            429,
            'ROADMAP_LIMIT',
            'The limit is 50 saved roadmaps per account, including archived plans.',
          );
        tx.create(target, {
          value: roadmapSchema.parse(value),
          summary: summary(value),
          createHash: hash,
          updatedAt: value.updatedAt,
        });
        tx.set(quota, { count: count + 1 });
        event(tx, target, { action: 'created', at: value.createdAt });
        return value;
      });
    },
    async change(uid, id, revision, update, metadata) {
      return db.runTransaction(async (tx) => {
        const target = ref(uid, id),
          current = await read(tx, target);
        checkRevision(current, revision);
        const next = roadmapSchema.parse({
          ...update(current),
          id: current.id,
          createdAt: current.createdAt,
          revision: current.revision + 1,
          updatedAt: now().toISOString(),
        });
        bounded(next);
        tx.update(target, { value: next, summary: summary(next), updatedAt: next.updatedAt });
        event(tx, target, { ...metadata, at: next.updatedAt });
        return next;
      });
    },
    async propose(uid, id, proposalId, revision, hash, build) {
      return db.runTransaction(async (tx) => {
        const target = ref(uid, id),
          proposalRef = target.collection('proposals').doc(proposalId);
        const previous = await tx.get(proposalRef);
        if (previous.exists) {
          if (previous.data()!.requestHash !== hash)
            throw new ApiError(
              409,
              'IDEMPOTENCY_CONFLICT',
              'This request identifier was already used for different content.',
            );
          return roadmapProposalSchema.parse(previous.data()!.value);
        }
        const current = await read(tx, target);
        checkRevision(current, revision);
        const proposal = roadmapProposalSchema.parse(build(current));
        bounded(proposal);
        tx.create(proposalRef, {
          value: proposal,
          requestHash: hash,
          createdAt: now().toISOString(),
        });
        return proposal;
      });
    },
    async proposals(uid, id) {
      await this.get(uid, id);
      return (
        await ref(uid, id).collection('proposals').orderBy('createdAt', 'desc').limit(10).get()
      ).docs.map((d) => roadmapProposalSchema.parse(d.data().value));
    },
    async approve(uid, id, proposalId, revision) {
      return db.runTransaction(async (tx) => {
        const target = ref(uid, id),
          current = await read(tx, target),
          proposalRef = target.collection('proposals').doc(proposalId);
        const doc = await tx.get(proposalRef);
        if (!doc.exists) throw new ApiError(404, 'NOT_FOUND', 'Rescheduling proposal not found.');
        const proposal = roadmapProposalSchema.parse(doc.data()!.value);
        if (revision !== proposal.baseRevision)
          throw new ApiError(409, 'REVISION_CONFLICT', 'Reload the proposal before approving.');
        if (proposal.state === 'applied') return current;
        checkRevision(current, revision);
        if (proposal.expiresAt <= now().toISOString())
          throw new ApiError(
            409,
            'PROPOSAL_EXPIRED',
            'This proposal expired. Generate a new proposal.',
          );
        const next = roadmapSchema.parse({ ...proposal.candidate, updatedAt: now().toISOString() });
        tx.update(target, { value: next, summary: summary(next), updatedAt: next.updatedAt });
        tx.update(proposalRef, { 'value.state': 'applied' });
        event(tx, target, {
          action: `rescheduled.${proposal.reason}`,
          at: next.updatedAt,
          proposalId,
        });
        return next;
      });
    },
    async history(uid, id) {
      await this.get(uid, id);
      return (
        await ref(uid, id).collection('events').orderBy('at', 'desc').limit(100).get()
      ).docs.map((d) => ({ id: d.id, ...d.data() }) as RoadmapEvent);
    },
  };
}
