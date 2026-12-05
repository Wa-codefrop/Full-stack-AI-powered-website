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
import { firebaseServices } from '../../apps/api/src/firebase.js';
import { loadConfig } from '../../apps/api/src/config.js';
import { createApp } from '../../apps/api/src/app.js';
import {
  assessmentBankRepository,
  assessmentResourceId,
} from '../../apps/api/src/assessments/bank-repository.js';
import { assessmentBankService } from '../../apps/api/src/assessments/bank-service.js';
import { ApiError } from '../../apps/api/src/domain.js';
import { normalizedAssessmentText } from '../../packages/contracts/src/index.js';
import {
  assessmentCurriculum,
  objectivePublication,
  rubricPublication,
  subjectivePublication,
  bankPublication,
} from '../fixtures/assessment-publications.js';
import { emulatorAddress } from '../fixtures/emulators.js';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Use isolated emulator tests.');
const config = loadConfig({ ...process.env, APP_ENV: 'test' }),
  services = firebaseServices(config);
const db = getFirestore(getApp(config.FIREBASE_PROJECT_ID)),
  auth = getAuth(getApp(config.FIREBASE_PROJECT_ID));
const catalogue = {
  ...services.catalogue,
  get: async (id: string, version: string) => {
    if (id !== 'synthetic-memory' || !['v1', 'v2'].includes(version))
      throw new ApiError(404, 'NOT_FOUND', 'Curriculum not found.');
    return { ...assessmentCurriculum(), version };
  },
};
const repository = assessmentBankRepository(db),
  bankService = assessmentBankService(repository, catalogue);
