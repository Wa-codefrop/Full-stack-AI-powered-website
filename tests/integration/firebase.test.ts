import { emulatorAddress } from '../fixtures/emulators.js';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import pino from 'pino';
import {
  initializeTestEnvironment,
  assertFails,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes } from 'firebase/storage';
import { createApp } from '../../apps/api/src/app.js';
import { loadConfig } from '../../apps/api/src/config.js';
import { firebaseServices } from '../../apps/api/src/firebase.js';
import { getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { randomBytes } from 'node:crypto';
import { integrationRepository } from '../../apps/api/src/ai/repository.js';
import { credentialVault } from '../../apps/api/src/ai/vault.js';
import { aiIntegrationService } from '../../apps/api/src/ai/service.js';
import { providerRegistry } from '../../apps/api/src/ai/providers.js';

const projectId = 'demo-competencyprep';
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST)
  throw new Error('Run integration tests through npm run test:emulators.');
const config = loadConfig({ ...process.env, APP_ENV: 'test', FIREBASE_PROJECT_ID: projectId });
const services = firebaseServices(config);
const adminAuth = getAuth(getApp(projectId));
const app = createApp({ config, ...services, logger: pino({ level: 'silent' }) });
const suffix = Date.now();
let rules: RulesTestEnvironment;
const users: { uid: string; email: string; token: string }[] = [];
async function signIn(email: string) {
  const response = await fetch(
    `http://${config.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'Synthetic-only!2026', returnSecureToken: true }),
    },
  );
  expect(response.ok).toBe(true);
  return (await response.json()) as { idToken: string; localId: string };
}
beforeAll(async () => {
  rules = await initializeTestEnvironment({
    projectId,
    firestore: {
      ...emulatorAddress(config.FIRESTORE_EMULATOR_HOST),
      rules: readFileSync('infra/firebase/firestore.rules', 'utf8'),
    },
    storage: {
      ...emulatorAddress(config.FIREBASE_STORAGE_EMULATOR_HOST),
      rules: readFileSync('infra/firebase/storage.rules', 'utf8'),
    },
  });
  for (const name of ['a', 'b', 'nameless']) {
    const email = `student-${name}-${suffix}@example.test`;
    const record = await adminAuth.createUser({
      email,
      password: 'Synthetic-only!2026',
      ...(name === 'nameless' ? {} : { displayName: `Student ${name}` }),
    });
    users.push({ uid: record.uid, email, token: (await signIn(email)).idToken });
  }
});
afterAll(async () => {
  await rules.cleanup();
  await Promise.all(users.map((user) => adminAuth.deleteUser(user.uid)));
});
describe('real Firebase emulator integration', () => {
  it('reuses the configured Admin app and safely initializes missing display names', async () => {
    firebaseServices(config);
    const user = users[2]!;
    const result = await request(app).get('/api/v1/me').auth(user.token, { type: 'bearer' });
    expect(result.status).toBe(200);
    expect(result.body.data.displayName).toBe('Learner');
  });
  it('persists distinct owner-scoped profiles and blocks cross-user mass assignment', async () => {
    const a = users[0]!,
      b = users[1]!;
    const first = await request(app).get('/api/v1/me').auth(a.token, { type: 'bearer' });
    expect(first.status).toBe(200);
    expect(first.body.data.uid).toBe(a.uid);
    expect(
      (
        await request(app)
          .patch('/api/v1/me')
          .auth(a.token, { type: 'bearer' })
          .send({ displayName: 'Updated Student' })
      ).status,
    ).toBe(200);
    const own = await request(app).get(`/api/v1/me?uid=${a.uid}`).auth(b.token, { type: 'bearer' });
    expect(own.body.data.uid).toBe(b.uid);
    expect(own.body.data.displayName).toBe('Student b');
    expect(
      (
        await request(app)
          .patch('/api/v1/me')
          .auth(a.token, { type: 'bearer' })
          .send({ displayName: 'Intruder', uid: b.uid })
      ).status,
    ).toBe(400);
    expect(
      (await request(app).get('/api/v1/me').auth(a.token, { type: 'bearer' })).body.data
        .displayName,
    ).toBe('Updated Student');
  });
  it('denies direct reads/writes for anonymous, own and other-user Firestore records', async () => {
    for (const context of [
      rules.unauthenticatedContext(),
      rules.authenticatedContext(users[0]!.uid),
      rules.authenticatedContext(users[1]!.uid),
    ]) {
      const target = doc(context.firestore(), 'users', users[0]!.uid);
      await assertFails(getDoc(target));
      await assertFails(setDoc(target, { score: 100, role: 'admin' }));
    }
  });
  it('denies student Storage writes before library rollout', async () => {
    const storage = rules.authenticatedContext(users[0]!.uid).storage();
    await assertFails(
      uploadBytes(ref(storage, `users/${users[0]!.uid}/test.txt`), new Uint8Array([1, 2, 3])),
    );
  });
  it('accepts only signed capabilities and verified email for privileged operations', async () => {
    const a = users[0]!;
    expect(
      (await request(app).get('/api/v1/admin/health').auth(a.token, { type: 'bearer' })).status,
    ).toBe(403);
    await adminAuth.updateUser(a.uid, { emailVerified: true });
    await adminAuth.setCustomUserClaims(a.uid, { capabilities: ['operations:read', 42] });
    const token = (await signIn(a.email)).idToken;
    expect(
      (await request(app).get('/api/v1/admin/health').auth(token, { type: 'bearer' })).status,
    ).toBe(200);
  });
  it('stores only encrypted AI keys, denies browser access, and scopes API access to the owner', async () => {
    const db = getFirestore(getApp(projectId));
    const repository = integrationRepository(db);
    const ai = aiIntegrationService({
      providers: providerRegistry(undefined, true),
      repository,
      vault: credentialVault(randomBytes(32).toString('base64')),
      transport: async () => ({ text: 'OK', inputTokens: 1, outputTokens: 1 }),
    });
    const api = createApp({
      config,
      ...services,
      aiIntegrations: ai,
      logger: pino({ level: 'silent' }),
    });
    const a = users[0]!,
      b = users[1]!,
      token = (await signIn(a.email)).idToken;
    const input = {
      providerId: 'openai',
      model: 'any-text-model',
      apiKey: 'synthetic-encrypted-provider-credential',
      consent: true,
    };
    const saved = await request(api)
      .put('/api/v1/me/ai-integration')
      .auth(token, { type: 'bearer' })
      .send(input);
    expect(saved.status).toBe(200);
    expect(JSON.stringify(saved.body)).not.toContain(input.apiKey);
    const privateRef = db.collection('users').doc(a.uid).collection('private').doc('aiIntegration');
    const stored = (await privateRef.get()).data()!;
    expect(stored.credential.version).toBe(1);
    expect(JSON.stringify(stored)).not.toContain(input.apiKey);
    for (const context of [
      rules.unauthenticatedContext(),
      rules.authenticatedContext(a.uid),
      rules.authenticatedContext(b.uid),
    ]) {
      const target = doc(context.firestore(), 'users', a.uid, 'private', 'aiIntegration');
      await assertFails(getDoc(target));
      await assertFails(setDoc(target, { credential: 'tampered' }));
    }
    expect(
      (
        await request(api)
          .get(`/api/v1/me/ai-integration?uid=${a.uid}`)
          .auth(b.token, { type: 'bearer' })
      ).body.data.integration,
    ).toBeNull();
    expect(
      (
        await request(api)
          .post('/api/v1/me/ai-integration/test')
          .auth(token, { type: 'bearer' })
          .send({})
      ).status,
    ).toBe(200);
    expect(
      (
        await request(api)
          .post('/api/v1/me/ai-integration/test')
          .auth(token, { type: 'bearer' })
          .send({})
      ).status,
    ).toBe(429);
    expect(
      await repository.markTested(a.uid, 'stale-configuration', new Date().toISOString()),
    ).toBe(false);
    await request(api).delete('/api/v1/me/ai-integration').auth(b.token, { type: 'bearer' });
    expect((await privateRef.get()).exists).toBe(true);
    await request(api).delete('/api/v1/me/ai-integration').auth(token, { type: 'bearer' });
    expect((await privateRef.get()).exists).toBe(false);
    expect(
      await repository.markTested(a.uid, stored.configurationId, new Date().toISOString()),
    ).toBe(false);
  });
  it('enforces shared AI probe reservations under concurrency, daily cap and day rollover', async () => {
    const db = getFirestore(getApp(projectId)),
      repository = integrationRepository(db),
      uid = `ai-quota-${suffix}`;
    const results = await Promise.all(
      Array.from({ length: 8 }, () => repository.reserveProbe(uid)),
    );
    expect(results.filter(Boolean)).toHaveLength(1);
    // Find the exact synthetic owner's hash rather than relying on collection order.
    const { createHash } = await import('node:crypto');
    const ref = db
      .collection('aiProbeWindows')
      .doc(createHash('sha256').update(`ai-probe:${uid}`).digest('hex'));
    await ref.update({ count: 20, nextAt: 0 });
    expect(await repository.reserveProbe(uid)).toBe(false);
    await ref.update({ day: Math.floor(Date.now() / 86400000) - 1, count: 20, nextAt: 0 });
    expect(await repository.reserveProbe(uid)).toBe(true);
    expect((await ref.get()).data()!.count).toBe(1);
  });
  it('rejects a disabled account despite a previously valid token', async () => {
    const b = users[1]!;
    await adminAuth.updateUser(b.uid, { disabled: true });
    expect((await request(app).get('/api/v1/me').auth(b.token, { type: 'bearer' })).status).toBe(
      401,
    );
    await adminAuth.updateUser(b.uid, { disabled: false });
  });
  it('rejects an expired emulator ID token', async () => {
    const [header, payload] = users[0]!.token.split('.');
    const claims = JSON.parse(Buffer.from(payload!, 'base64url').toString()) as Record<
      string,
      unknown
    >;
    const expired = `${header}.${Buffer.from(JSON.stringify({ ...claims, exp: Math.floor(Date.now() / 1000) - 600 })).toString('base64url')}.`;
    expect((await request(app).get('/api/v1/me').auth(expired, { type: 'bearer' })).status).toBe(
      401,
    );
  });
  it('revokes refresh sessions and rejects older tokens', async () => {
    const b = users[1]!,
      token = (await signIn(b.email)).idToken;
    await new Promise((resolve) => setTimeout(resolve, 1100));
    expect(
      (
        await request(app)
          .post('/api/v1/auth/revoke-sessions')
          .auth(token, { type: 'bearer' })
          .send({})
      ).status,
    ).toBe(200);
    expect((await request(app).get('/api/v1/me').auth(token, { type: 'bearer' })).status).toBe(401);
  });
  it('enforces atomic limits across separate API instances', async () => {
    const secondInstance = firebaseServices(config);
    const identity = {
      uid: `quota-${suffix}`,
      email: null,
      emailVerified: false,
      displayName: 'Quota',
      authTime: Math.floor(Date.now() / 1000),
      capabilities: [],
    };
    const results = await Promise.all(
      Array.from({ length: 8 }, (_, index) =>
        (index % 2 ? services : secondInstance).profiles.consume(identity.uid, 2),
      ),
    );
    expect(results.filter(Boolean)).toHaveLength(2);
  });
});
