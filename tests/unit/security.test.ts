import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import pino from 'pino';
import { loadConfig } from '../../apps/api/src/config.js';
import { createApp } from '../../apps/api/src/app.js';
import type { Identity, ProfileRepository } from '../../apps/api/src/domain.js';
import { profilePatchSchema } from '../../packages/contracts/src/index.js';

const identity: Identity = {
  uid: 'synthetic-owner',
  email: 'owner@example.test',
  emailVerified: false,
  displayName: 'Learner',
  authTime: Math.floor(Date.now() / 1000),
  capabilities: [],
};
function setup(user = identity, allowed = true, logger = pino({ level: 'silent' })) {
  const verify = vi.fn(async (token: string) => {
    if (token !== 'synthetic-token') throw new Error('private provider detail');
    return user;
  });
  const revoke = vi.fn(async () => {});
  const profiles: ProfileRepository = {
    get: vi.fn(async (owner) => ({
      uid: owner.uid,
      email: owner.email,
      emailVerified: owner.emailVerified,
      displayName: 'Learner',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })),
    update: vi.fn(),
    consume: vi.fn(async () => allowed),
    audit: vi.fn(async () => {}),
  };
  return {
    app: createApp({
      config: loadConfig({ APP_ENV: 'test' }),
      identities: { verify, revoke },
      profiles,
      logger,
    }),
    verify,
    revoke,
    profiles,
  };
}
describe('environment isolation', () => {
  it('defaults development to local demo emulators', () =>
    expect(loadConfig({}).FIREBASE_PROJECT_ID).toBe('demo-competencyprep'));
  it.each(['production', 'staging'])('rejects demo/emulator settings in %s', (APP_ENV) => {
    expect(() => loadConfig({ APP_ENV })).toThrow();
    expect(() =>
      loadConfig({
        APP_ENV,
        FIREBASE_PROJECT_ID: 'real-staging-id',
        WEB_ORIGIN: 'https://example.test',
        FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
      }),
    ).toThrow();
  });
  it('rejects a real cloud project in ordinary tests', () =>
    expect(() => loadConfig({ APP_ENV: 'test', FIREBASE_PROJECT_ID: 'real-project' })).toThrow());
  it('rejects remote emulator endpoints', () =>
    expect(() => loadConfig({ FIREBASE_AUTH_EMULATOR_HOST: 'remote.test:9099' })).toThrow());
  it('requires HTTPS and forbids every emulator override in cloud configuration', () => {
    const cloud = {
      APP_ENV: 'staging',
      FIREBASE_PROJECT_ID: 'separate-staging',
      WEB_ORIGIN: 'https://example.test',
    };
    expect(loadConfig(cloud).local).toBe(false);
    expect(() => loadConfig({ ...cloud, WEB_ORIGIN: 'http://example.test' })).toThrow();
    for (const key of [
      'FIREBASE_AUTH_EMULATOR_HOST',
      'FIRESTORE_EMULATOR_HOST',
      'FIREBASE_STORAGE_EMULATOR_HOST',
    ]) {
      expect(() => loadConfig({ ...cloud, [key]: '127.0.0.1:9099' })).toThrow();
    }
  });
});
describe('public profile input boundary', () => {
  it.each(['', ' ', 'x'.repeat(121), null, 42])(
    'rejects an invalid display name (%s)',
    (displayName) => {
      expect(profilePatchSchema.safeParse({ displayName }).success).toBe(false);
    },
  );
  it('normalizes a bounded name and rejects extra fields', () => {
    expect(profilePatchSchema.parse({ displayName: '  Student  ' })).toEqual({
      displayName: 'Student',
    });
    expect(profilePatchSchema.safeParse({ displayName: 'Student', role: 'admin' }).success).toBe(
      false,
    );
  });
});
describe('API policy boundary', () => {
  it('keeps process liveness public without claiming dependency readiness', async () => {
    const { app } = setup();
    const response = await request(app).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
  });
  it('publishes OpenAPI and returns a safe 404 after identity verification', async () => {
    const { app } = setup();
    const schema = await request(app).get('/api/v1/openapi.json');
    expect(schema.status).toBe(200);
    expect(schema.body.openapi).toBe('3.1.0');
    expect(
      (await request(app).get('/api/v1/missing').auth('synthetic-token', { type: 'bearer' }))
        .status,
    ).toBe(404);
  });
  it.each([undefined, 'Basic synthetic-token', 'Bearer invalid'])(
    'rejects invalid bearer auth (%s)',
    async (header) => {
      const { app, profiles } = setup();
      const pending = request(app).get('/api/v1/me');
      if (header) pending.set('Authorization', header);
      const response = await pending;
      expect(response.status).toBe(401);
      expect(profiles.get).not.toHaveBeenCalled();
      expect(JSON.stringify(response.body)).not.toContain('private provider');
    },
  );
  it('derives the owner from identity, never a query-provided uid', async () => {
    const { app, profiles } = setup();
    const response = await request(app)
      .get('/api/v1/me?uid=another-student')
      .auth('synthetic-token', { type: 'bearer' });
    expect(response.body.data.uid).toBe(identity.uid);
    expect(profiles.get).toHaveBeenCalledWith(identity);
  });
  it('rejects role, uid and score mass assignment', async () => {
    const { app, profiles } = setup();
    const response = await request(app)
      .patch('/api/v1/me')
      .auth('synthetic-token', { type: 'bearer' })
      .send({ displayName: 'Name', uid: 'other', role: 'admin', score: 100 });
    expect(response.status).toBe(400);
    expect(profiles.update).not.toHaveBeenCalled();
  });
  it('requires both verified email and server-signed capability', async () => {
    const denied = setup({ ...identity, emailVerified: true });
    expect(
      (
        await request(denied.app)
          .get('/api/v1/admin/health')
          .auth('synthetic-token', { type: 'bearer' })
      ).status,
    ).toBe(403);
    const allowed = setup({ ...identity, emailVerified: true, capabilities: ['operations:read'] });
    expect(
      (
        await request(allowed.app)
          .get('/api/v1/admin/health')
          .auth('synthetic-token', { type: 'bearer' })
      ).status,
    ).toBe(200);
  });
  it('enforces verified email on the backend', async () =>
    expect(
      (
        await request(setup().app)
          .get('/api/v1/auth/verified')
          .auth('synthetic-token', { type: 'bearer' })
      ).status,
    ).toBe(403));
  it('accepts verified identity but rejects fields on session revocation', async () => {
    const { app, revoke } = setup({ ...identity, emailVerified: true });
    expect(
      (await request(app).get('/api/v1/auth/verified').auth('synthetic-token', { type: 'bearer' }))
        .status,
    ).toBe(200);
    expect(
      (
        await request(app)
          .post('/api/v1/auth/revoke-sessions')
          .auth('synthetic-token', { type: 'bearer' })
          .send({ uid: 'other' })
      ).status,
    ).toBe(400);
    expect(revoke).not.toHaveBeenCalled();
  });
  it('requires recent authentication for revocation', async () => {
    const { app, revoke } = setup({ ...identity, authTime: Math.floor(Date.now() / 1000) - 600 });
    expect(
      (
        await request(app)
          .post('/api/v1/auth/revoke-sessions')
          .auth('synthetic-token', { type: 'bearer' })
          .send({})
      ).status,
    ).toBe(403);
    expect(revoke).not.toHaveBeenCalled();
  });
  it('enforces distributed quota rejection before profile reads', async () => {
    const { app, profiles } = setup(identity, false);
    const result = await request(app).get('/api/v1/me').auth('synthetic-token', { type: 'bearer' });
    expect(result.status).toBe(429);
    expect(result.headers['retry-after']).toBe('60');
    expect(profiles.get).not.toHaveBeenCalled();
  });
  it('fails closed when the shared quota repository is unavailable', async () => {
    const { app, profiles } = setup();
    vi.mocked(profiles.consume).mockRejectedValueOnce(new Error('private dependency detail'));
    const result = await request(app).get('/api/v1/me').auth('synthetic-token', { type: 'bearer' });
    expect(result.status).toBe(500);
    expect(profiles.get).not.toHaveBeenCalled();
    expect(JSON.stringify(result.body)).not.toContain('private dependency');
  });
  it('rejects unapproved origins and oversized bodies', async () => {
    const { app } = setup();
    expect(
      (await request(app).get('/api/v1/health').set('Origin', 'https://unapproved.test')).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .patch('/api/v1/me')
          .send({ displayName: 'x'.repeat(70000) })
      ).status,
    ).toBe(413);
  });
  it('keeps credentials, profile data and internal failures out of structured logs', async () => {
    let output = '';
    const logger = pino(
      { level: 'info' },
      {
        write(chunk) {
          output += chunk;
        },
      },
    );
    const { app, profiles } = setup(identity, true, logger);
    vi.mocked(profiles.get).mockRejectedValueOnce(new Error('private database detail'));
    const result = await request(app)
      .get('/api/v1/me?secret=private-query')
      .auth('synthetic-token', { type: 'bearer' })
      .set('Cookie', 'private-cookie');
    expect(result.status).toBe(500);
    expect(result.body.error.code).toBe('INTERNAL_ERROR');
    expect(output).toContain('http_request');
    for (const privateValue of [
      'synthetic-token',
      'private-query',
      'private-cookie',
      identity.uid,
      'private database detail',
    ]) {
      expect(output).not.toContain(privateValue);
      expect(JSON.stringify(result.body)).not.toContain(privateValue);
    }
  });
});