const app = createApp({
  config,
  ...services,
  assessmentBanks: bankService,
  logger: pino({ level: 'silent' }),
});
const users: { uid: string; token: string }[] = [];
const clean = new Set<string>();
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
let rules: RulesTestEnvironment;
const collections = {
  question: 'questionVersions',
  rubric: 'assessmentRubricVersions',
  bank: 'assessmentBankVersions',
} as const;
type Kind = keyof typeof collections;
const ref = (kind: Kind, id: string, version = 'v1') => {
  const path = `${collections[kind]}/${assessmentResourceId({ id, version })}`;
  clean.add(path);
  return db.doc(path);
};
beforeAll(async () => {
  rules = await initializeTestEnvironment({
    projectId: config.FIREBASE_PROJECT_ID,
    firestore: {
      ...emulatorAddress(config.FIRESTORE_EMULATOR_HOST),
      rules: readFileSync('infra/firebase/firestore.rules', 'utf8'),
    },
  });
  for (const role of ['student', 'other', 'editor', 'unverified-editor', 'curriculum-editor']) {
    const email = `assessment-${role}-${randomUUID()}@example.test`;
    const user = await auth.createUser({
      email,
      password: 'Synthetic-only!2026',
      emailVerified: role !== 'unverified-editor',
    });
    if (role.includes('editor'))
      await auth.setCustomUserClaims(user.uid, {
        capabilities: [role === 'curriculum-editor' ? 'curriculum:publish' : 'assessment:publish'],
      });
    const response = await fetch(
      `http://${config.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'Synthetic-only!2026', returnSecureToken: true }),
      },
    );
    users.push({ uid: user.uid, token: ((await response.json()) as { idToken: string }).idToken });
  }
});
afterAll(async () => {
  for (const user of users) {
    for (const entry of (await db.collection('auditEvents').where('actorId', '==', user.uid).get())
      .docs)
      clean.add(entry.ref.path);
    await db.recursiveDelete(db.collection('users').doc(user.uid));
    await auth.deleteUser(user.uid);
  }
  await Promise.all([...clean].map((path) => db.doc(path).delete()));
  await rules.cleanup();
});
function post(kind: Kind, body: object, actor = 2, key: string = randomUUID(), target = app) {
  const value = body as ReturnType<typeof objectivePublication> &
    ReturnType<typeof rubricPublication> &
    ReturnType<typeof bankPublication>;
  const reference = kind === 'question' ? value.question : kind === 'rubric' ? value.rubric : value;
  if (reference?.id && reference.version) {
    ref(kind, reference.id, reference.version);
    if (kind === 'question') {
      clean.add(`answerKeys/${assessmentResourceId(reference)}`);
      if (value.question.prompt && value.curriculum)
        clean.add(
          `assessmentPromptClaims/${hash([value.curriculum.id, value.curriculum.version, normalizedAssessmentText(value.question.prompt)])}`,
        );
    }
  }
  clean.add(`assessmentPublicationRequests/${hash([users[actor]!.uid, key])}`);
  return request(target)
    .post(`/api/v1/admin/assessment/${kind}-versions`)
    .auth(users[actor]!.token, { type: 'bearer' })
    .set('Idempotency-Key', key)
    .send(body);
}
const get = (path: string, actor = 0, target = app) =>
  request(target).get(`/api/v1${path}`).auth(users[actor]!.token, { type: 'bearer' });
const adminPath = (kind: 'question' | 'rubric', id: string, version = 'v1') =>
  `/admin/assessment/${kind}-versions/${id}/${version}`;
const bankPath = (id: string, version = 'v1') => `/assessment-banks/${id}/versions/${version}`;
async function auditCount(id: string) {
  return (await db.collection('auditEvents').where('resourceId', '==', id).get()).size;
}
async function publishQuestion() {
  const q = objectivePublication();
  expect((await post('question', q)).status).toBe(201);
  return q;
}
async function publishRubric() {
  const r = rubricPublication();
  expect((await post('rubric', r)).status).toBe(201);
  return r;
}
async function publishBank() {
  const q = await publishQuestion(),
    b = bankPublication([q.question]);
  expect((await post('bank', b)).status).toBe(201);
  return b;
}

describe('versioned assessment publication and storage security', () => {
  it('requires authentication and the specific verified publisher capability', async () => {
    expect((await request(app).get('/api/v1/assessment-banks')).status).toBe(401);
    expect(
      (await request(app).post('/api/v1/admin/assessment/question-versions').send({})).status,
    ).toBe(401);
    for (const actor of [0, 1, 3, 4]) {
      expect((await post('question', objectivePublication(), actor)).status).toBe(403);
      expect((await post('rubric', rubricPublication(), actor)).status).toBe(403);
      expect(
        (await post('bank', bankPublication([{ id: 'missing', version: 'v1' }]), actor)).status,
      ).toBe(403);
      expect((await get(adminPath('question', 'missing'), actor)).status).toBe(403);
    }
  });
  it('persists keys separately, emits content-free audit and returns metadata only', async () => {
    const q = objectivePublication(),
      response = await post('question', q);
    expect(response.status).toBe(201);
    expect(Object.keys(response.body.data).sort()).toEqual([
      'curriculum',
      'id',
      'publishedAt',
      'version',
    ]);
    expect(response.headers['cache-control']).toBe('no-store');
    const id = assessmentResourceId(q.question),
      publicDoc = (await ref('question', q.question.id).get()).data()!;
    expect(JSON.stringify(publicDoc)).not.toContain('"key"');
    expect(JSON.stringify(publicDoc)).not.toContain('Synthetic private answer explanation');
    expect((await db.doc(`answerKeys/${id}`).get()).data()!.key).toEqual(['b']);
    const audit = (
      await db.collection('auditEvents').where('resourceId', '==', q.question.id).get()
    ).docs[0]!.data();
    expect(audit.actorId).toBe(users[2]!.uid);
    expect(audit.action).toBe('assessment.question.publish');
    expect(Object.keys(audit).sort()).toEqual([
      'action',
      'actorId',
      'createdAt',
      'outcome',
      'requestId',
      'resourceId',
      'version',
    ]);
    expect((await get(adminPath('question', q.question.id), 2)).body.data).toEqual(
      response.body.data,
    );
  });
  it('makes exact retries idempotent with the same or a new UUID without duplicate audit', async () => {
    const q = objectivePublication(),
      key = randomUUID();
    expect((await post('question', q, 2, key)).status).toBe(201);
    expect((await post('question', q, 2, key)).status).toBe(200);
    expect(
      (
        await post(
          'question',
          { ...q, explanation: 'Changed content with the same request UUID.' },
          2,
          key,
        )
      ).body.error.code,
    ).toBe('IDEMPOTENCY_CONFLICT');
    expect((await post('question', q)).status).toBe(200);
    expect(await auditCount(q.question.id)).toBe(1);
  });
  it('rejects changed version payloads and reused UUIDs, while preserving old versions', async () => {
    const q = await publishQuestion();
    const changed = { ...q, explanation: 'Corrected private explanation requires a new version.' };
    expect((await post('question', changed)).body.error.code).toBe('VERSION_EXISTS');
    const key: string = randomUUID(),
      r = rubricPublication();
    expect((await post('rubric', r, 2, key)).status).toBe(201);
    expect((await post('question', q, 2, key)).body.error.code).toBe('IDEMPOTENCY_CONFLICT');
    const v2 = { ...q, question: { ...q.question, version: 'v2' } };
    expect((await post('question', v2)).status).toBe(201);
    expect((await get(adminPath('question', q.question.id, 'v1'), 2)).status).toBe(200);
    expect(await auditCount(q.question.id)).toBe(2);
    expect(
      (await post('rubric', { ...r, rubric: { ...r.rubric, version: 'v2' } }, 2, key)).body.error
        .code,
    ).toBe('IDEMPOTENCY_CONFLICT');
  });
  it('canonicalizes multiple keys and bank reference ordering for safe retries', async () => {
    const q = objectivePublication();
    const multi = { ...q, question: { ...q.question, kind: 'multiple' }, key: ['b', 'a'] };
    expect((await post('question', multi)).status).toBe(201);
    expect((await post('question', { ...multi, key: ['a', 'b'] })).status).toBe(200);
    const other = await publishQuestion(),
      bank = bankPublication([q.question, other.question]);
    expect((await post('bank', bank)).status).toBe(201);
    expect((await post('bank', { ...bank, questions: [...bank.questions].reverse() })).status).toBe(
      200,
    );
    expect(await auditCount(bank.id)).toBe(1);
  });
  it('rejects invalid keys, review/identity/score forgery and missing publication UUIDs', async () => {
    const q = objectivePublication();
    for (const patch of [
      { key: ['unknown'] },
      { reviewed: false },
      { reviewerUid: users[2]!.uid },
      { score: 100 },
      { ownerId: users[0]!.uid },
    ])
      expect((await post('question', { ...q, ...patch })).status).toBe(400);
    expect((await post('question', q, 2, 'not-a-uuid')).status).toBe(400);
    expect(
      (
        await request(app)
          .post('/api/v1/admin/assessment/question-versions')
          .auth(users[2]!.token, { type: 'bearer' })
          .send(q)
      ).status,
    ).toBe(400);
    expect((await ref('question', q.question.id).get()).exists).toBe(false);
    expect(await auditCount(q.question.id)).toBe(0);
  });
  it('checks exact curriculum/course/topic membership and refuses official-content impersonation', async () => {
    const q = objectivePublication();
    for (const patch of [
      { courseId: 'other-course' },
      { topicId: 'unrelated-topic' },
      { provenance: 'official-previous-paper' },
    ])
      expect((await post('question', { ...q, question: { ...q.question, ...patch } })).status).toBe(
        400,
      );
    expect(
      (await post('question', { ...q, curriculum: { id: 'missing', version: 'v1' } })).status,
    ).toBe(404);
    const r = rubricPublication();
    expect((await post('rubric', { ...r, topicId: 'unknown-topic' })).status).toBe(400);
  });
  it('detects normalized duplicate stems across question IDs atomically', async () => {
    const q = await publishQuestion(),
      duplicate = objectivePublication();
    const response = await post('question', {
      ...duplicate,
      question: { ...duplicate.question, prompt: `  ${q.question.prompt.toUpperCase()}  ` },
    });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('DUPLICATE_QUESTION');
    expect((await ref('question', duplicate.question.id).get()).exists).toBe(false);
    expect(await auditCount(duplicate.question.id)).toBe(0);
  });
  it.each(['short-answer', 'practical', 'programming', 'interview'] as const)(
    'publishes %s questions bound to matching reviewed rubrics without execution',
    async (kind) => {
      const r = rubricPublication(),
        rubric = { ...r, rubric: { ...r.rubric, kind } };
      expect((await post('rubric', rubric)).status).toBe(201);
      const q = subjectivePublication(r.rubric),
        question = { ...q, question: { ...q.question, kind } };
      expect((await post('question', question)).status).toBe(201);
      expect((await get(adminPath('question', q.question.id), 2)).status).toBe(200);
      expect((await db.doc(`answerKeys/${assessmentResourceId(q.question)}`).get()).exists).toBe(
        false,
      );
    },
  );
  it('refuses missing and mismatched rubric references without partial question or audit writes', async () => {
    const r = await publishRubric(),
      q = subjectivePublication(r.rubric);
    for (const patch of [{ topicId: 'topic-2' }, { kind: 'interview' }])
      expect(
        (await post('question', { ...q, question: { ...q.question, ...patch } })).body.error.code,
      ).toBe('ASSESSMENT_RUBRIC_MISMATCH');
    expect(
      (
        await post('question', {
          ...q,
          question: { ...q.question, rubric: { id: 'missing', version: 'v1' } },
        })
      ).status,
    ).toBe(404);
    expect((await ref('question', q.question.id).get()).exists).toBe(false);
    expect(await auditCount(q.question.id)).toBe(0);
  });
  it('publishes a mixed immutable bank and exposes only global published metadata to both students', async () => {
    const q = await publishQuestion(),
      r = await publishRubric(),
      s = subjectivePublication(r.rubric);
    expect((await post('question', s)).status).toBe(201);
    const b = bankPublication([q.question, s.question]),
      response = await post('bank', b);
    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      questionCount: 2,
      objectiveCount: 1,
      subjectiveCount: 1,
    });
    for (const actor of [0, 1]) {
      const read = await get(bankPath(b.id), actor);
      expect(read.body.data).toEqual(response.body.data);
      for (const forbidden of [
        '"questions"',
        '"key"',
        '"prompt"',
        '"explanation"',
        '"reviewerUid"',
        '"digest"',
      ])
        expect(JSON.stringify(read.body)).not.toContain(forbidden);
      expect((await get(adminPath('rubric', r.rubric.id), actor)).status).toBe(403);
      expect((await get(`/question-versions/${q.question.id}/v1`, actor)).status).toBe(404);
    }
    expect((await post('bank', b)).status).toBe(200);
    expect((await post('bank', { ...b, title: 'Changed bank title' })).body.error.code).toBe(
      'VERSION_EXISTS',
    );
    expect(await auditCount(b.id)).toBe(1);
    expect((await get(adminPath('rubric', r.rubric.id), 2)).status).toBe(200);
    expect((await post('rubric', r)).status).toBe(200);
    expect(
      (await post('rubric', { ...r, rubric: { ...r.rubric, kind: 'interview' } })).body.error.code,
    ).toBe('VERSION_EXISTS');
  });
  it('rejects missing, duplicate or cross-curriculum bank references and leaves no bank/audit behind', async () => {
    const q = await publishQuestion(),
      b = bankPublication([q.question]);
    expect(
      (await post('bank', { ...b, questions: [{ id: 'missing', version: 'v1' }] })).status,
    ).toBe(404);
    expect(
      (
        await post('bank', {
          ...b,
          questions: [q.question, q.question].map(({ id, version }) => ({ id, version })),
        })
      ).status,
    ).toBe(400);
    expect(
      (await post('bank', { ...b, curriculum: { ...b.curriculum, version: 'v2' } })).body.error
        .code,
    ).toBe('ASSESSMENT_SOURCE_MISMATCH');
    expect((await ref('bank', b.id).get()).exists).toBe(false);
    expect(await auditCount(b.id)).toBe(0);
  });
  it('paginates published metadata without duplication and rejects query injection', async () => {
    await publishBank();
    await publishBank();
    const first = await get('/assessment-banks?limit=1');
    expect(first.status).toBe(200);
    expect(first.body.data.items).toHaveLength(1);
    expect(first.body.data.nextCursor).toMatch(/^[a-f0-9]{64}$/);
    const second = await get(`/assessment-banks?limit=1&cursor=${first.body.data.nextCursor}`);
    expect(second.body.data.items[0].id).not.toBe(first.body.data.items[0].id);
    expect((await get('/assessment-banks?limit=50')).body.data.nextCursor).toBeNull();
    for (const query of [
      'limit=0',
      'limit=51',
      'limit=1.5',
      'cursor=../../other',
      'ownerId=other',
      'where=key',
    ])
      expect((await get(`/assessment-banks?${query}`)).status).toBe(400);
    expect((await get(bankPath('missing'))).status).toBe(404);
    expect((await get(adminPath('rubric', 'missing'), 2)).status).toBe(404);
    expect((await get(adminPath('question', 'INVALID-ID'), 2)).status).toBe(400);
  });
  it('resolves simultaneous version publication across two repository/service instances with one immutable audit', async () => {
    const replica = createApp({
      config,
      ...services,
      assessmentBanks: assessmentBankService(assessmentBankRepository(db), catalogue),
      logger: pino({ level: 'silent' }),
    });
    const q = objectivePublication(),
      key = randomUUID();
    const responses = await Promise.all([
      post('question', q, 2, key),
      post('question', q, 2, key, replica),
    ]);
    expect(responses.map((r) => r.status).sort()).toEqual([200, 201]);
    expect(await auditCount(q.question.id)).toBe(1);
  });
  it('serializes competing normalized stems across independent replicas', async () => {
    const first = objectivePublication(),
      second = objectivePublication();
    second.question.prompt = first.question.prompt;
    const replica = createApp({
      config,
      ...services,
      assessmentBanks: assessmentBankService(assessmentBankRepository(db), catalogue),
      logger: pino({ level: 'silent' }),
    });
    const response = await Promise.all([
      post('question', first),
      post('question', second, 2, randomUUID(), replica),
    ]);
    expect(response.map((r) => r.status).sort()).toEqual([201, 409]);
    expect((await auditCount(first.question.id)) + (await auditCount(second.question.id))).toBe(1);
  });
  it('rejects corrupt private keys and a missing key record instead of returning invalid content', async () => {
    const q = await publishQuestion(),
      path = db.doc(`answerKeys/${assessmentResourceId(q.question)}`);
    await path.update({ key: ['a'] });
    expect((await get(adminPath('question', q.question.id), 2)).status).toBe(503);
    await path.delete();
    expect((await get(adminPath('question', q.question.id), 2)).status).toBe(503);
    expect((await post('bank', bankPublication([q.question]))).status).toBe(503);
  });
  it('rejects corrupt question/rubric versions and bank metadata integrity', async () => {
    const q = await publishQuestion();
    await ref('question', q.question.id).update({ 'value.question.id': 'corrupt-id' });
    expect((await get(adminPath('question', q.question.id), 2)).status).toBe(503);
    const r = await publishRubric();
    await ref('rubric', r.rubric.id).update({ 'value.rubric.version': 'v2' });
    expect((await get(adminPath('rubric', r.rubric.id), 2)).status).toBe(503);
    const b = await publishBank();
    await ref('bank', b.id).update({ 'metadata.objectiveCount': 0, 'metadata.subjectiveCount': 1 });
    expect((await get(bankPath(b.id))).status).toBe(503);
    // Restore only this synthetic record before testing the shared listing.
    await ref('bank', b.id).delete();
  });
  it('rejects orphaned private keys, missing publication roots and corrupt replay bindings', async () => {
    const q = objectivePublication(),
      key = randomUUID();
    expect((await post('question', q, 2, key)).status).toBe(201);
    await ref('question', q.question.id).delete();
    expect((await post('question', q, 2, key)).status).toBe(503);
    expect((await post('question', q)).status).toBe(503);
    const r = rubricPublication(),
      anotherKey = randomUUID();
    expect((await post('rubric', r, 2, anotherKey)).status).toBe(201);
    const binding = db.doc(`assessmentPublicationRequests/${hash([users[2]!.uid, anotherKey])}`);
    await binding.update({ actorId: 'corrupt-owner' });
    expect((await post('rubric', r, 2, anotherKey)).status).toBe(409);
    await binding.update({ actorId: users[2]!.uid, digest: 'invalid' });
    expect((await post('rubric', r, 2, anotherKey)).status).toBe(503);
  });
  it('revalidates subjective rubric dependencies and refuses unexpected private-key attachments', async () => {
    const r = await publishRubric(),
      q = subjectivePublication(r.rubric);
    expect((await post('question', q)).status).toBe(201);
    const key = db.doc(`answerKeys/${assessmentResourceId(q.question)}`);
    await key.set({ key: ['a'] });
    expect((await get(adminPath('question', q.question.id), 2)).status).toBe(503);
    await key.delete();
    await ref('rubric', r.rubric.id).delete();
    expect((await get(adminPath('question', q.question.id), 2)).status).toBe(503);
    expect((await post('bank', bankPublication([q.question]))).status).toBe(503);
  });
  it('fails closed when the catalogue returns another source version', async () => {
    const bad = createApp({
      config,
      ...services,
      assessmentBanks: assessmentBankService(repository, {
        ...catalogue,
        get: async () => ({ ...assessmentCurriculum(), version: 'wrong-version' }),
      }),
      logger: pino({ level: 'silent' }),
    });
    const response = await post('question', objectivePublication(), 2, randomUUID(), bad);
    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('ASSESSMENT_DATA_INVALID');
  });
  it('denies direct Firestore reads and writes to public versions, keys, rubrics, banks and replay/claim metadata', async () => {
    const q = await publishQuestion();
    const paths = [
      `questionVersions/${assessmentResourceId(q.question)}`,
      `answerKeys/${assessmentResourceId(q.question)}`,
      'assessmentRubricVersions/any',
      'assessmentBankVersions/any',
      'assessmentPromptClaims/any',
      'assessmentPublicationRequests/any',
    ];
    for (const context of [
      rules.unauthenticatedContext(),
      rules.authenticatedContext(users[0]!.uid),
      rules.authenticatedContext(users[2]!.uid, { capabilities: ['assessment:publish'] }),
    ]) {
      const client = context.firestore();
      for (const path of paths) {
        await assertFails(getDoc(doc(client, path)));
        await assertFails(setDoc(doc(client, path), { score: 100, key: ['a'] }));
      }
    }
  });
});
