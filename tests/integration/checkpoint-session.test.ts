import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import { randomUUID, createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import request from 'supertest';
import pino from 'pino';
import { getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import {
  initializeTestEnvironment,
  assertFails,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { createApp } from '../../apps/api/src/app.js';
import { firebaseServices } from '../../apps/api/src/firebase.js';
import { loadConfig } from '../../apps/api/src/config.js';
import { ApiError, type Identity } from '../../apps/api/src/domain.js';
import { memoryRepository } from '../../apps/api/src/memory/repository.js';
import { memoryService } from '../../apps/api/src/memory/service.js';
import {
  assessmentBankRepository,
  assessmentResourceId,
} from '../../apps/api/src/assessments/bank-repository.js';
import { assessmentBankService } from '../../apps/api/src/assessments/bank-service.js';
import {
  checkpointRepository,
  checkpointResourceId,
} from '../../apps/api/src/assessments/checkpoint-repository.js';
import { checkpointService } from '../../apps/api/src/assessments/checkpoint-service.js';
import { checkpointSessionRepository } from '../../apps/api/src/assessments/checkpoint-session-repository.js';
import { checkpointSessionService } from '../../apps/api/src/assessments/checkpoint-session-service.js';
import { prepareCheckpointSession } from '../../apps/api/src/assessments/checkpoint-session-policy.js';
import { attemptDigest } from '../../apps/api/src/assessments/attempt-policy.js';
import {
  normalizedAssessmentText,
  checkpointSessionStateSchema,
  type CheckpointSessionView,
} from '../../packages/contracts/src/index.js';
import { checkpointFixture } from '../fixtures/checkpoint.js';
import { checkpointSessionNow } from '../fixtures/checkpoint-session.js';
import { assessmentCurriculum } from '../fixtures/assessment-publications.js';
import { emulatorAddress } from '../fixtures/emulators.js';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Use isolated emulators.');
const config = loadConfig({ ...process.env, APP_ENV: 'test' }),
  services = firebaseServices(config),
  db = getFirestore(getApp(config.FIREBASE_PROJECT_ID)),
  auth = getAuth(getApp(config.FIREBASE_PROJECT_ID));
const users: { token: string; identity: Identity }[] = [],
  clean = new Set<string>(),
  base = checkpointFixture();
const hash = (v: unknown) => createHash('sha256').update(JSON.stringify(v)).digest('hex');
const catalogue = {
  ...services.catalogue,
  get: async (id: string, version: string) => {
    if (id !== 'synthetic-memory' || !['v1', 'v2'].includes(version))
      throw new ApiError(404, 'NOT_FOUND', 'Curriculum not found.');
    return { ...assessmentCurriculum(), version };
  },
};
const banks = assessmentBankRepository(db),
  publisher = assessmentBankService(banks, catalogue),
  definitions = checkpointRepository(db),
  approval = checkpointService(definitions, banks, catalogue),
  memory = memoryService(memoryRepository(db), catalogue);
let rules: RulesTestEnvironment;
async function user(verified = true, capabilities: string[] = []) {
  const email = `checkpoint-session-${randomUUID()}@example.test`,
    u = await auth.createUser({ email, password: 'Synthetic-only!2026', emailVerified: verified });
  await auth.setCustomUserClaims(u.uid, { capabilities });
  const response = await fetch(
    `http://${config.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'Synthetic-only!2026', returnSecureToken: true }),
    },
  );
  const entry = {
    token: ((await response.json()) as { idToken: string }).idToken,
    identity: {
      uid: u.uid,
      email,
      emailVerified: verified,
      displayName: 'Synthetic checkpoint owner',
      authTime: 0,
      capabilities,
    },
  };
  users.push(entry);
  return entry;
}
beforeAll(async () => {
  rules = await initializeTestEnvironment({
    projectId: config.FIREBASE_PROJECT_ID,
    firestore: {
      ...emulatorAddress(config.FIRESTORE_EMULATOR_HOST),
      rules: readFileSync('infra/firebase/firestore.rules', 'utf8'),
    },
  });
  const admin = await user(true, ['curriculum:publish']),
    editor = await user(true, ['assessment:publish']);
  for (const r of base.snapshot.rubrics) {
    const key = randomUUID();
    clean.add(`assessmentRubricVersions/${assessmentResourceId(r.rubric)}`);
    clean.add(`assessmentPublicationRequests/${hash([editor.identity.uid, key])}`);
    await publisher.publishRubric(editor.identity, r, randomUUID(), key);
  }
  for (const { publication: q } of base.snapshot.entries) {
    const key = randomUUID();
    clean.add(`questionVersions/${assessmentResourceId(q.question)}`);
    clean.add(`answerKeys/${assessmentResourceId(q.question)}`);
    clean.add(
      `assessmentPromptClaims/${hash([q.curriculum.id, q.curriculum.version, normalizedAssessmentText(q.question.prompt)])}`,
    );
    clean.add(`assessmentPublicationRequests/${hash([editor.identity.uid, key])}`);
    await publisher.publishQuestion(editor.identity, q, randomUUID(), key);
  }
  const bankKey = randomUUID();
  clean.add(`assessmentBankVersions/${assessmentResourceId(base.snapshot.bank)}`);
  clean.add(`assessmentPublicationRequests/${hash([editor.identity.uid, bankKey])}`);
  await publisher.publishBank(editor.identity, base.snapshot.bank, randomUUID(), bankKey);
  const key = randomUUID();
  clean.add(`checkpointDefinitionVersions/${checkpointResourceId(base.definition)}`);
  clean.add(`checkpointDefinitionRequests/${hash([admin.identity.uid, key])}`);
  await approval.publish(admin.identity, base.definition, key, randomUUID());
});
afterAll(async () => {
  for (const u of users) {
    for (const d of (
      await db.collection('auditEvents').where('actorId', '==', u.identity.uid).get()
    ).docs)
      clean.add(d.ref.path);
    await db.recursiveDelete(db.collection('users').doc(u.identity.uid));
    await auth.deleteUser(u.identity.uid);
  }
  await Promise.all([...clean].map((p) => db.doc(p).delete()));
  await rules.cleanup();
});
async function fixture(verified = true, capabilities: string[] = []) {
  const owner = await user(verified, capabilities);
  let clock = new Date(checkpointSessionNow);
  const now = () => clock;
  const mapId = randomUUID();
  await memory.create(owner.identity.uid, mapId, {
    title: 'Synthetic checkpoint memory',
    curriculum: { id: 'synthetic-memory', version: 'v1' },
    programme: null,
    timeZone: 'Asia/Karachi',
  });
  const repo = checkpointSessionRepository(db, now),
    service = checkpointSessionService(repo, definitions, banks, catalogue, memory);
  const build = (sessionService = service) =>
      createApp({
        config,
        ...services,
        checkpointSessions: sessionService,
        logger: pino({ level: 'silent' }),
      }),
    app = build();
  const body = { checkpoint: { id: base.definition.id, version: 'v1' }, memoryMapId: mapId };
  const post = (url: string, payload: object, key: string = randomUUID(), target = app) =>
    request(target)
      .post(`/api/v1${url}`)
      .auth(owner.token, { type: 'bearer' })
      .set('Idempotency-Key', key)
      .send(payload);
  return {
    owner,
    body,
    repo,
    service,
    app,
    build,
    now,
    advance: (ms: number) => {
      clock = new Date(clock.getTime() + ms);
    },
    create: (payload: object = body, key: string = randomUUID(), target = app) =>
      post('/checkpoint-sessions', payload, key, target),
    save: (id: string, payload: object, key: string = randomUUID(), target = app) =>
      request(target)
        .put(`/api/v1/checkpoint-sessions/${id}/responses`)
        .auth(owner.token, { type: 'bearer' })
        .set('Idempotency-Key', key)
        .send(payload),
    submit: (id: string, payload: object, key: string = randomUUID(), target = app) =>
      post(`/checkpoint-sessions/${id}/submit`, payload, key, target),
    get: (url: string, target = app) =>
      request(target).get(`/api/v1${url}`).auth(owner.token, { type: 'bearer' }),
    record: (id: string) => db.doc(`users/${owner.identity.uid}/checkpointSessions/${id}`),
    material: (id: string) => db.doc(`users/${owner.identity.uid}/checkpointSessionMaterial/${id}`),
    submission: (id: string) =>
      db.doc(`users/${owner.identity.uid}/checkpointSessionSubmissions/${id}`),
    quota: db.doc(`users/${owner.identity.uid}/private/checkpointSessionQuota`),
    replica: () =>
      build(
        checkpointSessionService(
          checkpointSessionRepository(db, now),
          definitions,
          assessmentBankRepository(db),
          catalogue,
          memory,
        ),
      ),
  };
}
const path = (id: string) => `/checkpoint-sessions/${id}`;
async function issue(
  f: Awaited<ReturnType<typeof fixture>>,
  body: object = f.body,
  key: string = randomUUID(),
): Promise<CheckpointSessionView> {
  const r = await f.create(body, key);
  expect(r.status).toBe(201);
  return r.body.data;
}
const answers = () => [
  ...base.material.objective.map((q) => ({ questionId: q.question.id, selectedOptionIds: ['b'] })),
  {
    questionId: base.subjective.question.id,
    text: '  Exact practical response\nprocess.exit(99);',
  },
];
describe('trusted-source owner checkpoint session lifecycle', () => {
  it('preserves an existing uppercase M03 map identifier exactly instead of targeting another record', async () => {
    const f = await fixture(),
      mapId = `A${randomUUID().slice(1).toUpperCase()}`,
      id = randomUUID();
    await memory.create(f.owner.identity.uid, mapId, {
      title: 'Existing opaque UUID',
      curriculum: { id: 'synthetic-memory', version: 'v1' },
      programme: null,
      timeZone: 'Asia/Karachi',
    });
    const s = await issue(f, { ...f.body, memoryMapId: mapId }, id);
    expect(s.memoryMapId).toBe(mapId);
    expect((await f.get(path(s.id))).body.data.memoryMapId).toBe(mapId);
    expect((await f.create({ ...f.body, memoryMapId: mapId }, id)).status).toBe(200);
    expect((await f.create({ ...f.body, memoryMapId: mapId.toLowerCase() }, id)).status).toBe(409);
  });
  it('requires authentication/verified creation and rejects client settings/score authority', async () => {
    const f = await fixture(false);
    expect((await request(f.app).get('/api/v1/checkpoint-sessions')).status).toBe(401);
    expect((await f.create()).status).toBe(403);
    const valid = await fixture();
    for (const patch of [
      { score: 100 },
      { ownerUid: 'other' },
      { durationMinutes: 1 },
      { definition: base.definition },
      { masteryAwarded: true },
      { mode: 'practice' },
    ])
      expect((await valid.create({ ...valid.body, ...patch })).status).toBe(400);
    expect(
      (
        await request(valid.app)
          .post('/api/v1/checkpoint-sessions')
          .auth(valid.owner.token, { type: 'bearer' })
          .send(valid.body)
      ).status,
    ).toBe(400);
  });
  it('issues only approved pinned questions and stores private material separately', async () => {
    const f = await fixture(),
      s = await issue(f);
    expect(s.mode).toBe('checkpoint');
    expect(s.questions).toHaveLength(6);
    expect(s.durationSeconds).toBe(1800);
    expect(s.result).toBeNull();
    expect(Date.parse(s.deadlineAt) - Date.parse(s.startedAt)).toBe(1800000);
    for (const field of [
      'key',
      'seed',
      'reviewerUid',
      'materialHash',
      'stateHash',
      'paperHash',
      'explanation',
    ])
      expect(JSON.stringify(s)).not.toContain(`"${field}"`);
    expect((await f.material(s.id).get()).data()!.material.objective).toHaveLength(5);
    expect((await f.submission(s.id).get()).exists).toBe(false);
    expect((await f.record(s.id).collection('events').get()).size).toBe(1);
    expect((await f.get(path(s.id))).headers['cache-control']).toBe('no-store');
  });
  it('binds creation UUID/settings to owner and preserves timer/paper across retries', async () => {
    const f = await fixture(),
      id = randomUUID(),
      s = await issue(f, f.body, id);
    f.advance(1000);
    const replay = await f.create(f.body, id.toUpperCase());
    expect(replay.status).toBe(200);
    expect(replay.body.data.questions).toEqual(s.questions);
    expect(replay.body.data.deadlineAt).toBe(s.deadlineAt);
    expect((await f.create({ ...f.body, memoryMapId: randomUUID() }, id)).status).toBe(409);
    const other = await fixture(),
      own = await issue(other, other.body, id);
    expect(own.memoryMapId).not.toBe(s.memoryMapId);
  });
  it('rejects foreign maps, absent definitions, source versions/topics outside the owned map and unmet prerequisites', async () => {
    const f = await fixture(),
      other = await fixture();
    expect((await f.create({ ...f.body, memoryMapId: other.body.memoryMapId })).status).toBe(404);
    expect(
      (await f.create({ ...f.body, checkpoint: { id: 'missing', version: 'v1' } })).status,
    ).toBe(404);
    const map = randomUUID();
    await memory.create(f.owner.identity.uid, map, {
      title: 'Other version',
      curriculum: { id: 'synthetic-memory', version: 'v2' },
      programme: null,
      timeZone: 'Asia/Karachi',
    });
    expect((await f.create({ ...f.body, memoryMapId: map })).body.error.code).toBe(
      'CHECKPOINT_MAP_MISMATCH',
    );
    const noTopic = {
      get: async (uid: string, id: string) => ({ ...(await memory.get(uid, id)), nodes: [] }),
    };
    expect(
      (
        await f.create(
          f.body,
          randomUUID(),
          f.build(checkpointSessionService(f.repo, definitions, banks, catalogue, noTopic)),
        )
      ).body.error.code,
    ).toBe('CHECKPOINT_MAP_MISMATCH');
    const restricted = {
      ...catalogue,
      get: async (id: string, version: string) => {
        const source = await catalogue.get(id, version);
        source.courses[0]!.topics[0]!.prerequisiteTopicIds = ['topic-2'];
        return source;
      },
    };
    const gatedMemory = memoryService(memoryRepository(db), restricted),
      gated = f.build(checkpointSessionService(f.repo, definitions, banks, catalogue, gatedMemory));
    expect((await f.create(f.body, randomUUID(), gated)).body.error.code).toBe(
      'CHECKPOINT_PREREQUISITES',
    );
    expect((await f.quota.get()).exists).toBe(false);
  });
  it('saves exact responses/flags, canonical retries and reloads without resetting time', async () => {
    const f = await fixture(),
      s = await issue(f),
      key = randomUUID(),
      body = {
        expectedRevision: 0,
        answers: answers(),
        flaggedQuestionIds: [base.subjective.question.id],
      };
    const saved = await f.save(s.id, body, key);
    expect(saved.status).toBe(200);
    expect(saved.body.data.revision).toBe(1);
    expect(saved.body.data.result).toBeNull();
    expect(
      (await f.save(s.id, { ...body, answers: [...body.answers].reverse() }, key)).body.data
        .revision,
    ).toBe(1);
    const reload = (await f.get(path(s.id))).body.data;
    expect(reload.deadlineAt).toBe(s.deadlineAt);
    expect(
      reload.answers.find(
        (a: { questionId: string }) => a.questionId === base.subjective.question.id,
      ).text,
    ).toBe('  Exact practical response\nprocess.exit(99);');
    expect((await f.save(s.id, { expectedRevision: 0, flaggedQuestionIds: [] })).status).toBe(409);
  });
  it('rejects wrong issued IDs/types/options, duplicate flags, score changes and reused operation UUIDs', async () => {
    const f = await fixture(),
      s = await issue(f),
      q = base.objective.question.id;
    for (const patch of [
      { answers: [{ questionId: 'unknown', text: '' }] },
      { answers: [{ questionId: q, text: 'wrong' }] },
      { answers: [{ questionId: q, selectedOptionIds: ['unknown'] }] },
      { answers: [{ questionId: base.subjective.question.id, selectedOptionIds: [] }] },
      { flaggedQuestionIds: ['unknown'] },
      { flaggedQuestionIds: [q, q] },
      { score: 100 },
    ])
      expect((await f.save(s.id, { expectedRevision: 0, ...patch })).status).toBe(400);
    const key = randomUUID(),
      body = { expectedRevision: 0, flaggedQuestionIds: [q] };
    expect((await f.save(s.id, body, key)).status).toBe(200);
    expect((await f.save(s.id, { ...body, flaggedQuestionIds: [] }, key)).status).toBe(409);
    expect((await f.submit(s.id, { expectedRevision: 1 }, key)).status).toBe(409);
  });
  it('commits final edits and immutable objective marks while practical review and memory remain unchanged', async () => {
    const f = await fixture(),
      s = await issue(f),
      before = await memory.detail(f.owner.identity.uid, f.body.memoryMapId, 'topic-1');
    const r = await f.submit(s.id, { expectedRevision: 0, answers: answers() });
    expect(r.status).toBe(200);
    expect(r.body.data.result).toMatchObject({
      objective: { percentage: 100, passed: true, correct: 5 },
      outcome: 'pending-practical-review',
      evaluationStatus: 'not-evaluated',
      pendingPracticalCount: 1,
      masteryAwarded: false,
    });
    expect(
      r.body.data.result.questions.every(
        (q: { correctOptionIds: string[] }) => q.correctOptionIds[0] === 'b',
      ),
    ).toBe(true);
    expect(
      (await memory.detail(f.owner.identity.uid, f.body.memoryMapId, 'topic-1')).state,
    ).toEqual(before.state);
    expect((await f.submission(s.id).get()).exists).toBe(true);
    expect((await f.quota.get()).data()!.activeId).toBeNull();
  });
  it('keeps submission immutable across exact retries, different UUIDs and old saves', async () => {
    const f = await fixture(),
      s = await issue(f),
      saveKey = randomUUID(),
      save = { expectedRevision: 0, answers: answers() };
    await f.save(s.id, save, saveKey);
    const key = randomUUID(),
      body = { expectedRevision: 1 },
      first = await f.submit(s.id, body, key);
    expect((await f.submit(s.id, body, key)).body.data.result).toEqual(first.body.data.result);
    expect((await f.submit(s.id, body)).status).toBe(200);
    expect((await f.save(s.id, save, saveKey)).body.data.status).toBe('submitted');
    expect((await f.save(s.id, { expectedRevision: 2, flaggedQuestionIds: [] })).status).toBe(409);
    expect((await f.submit(s.id, { expectedRevision: 2, answers: [] })).status).toBe(409);
    const events = (await f.record(s.id).collection('events').get()).docs;
    expect(events.filter((d) => d.data().action === 'submitted')).toHaveLength(1);
  });
  it('finalizes deadline exactly using only accepted responses and discards late final edits', async () => {
    const f = await fixture(),
      s = await issue(f);
    await f.save(s.id, { expectedRevision: 0, answers: answers().slice(0, 2) });
    f.advance(1800000);
    const closed = await f.submit(s.id, { expectedRevision: 1, answers: answers() });
    expect(closed.status).toBe(200);
    expect(closed.body.data.result.objective.percentage).toBe(40);
    expect(closed.body.data.submittedAt).toBe(s.deadlineAt);
    expect(closed.body.data.submissionReason).toBe('deadline');
    expect(closed.body.data.result.elapsedSeconds).toBe(1800);
  });
  it('commits expiry even though a late save returns409 and repeated reads cannot change the result', async () => {
    const f = await fixture(),
      s = await issue(f);
    f.advance(1800000);
    expect((await f.save(s.id, { expectedRevision: 0, answers: answers() })).status).toBe(409);
    const read = await f.get(path(s.id));
    expect(read.body.data.status).toBe('submitted');
    expect(read.body.data.result.objective.unanswered).toBe(5);
    f.advance(60000);
    expect((await f.get(path(s.id))).body.data.result).toEqual(read.body.data.result);
  });
  it('resolves manual/expiry races across independent repositories to one immutable result', async () => {
    const f = await fixture(),
      s = await issue(f);
    await f.save(s.id, { expectedRevision: 0, answers: answers() });
    const manual = f.build(
      checkpointSessionService(
        checkpointSessionRepository(db, () => new Date(checkpointSessionNow.getTime() + 1000)),
        definitions,
        banks,
        catalogue,
        memory,
      ),
    );
    f.advance(1800000);
    const responses = await Promise.all([
      f.submit(s.id, { expectedRevision: 1 }, randomUUID(), manual),
      f.get(path(s.id)),
    ]);
    expect(responses.every((r) => r.status === 200)).toBe(true);
    const stored = (await f.get(path(s.id))).body.data;
    expect(stored.status).toBe('submitted');
    expect(stored.result.objective.percentage).toBe(100);
    expect(
      (await f.record(s.id).collection('events').get()).docs.filter(
        (d) => d.data().action === 'submitted',
      ),
    ).toHaveLength(1);
  });
  it('uses optimistic revisions for concurrent saves and save/submit races', async () => {
    const f = await fixture(),
      s = await issue(f),
      replica = f.replica();
    const saved = await Promise.all([
      f.save(s.id, { expectedRevision: 0, answers: answers() }),
      f.save(s.id, { expectedRevision: 0, flaggedQuestionIds: [] }, randomUUID(), replica),
    ]);
    expect(saved.map((r) => r.status).sort()).toEqual([200, 409]);
    const race = await Promise.all([
      f.save(s.id, { expectedRevision: 1, answers: answers() }),
      f.submit(s.id, { expectedRevision: 1 }, randomUUID(), replica),
    ]);
    expect(race.filter((r) => r.status === 200).length).toBeGreaterThanOrEqual(1);
  });
  it('creates once under same-UUID races and permits only one winner for different UUIDs', async () => {
    const f = await fixture(),
      key = randomUUID(),
      same = await Promise.all([f.create(f.body, key), f.create(f.body, key, f.replica())]);
    expect(same.map((r) => r.status).sort()).toEqual([200, 201]);
    expect((await f.quota.get()).data()!.count).toBe(1);
    const other = await fixture(),
      different = await Promise.all([
        other.create(),
        other.create(other.body, randomUUID(), other.replica()),
      ]);
    expect(different.map((r) => r.status).sort()).toEqual([201, 409]);
  });
  it('handles a create winner committed between absent lookup and active-pointer read', async () => {
    const f = await fixture(),
      id = randomUUID();
    let first = true;
    const interleaved = {
      ...f.repo,
      existing: async (...args: Parameters<typeof f.repo.existing>) => {
        if (first) {
          first = false;
          return null;
        }
        return f.repo.existing(...args);
      },
      active: async (uid: string) => {
        await f.create(f.body, id);
        return f.repo.active(uid);
      },
    };
    const replica = f.build(
      checkpointSessionService(interleaved, definitions, banks, catalogue, memory),
    );
    expect((await f.create(f.body, id, replica)).status).toBe(200);
    expect((await f.quota.get()).data()!.count).toBe(1);
  });
  it('materializes previous expiry before issuing another and on direct repository create replay', async () => {
    const f = await fixture(),
      s = await issue(f);
    expect((await f.create()).status).toBe(409);
    f.advance(1800000);
    expect((await f.create()).status).toBe(201);
    expect((await f.get(path(s.id))).body.data.status).toBe('submitted');
    const other = await fixture(),
      id = randomUUID(),
      prepared = prepareCheckpointSession(
        base.material,
        other.body.memoryMapId,
        '2026-12-06T09:00:00Z',
        '8'.repeat(64),
      ),
      digest = attemptDigest(other.body);
    expect((await other.repo.create(other.owner.identity.uid, id, digest, prepared)).created).toBe(
      true,
    );
    other.advance(1800000);
    expect(
      (await other.repo.create(other.owner.identity.uid, id, digest, prepared)).session.status,
    ).toBe('submitted');
  });
  it('limits saved/update counts while preserving final submission and old UUID replay', async () => {
    const f = await fixture();
    await f.quota.set({ count: 100, activeId: null });
    expect((await f.create()).status).toBe(429);
    await f.quota.delete();
    const id = randomUUID(),
      s = await issue(f, f.body, id),
      record = (await f.record(s.id).get()).data()!,
      state = checkpointSessionStateSchema.parse({ ...record.state, revision: 1000 });
    await f.record(s.id).update({ state, stateHash: attemptDigest([f.owner.identity.uid, state]) });
    expect((await f.save(s.id, { expectedRevision: 1000, flaggedQuestionIds: [] })).status).toBe(
      429,
    );
    expect((await f.submit(s.id, { expectedRevision: 1000 })).body.data.revision).toBe(1001);
    await f.quota.update({ count: 100 });
    expect((await f.create(f.body, id)).status).toBe(200);
  });
  it('keeps history/cursors owner scoped, summary-only and expiry aware', async () => {
    const f = await fixture();
    const first = await issue(f);
    await f.submit(first.id, { expectedRevision: 0 });
    const second = await issue(f);
    f.advance(1800000);
    const page = (await f.get('/checkpoint-sessions?limit=1')).body.data;
    expect(page.nextCursor).not.toBeNull();
    expect(JSON.stringify(page)).not.toContain('questions');
    const next = (await f.get(`/checkpoint-sessions?limit=1&cursor=${page.nextCursor}`)).body.data;
    expect(next.items[0].id).not.toBe(page.items[0].id);
    expect(next.nextCursor).toBeNull();
    expect((await f.get(path(second.id))).body.data.status).toBe('submitted');
    const other = await fixture();
    expect((await other.get(`/checkpoint-sessions?cursor=${page.nextCursor}`)).status).toBe(400);
    for (const query of ['limit=0', 'limit=21', 'cursor=garbage', 'ownerUid=other'])
      expect((await f.get(`/checkpoint-sessions?${query}`)).status).toBe(400);
    expect((await other.get('/checkpoint-sessions')).body.data.items).toEqual([]);
  });
  it('denies cross-owner read/save/submit even to curriculum/assessment publishers', async () => {
    const f = await fixture(),
      s = await issue(f),
      other = await fixture(true, ['curriculum:publish', 'assessment:publish']);
    expect((await other.get(path(s.id))).status).toBe(404);
    expect((await other.save(s.id, { expectedRevision: 0, flaggedQuestionIds: [] })).status).toBe(
      404,
    );
    expect((await other.submit(s.id, { expectedRevision: 0 })).status).toBe(404);
    expect((await f.get(path('invalid'))).status).toBe(400);
  });
  it('preserves issued papers/retries/submission after definition, bank and memory records disappear', async () => {
    const f = await fixture(),
      key = randomUUID(),
      s = await issue(f, f.body, key),
      refs = [
        db.doc(`checkpointDefinitionVersions/${checkpointResourceId(base.definition)}`),
        db.doc(`assessmentBankVersions/${assessmentResourceId(base.snapshot.bank)}`),
        db.doc(`users/${f.owner.identity.uid}/memoryMaps/${f.body.memoryMapId}`),
      ],
      saved = await Promise.all(refs.map((r) => r.get()));
    await Promise.all(refs.map((r) => r.delete()));
    try {
      expect((await f.create(f.body, key)).status).toBe(200);
      expect(
        (await f.submit(s.id, { expectedRevision: 0, answers: answers() })).body.data.result
          .objective.percentage,
      ).toBe(100);
    } finally {
      await Promise.all(refs.map((r, i) => r.set(saved[i]!.data()!)));
    }
  });
  it('fails closed on corrupt quota pointers, public responses, private snapshots and immutable results', async () => {
    const f = await fixture();
    await f.quota.set({ count: -1, activeId: null });
    expect((await f.create()).status).toBe(503);
    await f.quota.set({ count: 1, activeId: randomUUID() });
    expect((await f.create()).status).toBe(503);
    await f.quota.delete();
    const s = await issue(f),
      record = (await f.record(s.id).get()).data()!,
      privateRow = (await f.material(s.id).get()).data()!;
    await f.record(s.id).update({ 'state.answers': answers() });
    expect((await f.get(path(s.id))).status).toBe(503);
    await f.record(s.id).set(record);
    await f.material(s.id).update({ seed: '0'.repeat(64) });
    expect((await f.get(path(s.id))).status).toBe(503);
    await f.material(s.id).set(privateRow);
    await f.submit(s.id, { expectedRevision: 0 });
    await f.submission(s.id).update({ 'result.objective.percentage': 99 });
    expect((await f.get(path(s.id))).status).toBe(503);
  });
  it('rejects orphan private records and excessive frozen papers without consuming quota', async () => {
    const f = await fixture(),
      id = randomUUID();
    await f.material(id).set({ orphan: true });
    expect((await f.create(f.body, id)).status).toBe(503);
    expect((await f.quota.get()).exists).toBe(false);
    const material = structuredClone(base.material),
      template = material.objective[0]!;
    material.objective = Array.from({ length: 50 }, (_, i) => ({
      ...template,
      question: {
        ...template.question,
        id: `oversize-question-${i}`,
        prompt: `Distinct valid question ${i} `.padEnd(6000, 'x'),
        options: [
          { id: 'a', text: 'a'.repeat(2000) },
          { id: 'b', text: 'b'.repeat(2000) },
        ],
      },
    }));
    material.definition.objectiveQuestions = material.objective.map(
      ({ question: { id, version } }) => ({ id, version }),
    );
    const prepared = prepareCheckpointSession(
      material,
      f.body.memoryMapId,
      '2026-12-06T09:00:00Z',
      '8'.repeat(64),
    );
    await expect(
      f.repo.create(f.owner.identity.uid, randomUUID(), attemptDigest(f.body), prepared),
    ).rejects.toMatchObject({ status: 413 });
    expect((await f.quota.get()).exists).toBe(false);
  });
  it('exposes five runtime operations and denies direct client session/material/submission/replay/quota access', async () => {
    const f = await fixture(),
      s = await issue(f),
      spec = (await request(f.app).get('/api/v1/openapi.json')).body;
    for (const route of [
      '/checkpoint-sessions',
      '/checkpoint-sessions/{id}',
      '/checkpoint-sessions/{id}/responses',
      '/checkpoint-sessions/{id}/submit',
    ])
      expect(spec.paths[route]).toBeDefined();
    const paths = [
      f.record(s.id).path,
      f.material(s.id).path,
      f.submission(s.id).path,
      `${f.record(s.id).path}/operations/any`,
      f.quota.path,
    ];
    for (const context of [
      rules.unauthenticatedContext(),
      rules.authenticatedContext(f.owner.identity.uid),
      rules.authenticatedContext(users[0]!.identity.uid, { capabilities: ['curriculum:publish'] }),
    ])
      for (const path of paths) {
        await assertFails(getDoc(doc(context.firestore(), path)));
        await assertFails(setDoc(doc(context.firestore(), path), { score: 100 }));
      }
  });
});
