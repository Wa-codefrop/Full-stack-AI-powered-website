import { Buffer } from 'node:buffer';
import { FieldPath, type Firestore, type Transaction } from 'firebase-admin/firestore';
import { z } from 'zod';
import {
  checkpointSessionStateSchema,
  checkpointSessionViewSchema,
  checkpointSessionSummarySchema,
  checkpointSubmissionSchema,
  type CheckpointSessionState,
  type AttemptPatch,
} from '@competencyprep/contracts';
import { ApiError } from '../domain.js';
import { attemptDigest, immutableAttempt, patchAttempt } from './attempt-policy.js';
import { validateCheckpointMaterial } from './checkpoint-grading.js';
import {
  gradeCheckpointSubmission,
  type PreparedCheckpointSession,
} from './checkpoint-session-policy.js';

const hash = z.string().regex(/^[a-f0-9]{64}$/);
const rootSchema = z
  .object({
    ownerUid: z.string().min(1).max(128),
    state: checkpointSessionStateSchema,
    issueHash: hash,
    stateHash: hash,
    materialHash: hash,
    submissionHash: hash.nullable(),
  })
  .strict();
const secretSchema = z.object({ seed: hash, material: z.unknown(), paperHash: hash }).strict();
const submissionSchema = z
  .object({ result: checkpointSubmissionSchema, submitHash: hash.nullable() })
  .strict();
const quotaSchema = z
  .object({ count: z.number().int().min(0).max(100), activeId: z.string().uuid().nullable() })
  .strict();
const operationSchema = z.object({ action: z.enum(['save', 'submit']), hash }).strict();
type Bundle = {
  record: z.infer<typeof rootSchema>;
  secret: Omit<z.infer<typeof secretSchema>, 'material'> & {
    material: ReturnType<typeof validateCheckpointMaterial>;
  };
  submission: z.infer<typeof submissionSchema> | null;
  quota: z.infer<typeof quotaSchema>;
};
const invalid = () =>
  new ApiError(
    503,
    'CHECKPOINT_SESSION_INVALID',
    'This checkpoint session is temporarily unavailable.',
  );
