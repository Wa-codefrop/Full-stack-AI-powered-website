import { emulatorAddress } from '../fixtures/emulators.js';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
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
import { readFileSync } from 'node:fs';
import { loadConfig } from '../../apps/api/src/config.js';
import { createApp } from '../../apps/api/src/app.js';
import { firebaseServices } from '../../apps/api/src/firebase.js';
import { nsctCurriculum } from '../../apps/api/src/learning/curricula.js';
import type { Curriculum } from '../../packages/contracts/src/learning.js';

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST)
  throw new Error('Use the Firebase emulators.');
const config = loadConfig({ ...process.env, APP_ENV: 'test' });
const services = firebaseServices(config);
const app = createApp({ config, ...services, logger: pino({ level: 'silent' }) });
const auth = getAuth(getApp(config.FIREBASE_PROJECT_ID)),
  db = getFirestore(getApp(config.FIREBASE_PROJECT_ID));
const users: { uid: string; token: string; email: string }[] = [];
let rules: RulesTestEnvironment;
async function token(email: string) {
  const result = await fetch(
    `http://${config.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'Synthetic-only!2026', returnSecureToken: true }),
    },
  );
  expect(result.ok).toBe(true);
  return ((await result.json()) as { idToken: string }).idToken;
}
beforeAll(async () => {
  rules = await initializeTestEnvironment({
    projectId: config.FIREBASE_PROJECT_ID,
    firestore: {
      ...emulatorAddress(config.FIRESTORE_EMULATOR_HOST),
      rules: readFileSync('infra/firebase/firestore.rules', 'utf8'),
    },
  });
  for (const label of ['learner', 'editor']) {
    const email = `${label}-learning-${Date.now()}@example.test`;
    const user = await auth.createUser({ email, password: 'Synthetic-only!2026' });
    users.push({ uid: user.uid, email, token: await token(email) });
  }
});
afterAll(async () => {
  await rules.cleanup();
  await Promise.all(users.map((u) => auth.deleteUser(u.uid)));
});
function generic(id: string, version = 'v1'): Curriculum {
  const c = structuredClone(nsctCurriculum.courses[0]!);
  c.source.provenance = 'administrator';
  c.source.sourceId = 'synthetic-editor-source';
  c.topics = c.topics.slice(0, 2).map((t) => ({ ...t, source: { ...c.source } }));
  c.section = 'custom';
  c.weight = { numerator: 100, denominator: 1 };
  return { ...structuredClone(nsctCurriculum), id, version, title: id, courses: [c] };
}
describe('learning API and real transactional repositories', () => {
  it('requires authentication for preferences and source curriculum', async () => {
    expect((await request(app).get('/api/v1/me/preferences')).status).toBe(401);
    expect((await request(app).get('/api/v1/curricula')).status).toBe(401);
  });
  it('allows optional onboarding, persists across requests and rejects owner/score assignment', async () => {
    const a = users[0]!,
      b = users[1]!;
    expect(
      (await request(app).get('/api/v1/me/preferences').auth(a.token, { type: 'bearer' })).body
        .data,
    ).toEqual({ revision: 0, preferences: {}, updatedAt: null });
    const saved = await request(app)
      .put('/api/v1/me/preferences')
      .auth(a.token, { type: 'bearer' })
      .send({
        expectedRevision: 0,
        preferences: {
          programme: 'CS',
          targetDate: '2028-02-29',
          dailyMinutes: 90,
          studyDays: [1, 2, 3],
          restDays: [0],
          objectives: 'Prepare for my computing exam',
          timeZone: 'Asia/Karachi',
        },
      });
    expect(saved.status).toBe(200);
    expect(saved.body.data.revision).toBe(1);
    expect(
      (await request(app).get('/api/v1/me/preferences').auth(a.token, { type: 'bearer' })).body
        .data,
    ).toEqual(saved.body.data);
    expect(
      (
        await request(app)
          .get(`/api/v1/me/preferences?uid=${a.uid}`)
          .auth(b.token, { type: 'bearer' })
      ).body.data.preferences,
    ).toEqual({});
    expect(
      (
        await request(app)
          .put('/api/v1/me/preferences')
          .auth(a.token, { type: 'bearer' })
          .send({ expectedRevision: 1, preferences: { uid: b.uid, score: 100 } })
      ).status,
    ).toBe(400);
  });
  it('allows exactly one concurrent update, returns 409 to the loser, and supports deleting optional answers', async () => {
    const a = users[0]!;
    const attempts = await Promise.all(
      ['First edit', 'Second edit'].map((objectives) =>
        request(app)
          .put('/api/v1/me/preferences')
          .auth(a.token, { type: 'bearer' })
          .send({ expectedRevision: 1, preferences: { objectives } }),
      ),
    );
    expect(attempts.map((r) => r.status).sort()).toEqual([200, 409]);
    const saved = await request(app)
      .get('/api/v1/me/preferences')
      .auth(a.token, { type: 'bearer' });
    expect(saved.body.data.revision).toBe(2);
    expect(saved.body.data).toEqual(attempts.find((r) => r.status === 200)!.body.data);
    const removed = await request(app)
      .put('/api/v1/me/preferences')
      .auth(a.token, { type: 'bearer' })
      .send({ expectedRevision: 2, preferences: {} });
    expect(removed.status).toBe(200);
    expect(removed.body.data.preferences).toEqual({});
  });
  it('denies direct preferences and curriculum writes and private reads to every browser identity', async () => {
    for (const ctx of [
      rules.unauthenticatedContext(),
      rules.authenticatedContext(users[0]!.uid),
      rules.authenticatedContext(users[1]!.uid),
    ]) {
      const ref = doc(ctx.firestore(), 'users', users[0]!.uid, 'private', 'learningPreferences');
      await assertFails(getDoc(ref));
      await assertFails(setDoc(ref, { preferences: { score: 100 } }));
      await assertFails(
        setDoc(doc(ctx.firestore(), 'curriculumVersions', 'forged'), { curriculum: 'fake' }),
      );
    }
  });
  it('serves exact immutable source versions and rejects unknown paths and traversal', async () => {
    const a = users[0]!;
    const list = await request(app).get('/api/v1/curricula').auth(a.token, { type: 'bearer' });
    expect(list.status).toBe(200);
    expect(list.body.data[0].version).toBe('curriculum-v1');
    const data = await request(app)
      .get('/api/v1/curricula/nsct-2027/versions/curriculum-v1')
      .auth(a.token, { type: 'bearer' });
    expect(data.status).toBe(200);
    expect(data.body.data).toEqual(nsctCurriculum);
    expect(
      (
        await request(app)
          .get('/api/v1/curricula/missing/versions/v1')
          .auth(a.token, { type: 'bearer' })
      ).status,
    ).toBe(404);
    expect(
      (
        await request(app)
          .get('/api/v1/curricula/bad.id/versions/v1')
          .auth(a.token, { type: 'bearer' })
      ).status,
    ).toBe(400);
    const fallback = createApp({
      config,
      ...services,
      catalogue: undefined,
      logger: pino({ level: 'silent' }),
    });
    expect(
      (await request(fallback).get('/api/v1/curricula').auth(a.token, { type: 'bearer' })).body
        .data,
    ).toHaveLength(2);
    expect(
      (
        await request(fallback)
          .get('/api/v1/curricula/nsct-2027/versions/curriculum-v1')
          .auth(a.token, { type: 'bearer' })
      ).status,
    ).toBe(200);
  });
  it('requires a fresh verified capability; publishes new generic versions atomically with audit, never mutates a published version', async () => {
    const editor = users[1]!,
      id = `generic-${Date.now()}`,
      input = generic(id);
    const publish = (value: Curriculum, bearer = editor.token) =>
      request(app)
        .post('/api/v1/admin/curriculum-versions')
        .auth(bearer, { type: 'bearer' })
        .send(value);
    expect((await publish(input)).status).toBe(403);
    await auth.setCustomUserClaims(editor.uid, { capabilities: ['curriculum:publish'] });
    expect((await publish(input, await token(editor.email))).status).toBe(403);
    await auth.updateUser(editor.uid, { emailVerified: true });
    editor.token = await token(editor.email);
    expect((await publish(generic('nsct-2027'))).status).toBe(409);
    expect((await publish({ ...input, sourceAuthenticityVerified: true })).status).toBe(400);
    const forged = structuredClone(input);
    forged.courses[0]!.topics[0]!.source.provenance = 'framework-hec';
    expect((await publish(forged)).status).toBe(400);
    const forgedCourse = structuredClone(input);
    forgedCourse.courses[0]!.source.provenance = 'framework-hec';
    expect((await publish(forgedCourse)).status).toBe(400);
    const attempts = await Promise.all([publish(input), publish(input)]);
    expect(attempts.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(
      (
        await request(app)
          .get(`/api/v1/curricula/${id}/versions/v1`)
          .auth(users[0]!.token, { type: 'bearer' })
      ).body.data,
    ).toEqual(input);
    expect((await publish({ ...input, title: 'Changed', version: 'v2' })).status).toBe(201);
    const unknown = generic(`${id}-custom`);
    unknown.sourceSha256 = null;
    unknown.courses[0]!.source.page = null;
    unknown.courses[0]!.topics.forEach((t) => {
      t.source.page = null;
    });
    expect((await publish(unknown)).status).toBe(201);
    const list = await request(app)
      .get('/api/v1/curricula')
      .auth(users[0]!.token, { type: 'bearer' });
    expect(
      list.body.data.some(
        (v: { id: string; version: string }) => v.id === id && v.version === 'v2',
      ),
    ).toBe(true);
    const audit = await db.collection('auditEvents').where('actorId', '==', editor.uid).get();
    expect(audit.docs.filter((d) => d.data().action === 'curriculum.publish')).toHaveLength(3);
    const collisionA = generic(`${id}--extra`, 'v3'),
      collisionB = generic(id, 'extra--v3');
    expect((await publish(collisionA)).status).toBe(201);
    expect((await publish(collisionB)).status).toBe(201);
    expect((await services.catalogue.get(collisionA.id, collisionA.version)).title).toBe(
      collisionA.title,
    );
    expect((await services.catalogue.get(collisionB.id, collisionB.version)).title).toBe(
      collisionB.title,
    );
  });
});
