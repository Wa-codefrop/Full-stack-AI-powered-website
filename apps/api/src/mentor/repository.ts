import {
  Timestamp,
  type Firestore,
  type Transaction,
  type DocumentReference,
} from 'firebase-admin/firestore';
import { z } from 'zod';
import type {
  MentorSession,
  MentorReply,
  MentorUsage,
  MentorTurn,
  MentorGenerate,
} from '@competencyprep/contracts';
import { ApiError } from '../domain.js';
import { digest, limits, billedTokens, promptVersion } from './policy.js';

export type ContextFence = {
  memory: string;
  preferences: string;
  roadmap: string;
  policy: string;
  configuration: string;
};
export type LessonRecord = {
  value: MentorSession;
  hash: string;
  fence: ContextFence | null;
  keys: MentorReply['questions'];
  reports: { turnId: string; reason: string; message: string; at: string }[];
};
const quotaSchema = z
  .object({
    day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    requests: z.number().int().nonnegative(),
    chargedTokens: z.number().int().nonnegative(),
    activeUntil: z.number().int().nonnegative(),
    activeId: z.string(),
  })
  .strict();
export type MentorQuotaConfig = {
  ownerRequests: number;
  ownerTokens: number;
  globalRequests: number;
  globalTokens: number;
};
export function mentorRepository(
  db: Firestore,
  now = () => new Date(),
  caps: MentorQuotaConfig = limits,
) {
  const owner = (uid: string) => db.collection('users').doc(encodeURIComponent(uid));
  const sessions = (uid: string) => owner(uid).collection('mentorSessions');
  const ref = (uid: string, id: string) => sessions(uid).doc(id);
  const quota = (uid: string) => owner(uid).collection('private').doc('mentorQuota');
  const global = db.collection('aiUsageWindows').doc('mentor');
  const read = async (tx: Transaction, target: DocumentReference) => {
    const d = await tx.get(target);
    if (!d.exists || d.data()!.value.deleted)
      throw new ApiError(404, 'NOT_FOUND', 'Lesson not found.');
    return d.data() as LessonRecord;
  };
  const check = (v: MentorSession, revision: number) => {
    if (v.revision !== revision)
      throw new ApiError(
        409,
        'REVISION_CONFLICT',
        'This lesson changed. Reload before continuing.',
      );
  };
  const bounded = (r: LessonRecord) => {
    if (Buffer.byteLength(JSON.stringify(r), 'utf8') > 650000)
      throw new ApiError(
        413,
        'LESSON_TOO_LARGE',
        'This saved lesson is full. Start another lesson.',
      );
  };
  const decodeQuota = (data: unknown) => {
    if (data === undefined)
      return {
        day: now().toISOString().slice(0, 10),
        requests: 0,
        chargedTokens: 0,
        activeUntil: 0,
        activeId: '',
      };
    const parsed = quotaSchema.safeParse(data);
    if (!parsed.success)
      throw new ApiError(
        503,
        'AI_QUOTA_UNAVAILABLE',
        'Mentor usage limits are unavailable. Saved lessons remain readable.',
      );
    return parsed.data.day === now().toISOString().slice(0, 10)
      ? parsed.data
      : { ...parsed.data, day: now().toISOString().slice(0, 10), requests: 0, chargedTokens: 0 };
  };
  async function fences(uid: string, v: MentorSession, tx?: Transaction): Promise<ContextFence> {
    const map = owner(uid).collection('memoryMaps').doc(v.mapId);
    const refs = [
      map,
      map.collection('topics').doc(v.topicId),
      owner(uid).collection('private').doc('learningPreferences'),
      owner(uid).collection('private').doc('aiIntegration'),
      db.collection('masteryPolicySettings').doc('active'),
    ];
    if (v.roadmapId) refs.push(owner(uid).collection('roadmaps').doc(v.roadmapId));
    const docs = tx ? await tx.getAll(...refs) : await db.getAll(...refs);
    if (!docs[0]!.exists) throw new ApiError(404, 'NOT_FOUND', 'Memory map not found.');
    return {
      memory: digest([
        docs[0]!.data()!.graphRevision ?? 0,
        docs[0]!.data()!.value.revision,
        docs[1]!.data()?.revision ?? 0,
      ]),
      preferences: v.consent.preferences ? digest(docs[2]!.data()?.revision ?? 0) : '',
      configuration: docs[3]!.data()?.configurationId ?? '',
      policy: digest(docs[4]!.data()?.policy?.version ?? null),
      roadmap: v.roadmapId ? digest(docs[5]!.data()?.value.revision ?? null) : '',
    };
  }
  return {
    fences,
    async list(uid: string) {
      return (await sessions(uid).where('active', '==', true).limit(50).get()).docs
        .map((d) => (d.data() as LessonRecord).value)
        .filter((v) => !v.deleted)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(({ id, title, mode, stage, revision, createdAt }) => ({
          id,
          title,
          mode,
          stage,
          revision,
          createdAt,
        }));
    },
    async get(uid: string, id: string) {
      return db.runTransaction((tx) => read(tx, ref(uid, id)));
    },
    async create(uid: string, record: LessonRecord) {
      return db.runTransaction(async (tx) => {
        const target = ref(uid, record.value.id),
          existing = await tx.get(target);
        if (existing.exists) {
          const old = existing.data() as LessonRecord;
          if (old.hash !== record.hash || old.value.deleted)
            throw new ApiError(
              409,
              'IDEMPOTENCY_CONFLICT',
              'This lesson identifier has already been used.',
            );
          return old.value;
        }
        const counter = owner(uid).collection('private').doc('mentorSessionQuota'),
          snap = await tx.get(counter),
          count = snap.data()?.count ?? 0;
        if (!Number.isSafeInteger(count) || count < 0)
          throw new ApiError(503, 'QUOTA_UNAVAILABLE', 'Saved lesson limits are unavailable.');
        if (count >= limits.maxSessions)
          throw new ApiError(
            429,
            'LESSON_LIMIT',
            'Delete a saved lesson before creating another. The limit is 50.',
          );
        tx.create(target, { ...record, createdAt: record.value.createdAt, active: true });
        tx.set(counter, { count: count + 1 });
        return record.value;
      });
    },
    async change(
      uid: string,
      id: string,
      revision: number,
      update: (record: LessonRecord) => LessonRecord,
    ) {
      return db.runTransaction(async (tx) => {
        const target = ref(uid, id),
          r = await read(tx, target);
        check(r.value, revision);
        const next = update(r);
        if (next === r) return r.value;
        next.value.revision = revision + 1;
        bounded(next);
        tx.set(target, { ...next, createdAt: next.value.createdAt, active: true });
        return next.value;
      });
    },
    async invalidate(uid: string, id: string, revision: number) {
      return this.change(uid, id, revision, (r) => ({
        ...r,
        fence: null,
        keys: null,
        reports: [],
        value: {
          ...r.value,
          turns: [],
          summary: '',
          stage: 0,
          checkpoint: null,
          practiceHistory: [],
          contextKey: null,
          contextNotice:
            'Learning context changed. Earlier derived conversation was cleared to protect corrected or deleted information.',
        },
      }));
    },
    async remove(uid: string, id: string, revision: number) {
      return db.runTransaction(async (tx) => {
        const target = ref(uid, id),
          r = await read(tx, target);
        check(r.value, revision);
        const counter = owner(uid).collection('private').doc('mentorSessionQuota'),
          snap = await tx.get(counter),
          count = snap.data()?.count;
        if (!Number.isSafeInteger(count) || count < 1)
          throw new ApiError(503, 'QUOTA_UNAVAILABLE', 'Saved lesson limits are unavailable.');
        tx.set(target, {
          hash: r.hash,
          active: false,
          createdAt: r.value.createdAt,
          value: { id, deleted: true, revision: revision + 1 },
        });
        tx.set(counter, { count: count - 1 });
      });
    },
    async usage(uid: string): Promise<MentorUsage> {
      const q = decodeQuota((await quota(uid).get()).data());
      return {
        day: q.day,
        requests: q.requests,
        chargedTokens: q.chargedTokens,
        activeUntil: q.activeUntil,
        limitRequests: caps.ownerRequests,
        limitTokens: caps.ownerTokens,
      };
    },
    async completed(
      uid: string,
      id: string,
      requestId: string,
      input: MentorGenerate,
      fence: ContextFence,
    ) {
      return db.runTransaction(async (tx) => {
        const r = await read(tx, ref(uid, id)),
          request = await tx.get(owner(uid).collection('mentorRequests').doc(requestId));
        if (!request.exists) return null;
        const d = request.data()!;
        if (d.hash !== digest({ input, promptVersion }) || d.sessionId !== id)
          throw new ApiError(
            409,
            'IDEMPOTENCY_CONFLICT',
            'This request identifier belongs to different content.',
          );
        const current = await fences(uid, r.value, tx);
        if (
          d.state === 'complete' &&
          Number.isSafeInteger(d.cacheUntil) &&
          d.cacheUntil > now().getTime() &&
          r.value.consent.external &&
          d.consentEpoch === r.value.consentEpoch &&
          d.fenceKey === digest(fence) &&
          digest(current) === digest(fence) &&
          r.value.turns.some((t) => t.id === requestId)
        )
          return r.value;
        throw new ApiError(
          409,
          'AI_REQUEST_USED',
          'This request is pending, expired or invalidated. Reload saved lessons before explicitly requesting another response.',
        );
      });
    },
    async reserve(
      uid: string,
      id: string,
      requestId: string,
      revision: number,
      hash: string,
      fence: ContextFence,
      reserved: number,
    ) {
      return db.runTransaction(async (tx) => {
        const r = await read(tx, ref(uid, id)),
          request = owner(uid).collection('mentorRequests').doc(requestId),
          previous = await tx.get(request);
        const currentFence = await fences(uid, r.value, tx);
        if (!r.value.consent.external)
          throw new ApiError(403, 'AI_CONSENT_REQUIRED', 'External mentor consent is required.');
        if (digest(currentFence) !== digest(fence))
          throw new ApiError(
            409,
            'AI_CONTEXT_CHANGED',
            'Learning context changed. Reload before continuing.',
          );
        if (previous.exists) {
          const d = previous.data()!;
          if (d.hash !== hash || d.sessionId !== id)
            throw new ApiError(
              409,
              'IDEMPOTENCY_CONFLICT',
              'This request identifier belongs to different content.',
            );
          if (
            d.state === 'complete' &&
            Number.isSafeInteger(d.cacheUntil) &&
            d.cacheUntil > now().getTime() &&
            d.consentEpoch === r.value.consentEpoch &&
            d.fenceKey === digest(fence) &&
            r.value.turns.some((t) => t.id === requestId)
          )
            return { cached: true as const, value: r.value };
          throw new ApiError(
            409,
            'AI_REQUEST_USED',
            'This request is pending, expired or already used. Reload saved lessons before explicitly starting a new request.',
          );
        }
        check(r.value, revision);
        const oq = decodeQuota((await tx.get(quota(uid))).data()),
          gq = decodeQuota((await tx.get(global)).data());
        if (oq.activeUntil > now().getTime())
          throw new ApiError(
            409,
            'AI_REQUEST_PENDING',
            'Another mentor request is running. Wait before starting a new one.',
          );
        if (
          oq.requests >= caps.ownerRequests ||
          oq.chargedTokens + reserved > caps.ownerTokens ||
          gq.requests >= caps.globalRequests ||
          gq.chargedTokens + reserved > caps.globalTokens
        )
          throw new ApiError(
            429,
            'MENTOR_QUOTA',
            'Mentor usage budget is exhausted for today. Saved lessons remain available.',
          );
        const activeUntil = now().getTime() + limits.leaseMs;
        tx.set(quota(uid), {
          ...oq,
          requests: oq.requests + 1,
          chargedTokens: oq.chargedTokens + reserved,
          activeUntil,
          activeId: requestId,
        });
        tx.set(global, {
          ...gq,
          requests: gq.requests + 1,
          chargedTokens: gq.chargedTokens + reserved,
        });
        tx.create(request, {
          sessionId: id,
          hash,
          state: 'pending',
          consentEpoch: r.value.consentEpoch,
          fenceKey: digest(fence),
          reserved,
          day: oq.day,
          leaseUntil: activeUntil,
          cacheUntil: now().getTime() + 86400000,
          createdAt: now().toISOString(),
          expiresAt: Timestamp.fromMillis(now().getTime() + 90 * 86400000),
        });
        return { cached: false as const, value: r.value };
      });
    },
    async finish(
      uid: string,
      id: string,
      requestId: string,
      revision: number,
      fence: ContextFence,
      reply: MentorReply,
      turn: MentorTurn,
      inputTokens: number | null,
      outputTokens: number | null,
    ) {
      return db.runTransaction(async (tx) => {
        const target = ref(uid, id),
          r = await read(tx, target),
          request = owner(uid).collection('mentorRequests').doc(requestId),
          attempt = (await tx.get(request)).data();
        const oq = decodeQuota((await tx.get(quota(uid))).data()),
          gq = decodeQuota((await tx.get(global)).data()),
          current = await fences(uid, r.value, tx);
        check(r.value, revision);
        if (
          !attempt ||
          attempt.state !== 'pending' ||
          oq.activeId !== requestId ||
          attempt.leaseUntil < now().getTime() ||
          !r.value.consent.external ||
          attempt.consentEpoch !== r.value.consentEpoch ||
          digest(current) !== digest(fence)
        )
          throw new ApiError(
            409,
            'AI_CONTEXT_CHANGED',
            'The request expired or its consent, connection or learning context changed. Its reply was not saved.',
          );
        const charged = billedTokens(inputTokens, outputTokens, attempt.reserved);
        const next: LessonRecord = {
          ...r,
          fence,
          keys: turn.stage === 5 ? reply.questions : turn.action === 'reteach' ? null : r.keys,
          value: {
            ...r.value,
            stage: turn.stage === 6 ? 5 : turn.stage,
            revision: revision + 1,
            turns: [...r.value.turns, turn],
            summary: turn.stage === 5 ? 'Checkpoint awaiting submission.' : reply.summary,
            practiceHistory:
              turn.action === 'reteach' && r.value.checkpoint
                ? [...r.value.practiceHistory, r.value.checkpoint]
                : r.value.practiceHistory,
            contextKey: digest(fence),
            contextNotice: null,
            checkpoint:
              turn.stage === 5
                ? {
                    questions: reply.questions!.map(({ question, options }) => ({
                      question,
                      options,
                    })),
                    practical: reply.practical!,
                    result: null,
                  }
                : turn.action === 'reteach'
                  ? null
                  : r.value.checkpoint,
          },
        };
        bounded(next);
        tx.set(target, { ...next, createdAt: next.value.createdAt, active: true });
        const refund = attempt.reserved - charged;
        tx.update(request, {
          state: 'complete',
          providerId: turn.providerId,
          model: turn.model,
          inputTokens,
          outputTokens,
          chargedTokens: charged,
          completedAt: now().toISOString(),
        });
        tx.set(quota(uid), {
          ...oq,
          chargedTokens:
            oq.day === attempt.day ? Math.max(0, oq.chargedTokens - refund) : oq.chargedTokens,
          activeUntil: 0,
          activeId: '',
        });
        tx.set(global, {
          ...gq,
          chargedTokens:
            gq.day === attempt.day ? Math.max(0, gq.chargedTokens - refund) : gq.chargedTokens,
        });
        return next.value;
      });
    },
    async fail(uid: string, requestId: string) {
      await db.runTransaction(async (tx) => {
        const request = owner(uid).collection('mentorRequests').doc(requestId),
          d = (await tx.get(request)).data(),
          q = decodeQuota((await tx.get(quota(uid))).data());
        if (d?.state === 'pending') {
          tx.update(request, {
            state: 'failed',
            chargedTokens: d.reserved,
            completedAt: now().toISOString(),
          });
          if (q.activeId === requestId) tx.set(quota(uid), { ...q, activeUntil: 0, activeId: '' });
        }
      });
    },
  };
}
export type MentorRepository = ReturnType<typeof mentorRepository>;