function stored<T>(read: () => T): T {
  try {
    return read();
  } catch {
    throw invalid();
  }
}
function bounded(value: unknown, limit: number) {
  if (Buffer.byteLength(JSON.stringify(value), 'utf8') > limit)
    throw new ApiError(
      413,
      'CHECKPOINT_SESSION_TOO_LARGE',
      'This checkpoint exceeds its saved-content limit.',
    );
}
export function checkpointSessionRepository(db: Firestore, now = () => new Date()) {
  const owner = (uid: string) => db.collection('users').doc(encodeURIComponent(uid));
  const sessions = (uid: string) => owner(uid).collection('checkpointSessions');
  const target = (uid: string, id: string) => sessions(uid).doc(id);
  const materialRef = (uid: string, id: string) =>
    owner(uid).collection('checkpointSessionMaterial').doc(id);
  const submissionRef = (uid: string, id: string) =>
    owner(uid).collection('checkpointSessionSubmissions').doc(id);
  const quotaRef = (uid: string) => owner(uid).collection('private').doc('checkpointSessionQuota');
  async function read(tx: Transaction, uid: string, id: string): Promise<Bundle> {
    const [doc, privateDoc, resultDoc, quotaDoc] = await tx.getAll(
      target(uid, id),
      materialRef(uid, id),
      submissionRef(uid, id),
      quotaRef(uid),
    );
    if (!doc!.exists) throw new ApiError(404, 'NOT_FOUND', 'Checkpoint session not found.');
    return stored(() => {
      const record = rootSchema.parse(doc!.data()),
        raw = secretSchema.parse(privateDoc!.data()),
        secret = { ...raw, material: validateCheckpointMaterial(raw.material) },
        quota = quotaSchema.parse(quotaDoc!.data()),
        s = record.state;
      const start = Date.parse(s.startedAt),
        end = Date.parse(s.deadlineAt);
      if (
        record.ownerUid !== uid ||
        s.id !== id ||
        !quota.count ||
        record.stateHash !== attemptDigest([uid, s]) ||
        record.materialHash !== attemptDigest(secret) ||
        secret.paperHash !== attemptDigest([uid, immutableAttempt(s)]) ||
        attemptDigest(s.definition) !== attemptDigest(secret.material.definition) ||
        s.durationSeconds !== s.definition.durationMinutes * 60 ||
        end !== start + s.durationSeconds * 1000
      )
        throw invalid();
      const questions = [...secret.material.objective, ...secret.material.practical].map(
          (e) => e.question,
        ),
        rubrics = [
          ...new Map(
            secret.material.practical.map((p) => [`${p.rubric.id}:${p.rubric.version}`, p.rubric]),
          ).values(),
        ];
      if (
        new Set(s.questions.map((q) => q.id)).size !== s.questions.length ||
        questions.length !== s.questions.length ||
        questions.some((q) => !s.questions.some((p) => attemptDigest(p) === attemptDigest(q))) ||
        attemptDigest(rubrics) !== attemptDigest(s.rubrics)
      )
        throw invalid();
      patchAttempt(
        { ...s, answers: [], flaggedQuestionIds: [] },
        {
          expectedRevision: s.revision,
          answers: s.answers,
          flaggedQuestionIds: s.flaggedQuestionIds,
        },
      );
      if (s.status === 'active') {
        if (
          s.submittedAt ||
          s.submissionReason ||
          resultDoc!.exists ||
          record.submissionHash ||
          quota.activeId !== id
        )
          throw invalid();
        return { record, secret, quota, submission: null };
      }
      const submission = submissionSchema.parse(resultDoc!.data());
      if (
        !s.submittedAt ||
        !s.submissionReason ||
        quota.activeId === id ||
        record.submissionHash !== attemptDigest([secret.paperHash, s.answers, submission]) ||
        submission.result.submittedAt !== s.submittedAt ||
        Date.parse(s.submittedAt) < start ||
        Date.parse(s.submittedAt) > end ||
        (s.submissionReason === 'deadline' && s.submittedAt !== s.deadlineAt)
      )
        throw invalid();
      return { record, secret, quota, submission };
    });
  }
  const view = (b: Bundle, at: Date) =>
    checkpointSessionViewSchema.parse({
      ...b.record.state,
      result: b.submission?.result ?? null,
      serverTime: at.toISOString(),
    });
  function event(
    tx: Transaction,
    uid: string,
    s: CheckpointSessionState,
    action: string,
    at: string,
  ) {
    tx.create(target(uid, s.id).collection('events').doc(String(s.revision).padStart(6, '0')), {
      action,
      revision: s.revision,
      at,
    });
  }
  function finish(
    tx: Transaction,
    uid: string,
    b: Bundle,
    reason: 'manual' | 'deadline',
    at: Date,
    submitHash: string | null,
  ): Bundle {
    const previous = b.record.state,
      state = checkpointSessionStateSchema.parse({
        ...previous,
        status: 'submitted',
        revision: previous.revision + 1,
        submittedAt:
          reason === 'deadline'
            ? previous.deadlineAt
            : new Date(Math.max(Date.parse(previous.startedAt), at.getTime())).toISOString(),
        submissionReason: reason,
      });
    const submission = submissionSchema.parse({
      result: gradeCheckpointSubmission(state, b.secret.material),
      submitHash,
    });
    bounded(submission, 400000);
    const record = {
        ...b.record,
        state,
        stateHash: attemptDigest([uid, state]),
        submissionHash: attemptDigest([b.secret.paperHash, state.answers, submission]),
      },
      quota = { ...b.quota, activeId: null };
    tx.set(target(uid, state.id), record);
    tx.create(submissionRef(uid, state.id), submission);
    tx.set(quotaRef(uid), quota);
    event(tx, uid, state, 'submitted', state.submittedAt!);
    return { ...b, record, submission, quota };
  }
  const expired = (b: Bundle, at: Date) =>
    b.record.state.status === 'active' && at.getTime() >= Date.parse(b.record.state.deadlineAt);
  async function get(uid: string, id: string) {
    return db.runTransaction(async (tx) => {
      let b = await read(tx, uid, id);
      const at = now();
      if (expired(b, at)) b = finish(tx, uid, b, 'deadline', at, null);
      return view(b, at);
    });
  }
  return {
    get,
    async submitted(tx: Transaction, uid: string, id: string) {
      const bundle = await read(tx, uid, id);
      if (bundle.record.state.status !== 'submitted')
        throw new ApiError(
          409,
          'CHECKPOINT_ACTIVE',
          'Submit this checkpoint before requesting evaluation.',
        );
      return {
        state: bundle.record.state,
        material: bundle.secret.material,
        submissionHash: bundle.record.submissionHash!,
      };
    },
    async existing(uid: string, id: string, issueHash: string) {
      const doc = await target(uid, id).get();
      if (!doc.exists) return null;
      const row = stored(() => rootSchema.parse(doc.data()));
      if (row.issueHash !== issueHash)
        throw new ApiError(
          409,
          'IDEMPOTENCY_CONFLICT',
          'This checkpoint UUID was used with different settings.',
        );
      return get(uid, id);
    },
    async active(uid: string) {
      const doc = await quotaRef(uid).get(),
        quota = stored(() =>
          quotaSchema.parse(doc.exists ? doc.data() : { count: 0, activeId: null }),
        );
      if (!quota.activeId) return null;
      try {
        return await get(uid, quota.activeId);
      } catch {
        throw invalid();
      }
    },
    async create(uid: string, id: string, issueHash: string, prepared: PreparedCheckpointSession) {
      bounded(prepared.paper, 450000);
      return db.runTransaction(async (tx) => {
        const [doc, q, oldMaterial, oldResult] = await tx.getAll(
          target(uid, id),
          quotaRef(uid),
          materialRef(uid, id),
          submissionRef(uid, id),
        );
        if (doc!.exists) {
          let b = await read(tx, uid, id);
          if (b.record.issueHash !== issueHash)
            throw new ApiError(
              409,
              'IDEMPOTENCY_CONFLICT',
              'This checkpoint UUID was used with different settings.',
            );
          const at = now();
          if (expired(b, at)) b = finish(tx, uid, b, 'deadline', at, null);
          return { created: false, session: view(b, at) };
        }
        if (oldMaterial!.exists || oldResult!.exists) throw invalid();
        const quota = stored(() =>
          quotaSchema.parse(q!.exists ? q!.data() : { count: 0, activeId: null }),
        );
        if (quota.activeId)
          throw new ApiError(
            409,
            'ACTIVE_CHECKPOINT',
            'Resume or submit your active checkpoint first.',
          );
        if (quota.count >= 100)
          throw new ApiError(
            429,
            'CHECKPOINT_LIMIT',
            'The limit is 100 saved checkpoint sessions per account.',
          );
        const at = now(),
          state = checkpointSessionStateSchema.parse({
            ...prepared.paper,
            id,
            startedAt: at.toISOString(),
            deadlineAt: new Date(
              at.getTime() + prepared.paper.durationSeconds * 1000,
            ).toISOString(),
            status: 'active',
            revision: 0,
            submittedAt: null,
            submissionReason: null,
            answers: [],
            flaggedQuestionIds: [],
          });
        const secret = {
          ...secretSchema.parse({
            seed: prepared.seed,
            material: prepared.material,
            paperHash: attemptDigest([uid, immutableAttempt(state)]),
          }),
          material: validateCheckpointMaterial(prepared.material),
        };
        bounded(secret, 800000);
        const record = rootSchema.parse({
            ownerUid: uid,
            state,
            issueHash,
            stateHash: attemptDigest([uid, state]),
            materialHash: attemptDigest(secret),
            submissionHash: null,
          }),
          nextQuota = { count: quota.count + 1, activeId: id };
        tx.create(target(uid, id), record);
        tx.create(materialRef(uid, id), secret);
        tx.set(quotaRef(uid), nextQuota);
        event(tx, uid, state, 'created', state.startedAt);
        return {
          created: true,
          session: view({ record, secret, quota: nextQuota, submission: null }, at),
        };
      });
    },
    async change(
      uid: string,
      id: string,
      action: 'save' | 'submit',
      input: AttemptPatch,
      operationId: string,
    ) {
      const operation = target(uid, id).collection('operations').doc(operationId),
        hash = attemptDigest([action, input]);
      return db.runTransaction(async (tx) => {
        let b = await read(tx, uid, id);
        const previous = await tx.get(operation),
          at = now();
        if (previous.exists) {
          const row = stored(() => operationSchema.parse(previous.data()));
          if (row.action !== action || row.hash !== hash)
            throw new ApiError(
              409,
              'IDEMPOTENCY_CONFLICT',
              'This operation UUID was used with different content.',
            );
          if (expired(b, at)) b = finish(tx, uid, b, 'deadline', at, null);
          return { closed: false, session: view(b, at) };
        }
        if (expired(b, at)) b = finish(tx, uid, b, 'deadline', at, null);
        if (b.record.state.status === 'submitted') {
          const replay =
            action === 'submit' &&
            (b.record.state.submissionReason === 'deadline' || b.submission!.submitHash === hash);
          return { closed: !replay, session: view(b, at) };
        }
        if (b.record.state.revision !== input.expectedRevision)
          throw new ApiError(409, 'REVISION_CONFLICT', 'Reload the checkpoint before updating it.');
        if (action === 'save' && b.record.state.revision >= 1000)
          throw new ApiError(
            429,
            'CHECKPOINT_UPDATE_LIMIT',
            'Saved-update limit reached. Submit your checkpoint to preserve its responses.',
          );
        const state = checkpointSessionStateSchema.parse(patchAttempt(b.record.state, input));
        bounded(state, 800000);
        b = { ...b, record: { ...b.record, state } };
        if (action === 'submit') b = finish(tx, uid, b, 'manual', at, hash);
        else {
          b.record.state = { ...state, revision: state.revision + 1 };
          b.record.stateHash = attemptDigest([uid, b.record.state]);
          tx.set(target(uid, id), b.record);
          event(tx, uid, b.record.state, 'saved', at.toISOString());
        }
        tx.create(operation, { action, hash });
        return { closed: false, session: view(b, at) };
      });
    },
    async list(uid: string, limit: number, cursor?: string) {
      let query = sessions(uid)
        .orderBy(FieldPath.documentId())
        .limit(limit + 1)
        .select();
      if (cursor) query = query.startAfter(cursor);
      const docs = (await query.get()).docs,
        page = docs.slice(0, limit);
      const items = await Promise.all(
        page.map(async (doc) => {
          const s = await get(uid, doc.id);
          return checkpointSessionSummarySchema.parse({
            id: s.id,
            checkpoint: { id: s.definition.id, version: s.definition.version },
            memoryMapId: s.memoryMapId,
            status: s.status,
            revision: s.revision,
            startedAt: s.startedAt,
            deadlineAt: s.deadlineAt,
            submittedAt: s.submittedAt,
            objectivePercentage: s.result?.objective.percentage ?? null,
            outcome: s.result?.outcome ?? null,
          });
        }),
      );
      return { items, nextId: docs.length > limit ? page.at(-1)!.id : null };
    },
  };
}
export type CheckpointSessionRepository = ReturnType<typeof checkpointSessionRepository>;
