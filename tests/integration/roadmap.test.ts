import { emulatorAddress } from '../fixtures/emulators.js';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import pino from 'pino';
import { randomUUID } from 'node:crypto';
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
import { createApp } from '../../apps/api/src/app.js';
import { loadConfig } from '../../apps/api/src/config.js';
import { firebaseServices } from '../../apps/api/src/firebase.js';
import { roadmapRepository, requestHash } from '../../apps/api/src/roadmaps/repository.js';
import { roadmapService } from '../../apps/api/src/roadmaps/service.js';
import { nsctCurriculum } from '../../apps/api/src/learning/curricula.js';
import {
  roadmapSchema,
  type Roadmap,
  type RescheduleInput,
} from '../../packages/contracts/src/roadmap.js';
import { plan, task } from '../fixtures/roadmap.js';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Use the emulators.');
const config = loadConfig({ ...process.env, APP_ENV: 'test' }),
  services = firebaseServices(config);
const app = createApp({ config, ...services, logger: pino({ level: 'silent' }) });
const auth = getAuth(getApp(config.FIREBASE_PROJECT_ID)),
  db = getFirestore(getApp(config.FIREBASE_PROJECT_ID));
const users: { uid: string; token: string; email: string }[] = [];
let rules: RulesTestEnvironment;
beforeAll(async () => {
  rules = await initializeTestEnvironment({
    projectId: config.FIREBASE_PROJECT_ID,
    firestore: {
      ...emulatorAddress(config.FIRESTORE_EMULATOR_HOST),
      rules: readFileSync('infra/firebase/firestore.rules', 'utf8'),
    },
  });
  for (const label of ['a', 'b']) {
    const email = `roadmap-${label}-${Date.now()}@example.test`,
      user = await auth.createUser({ email, password: 'Synthetic-only!2026' });
    const response = await fetch(
      `http://${config.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'Synthetic-only!2026', returnSecureToken: true }),
      },
    );
    users.push({
      uid: user.uid,
      email,
      token: ((await response.json()) as { idToken: string }).idToken,
    });
  }
});
afterAll(async () => {
  await rules.cleanup();
  await Promise.all(users.map((u) => auth.deleteUser(u.uid)));
});
async function create(input = plan(), id = randomUUID()) {
  const response = await request(app)
    .post('/api/v1/roadmaps')
    .auth(users[0]!.token, { type: 'bearer' })
    .set('Idempotency-Key', id)
    .send(input);
  expect(response.status).toBe(201);
  return roadmapSchema.parse(response.body.data);
}
const token = () => users[0]!.token;
const eventRef = (id: string) =>
  db.collection('users').doc(users[0]!.uid).collection('roadmaps').doc(id);
describe('owner roadmap persistence and approved rescheduling', () => {
  it('authenticates, validates strict requests, and requires bounded request identifiers', async () => {
    expect((await request(app).get('/api/v1/roadmaps')).status).toBe(401);
    expect(
      (await request(app).post('/api/v1/roadmaps').auth(token(), { type: 'bearer' }).send(plan()))
        .status,
    ).toBe(400);
    expect(
      (
        await request(app)
          .post('/api/v1/roadmaps/preview')
          .auth(token(), { type: 'bearer' })
          .send({ ...plan(), uid: users[1]!.uid })
      ).status,
    ).toBe(400);
    expect(
      (await request(app).get('/api/v1/roadmaps/not-a-uuid').auth(token(), { type: 'bearer' }))
        .status,
    ).toBe(400);
  });
  it('previews infeasibility without saving, persists a plan and enforces idempotency even after edits', async () => {
    const input = plan(),
      id = randomUUID();
    input.settings.dailyMinutes = 0;
    const preview = await request(app)
      .post('/api/v1/roadmaps/preview')
      .auth(token(), { type: 'bearer' })
      .send(input);
    expect(preview.status).toBe(200);
    expect(preview.body.data.result).toMatchObject({ feasible: false, remainingMinutes: 60 });
    expect(await services.roadmaps.list(users[0]!.uid)).toHaveLength(0);
    const saved = await create(input, id);
    expect(
      (await request(app).get(`/api/v1/roadmaps/${id}`).auth(token(), { type: 'bearer' })).body
        .data,
    ).toEqual(saved);
    expect(
      (await request(app).get('/api/v1/roadmaps').auth(token(), { type: 'bearer' })).body.data[0],
    ).toMatchObject({ id, title: input.title, feasible: false });
    const retry = await create(input, id);
    expect(retry).toEqual(saved);
    const conflict = await request(app)
      .post('/api/v1/roadmaps')
      .auth(token(), { type: 'bearer' })
      .set('Idempotency-Key', id)
      .send({ ...input, title: 'Changed content' });
    expect(conflict.status).toBe(409);
    const changed = await request(app)
      .patch(`/api/v1/roadmaps/${id}/tasks/${saved.tasks[0]!.id}`)
      .auth(token(), { type: 'bearer' })
      .send({ expectedRevision: 1, status: 'completed' });
    expect(changed.status).toBe(200);
    expect(changed.body.data.result.remainingMinutes).toBe(0);
    expect((await create(input, id)).revision).toBe(2);
  });
  it('isolates get/write/proposal/history and denies every direct browser database access', async () => {
    const saved = await create();
    const b = users[1]!;
    for (const path of ['', '/history', '/proposals'])
      expect(
        (
          await request(app)
            .get(`/api/v1/roadmaps/${saved.id}${path}?uid=${users[0]!.uid}`)
            .auth(b.token, { type: 'bearer' })
        ).status,
      ).toBe(404);
    expect(
      (
        await request(app)
          .patch(`/api/v1/roadmaps/${saved.id}/tasks/${saved.tasks[0]!.id}`)
          .auth(b.token, { type: 'bearer' })
          .send({ expectedRevision: 1, status: 'completed' })
      ).status,
    ).toBe(404);
    for (const context of [
      rules.unauthenticatedContext(),
      rules.authenticatedContext(users[0]!.uid),
      rules.authenticatedContext(b.uid),
    ]) {
      const ref = doc(context.firestore(), 'users', users[0]!.uid, 'roadmaps', saved.id);
      await assertFails(getDoc(ref));
      await assertFails(setDoc(ref, { score: 100 }));
    }
  });
  it('rejects concurrent lost edits, completion before prerequisites, mass assignment and changes to completed tasks', async () => {
    const input = plan();
    input.customTasks.push({
      ...input.customTasks[0]!,
      id: randomUUID(),
      title: 'Apply foundations',
      prerequisiteIds: [input.customTasks[0]!.id],
    });
    const saved = await create(input),
      patch = (id: string, value: unknown) =>
        request(app)
          .patch(`/api/v1/roadmaps/${saved.id}/tasks/${id}`)
          .auth(token(), { type: 'bearer' })
          .send(value);
    expect(
      (await patch(saved.tasks[1]!.id, { expectedRevision: 1, status: 'completed' })).status,
    ).toBe(409);
    expect((await patch('missing', { expectedRevision: 1, status: 'completed' })).status).toBe(404);
    expect(
      (await patch(saved.tasks[0]!.id, { expectedRevision: 1, status: 'completed', score: 100 }))
        .status,
    ).toBe(400);
    const race = await Promise.all(
      ['todo', 'in-progress'].map((status) =>
        patch(saved.tasks[0]!.id, { expectedRevision: 1, status }),
      ),
    );
    expect(race.map((r) => r.status).sort()).toEqual([200, 409]);
    const done = await patch(saved.tasks[0]!.id, { expectedRevision: 2, status: 'completed' });
    expect(done.status).toBe(200);
    const original = done.body.data.tasks[0];
    expect(original.completedAt).toMatch(/^\d{4}-/);
    expect((await patch(saved.tasks[0]!.id, { expectedRevision: 3, status: 'todo' })).status).toBe(
      409,
    );
    expect(
      (await patch(saved.tasks[1]!.id, { expectedRevision: 3, status: 'completed' })).status,
    ).toBe(200);
  });
  it('persists proposed changes without applying them; approval preserves completed work/history and is idempotent', async () => {
    const input = plan();
    input.customTasks.push({
      ...input.customTasks[0]!,
      id: randomUUID(),
      title: 'Remaining study',
    });
    const saved = await create(input);
    const completed = await request(app)
      .patch(`/api/v1/roadmaps/${saved.id}/tasks/${saved.tasks[0]!.id}`)
      .auth(token(), { type: 'bearer' })
      .send({ expectedRevision: 1, status: 'completed' });
    const before = roadmapSchema.parse(completed.body.data),
      proposalId = randomUUID();
    const requestInput: RescheduleInput = {
      expectedRevision: 2,
      input: {
        ...input,
        settings: {
          ...input.settings,
          startDate: '2028-03-01',
          targetDate: '2028-03-10',
          dailyMinutes: 30,
        },
      },
      fromDate: '2028-03-01',
      preferredTaskOrder: [],
      reason: 'missed',
    };
    const propose = () =>
      request(app)
        .post(`/api/v1/roadmaps/${saved.id}/proposals`)
        .auth(token(), { type: 'bearer' })
        .set('Idempotency-Key', proposalId)
        .send(requestInput);
    const p = await propose();
    expect(p.status).toBe(201);
    expect(
      p.body.data.candidate.tasks.find((t: { id: string }) => t.id === before.tasks[0]!.id),
    ).toEqual(before.tasks[0]);
    expect(await services.roadmaps.get(users[0]!.uid, saved.id)).toEqual(before);
    expect((await propose()).body.data).toEqual(p.body.data);
    expect(
      (
        await request(app)
          .post(`/api/v1/roadmaps/${saved.id}/proposals`)
          .auth(token(), { type: 'bearer' })
          .set('Idempotency-Key', proposalId)
          .send({ ...requestInput, reason: 'availability' })
      ).status,
    ).toBe(409);
    const list = await request(app)
      .get(`/api/v1/roadmaps/${saved.id}/proposals`)
      .auth(token(), { type: 'bearer' });
    expect(list.body.data).toHaveLength(1);
    const approve = () =>
      request(app)
        .post(`/api/v1/roadmaps/${saved.id}/proposals/${proposalId}/approve`)
        .auth(token(), { type: 'bearer' })
        .send({ expectedRevision: 2 });
    expect(
      (
        await request(app)
          .post(`/api/v1/roadmaps/${saved.id}/proposals/${proposalId}/approve`)
          .auth(token(), { type: 'bearer' })
          .send({ expectedRevision: 1 })
      ).status,
    ).toBe(409);
    const applied = await approve();
    expect(applied.status).toBe(200);
    expect(applied.body.data.revision).toBe(3);
    expect(
      applied.body.data.tasks.find((t: { id: string }) => t.id === before.tasks[0]!.id),
    ).toEqual(before.tasks[0]);
    expect(
      applied.body.data.tasks.find((t: { id: string }) => t.id === before.tasks[1]!.id)
        .allocations[0].date,
    ).toBe('2028-03-01');
    expect((await approve()).body.data).toEqual(applied.body.data);
    const history = await request(app)
      .get(`/api/v1/roadmaps/${saved.id}/history`)
      .auth(token(), { type: 'bearer' });
    expect(history.body.data.map((e: { action: string }) => e.action).sort()).toEqual([
      'created',
      'rescheduled.missed',
      'task.completed',
    ]);
  });
  it('rejects stale/expired/missing proposals, curriculum changes, invalid dates and archive mutations', async () => {
    const input = plan(),
      saved = await create(input),
      id = randomUUID();
    const base: RescheduleInput = {
      expectedRevision: 1,
      input,
      fromDate: input.settings.startDate,
      preferredTaskOrder: [],
      reason: 'customization',
    };
    const propose = (value: RescheduleInput, identifier = randomUUID()) =>
      request(app)
        .post(`/api/v1/roadmaps/${saved.id}/proposals`)
        .auth(token(), { type: 'bearer' })
        .set('Idempotency-Key', identifier)
        .send(value);
    expect(
      (
        await propose({
          ...base,
          input: {
            ...input,
            curriculum: { id: 'nsct-2027', version: 'curriculum-v1' },
            programme: 'CS',
          },
        })
      ).status,
    ).toBe(400);
    expect((await propose({ ...base, fromDate: '2027-01-01' })).status).toBe(400);
    expect((await propose({ ...base, fromDate: '2029-01-01' })).status).toBe(400);
    expect((await propose(base, id)).status).toBe(201);
    await eventRef(saved.id)
      .collection('proposals')
      .doc(id)
      .update({ 'value.expiresAt': '2020-01-01T00:00:00.000Z' });
    const approve = (identifier: string) =>
      request(app)
        .post(`/api/v1/roadmaps/${saved.id}/proposals/${identifier}/approve`)
        .auth(token(), { type: 'bearer' })
        .send({ expectedRevision: 1 });
    expect((await approve(id)).status).toBe(409);
    expect((await approve(randomUUID())).status).toBe(404);
    const freshId = randomUUID();
    expect((await propose(base, freshId)).status).toBe(201);
    const action = (action: string, revision: number) =>
      request(app)
        .post(`/api/v1/roadmaps/${saved.id}/actions`)
        .auth(token(), { type: 'bearer' })
        .send({ expectedRevision: revision, action });
    expect((await action('pause', 1)).status).toBe(200);
    expect(
      (
        await request(app)
          .patch(`/api/v1/roadmaps/${saved.id}/tasks/${saved.tasks[0]!.id}`)
          .auth(token(), { type: 'bearer' })
          .send({ expectedRevision: 2, status: 'completed' })
      ).status,
    ).toBe(409);
    expect((await approve(freshId)).status).toBe(409);
    expect((await propose(base)).status).toBe(409);
    expect((await action('resume', 2)).status).toBe(200);
    expect((await action('archive', 3)).status).toBe(200);
    expect((await propose({ ...base, expectedRevision: 4 })).status).toBe(409);
    expect((await action('resume', 4)).status).toBe(409);
  });
  it('duplicates without carrying completion claims; old history and the source remain unchanged', async () => {
    const input = plan(),
      saved = await create(input),
      id = randomUUID();
    await services.roadmaps.updateTask(users[0]!.uid, saved.id, saved.tasks[0]!.id, 1, 'completed');
    const action = () =>
      request(app)
        .post(`/api/v1/roadmaps/${saved.id}/actions`)
        .auth(token(), { type: 'bearer' })
        .set('Idempotency-Key', id)
        .send({ expectedRevision: 2, action: 'duplicate' });
    const copy = await action();
    expect(copy.status).toBe(200);
    expect(copy.body.data.id).toBe(id);
    expect(copy.body.data.tasks[0].status).toBe('todo');
    expect(copy.body.data.tasks[0].completedAt).toBeNull();
    expect((await action()).body.data).toEqual(copy.body.data);
    expect((await services.roadmaps.get(users[0]!.uid, saved.id)).tasks[0]!.status).toBe(
      'completed',
    );
    expect(
      (
        await request(app)
          .post(`/api/v1/roadmaps/${saved.id}/actions`)
          .auth(token(), { type: 'bearer' })
          .set('Idempotency-Key', randomUUID())
          .send({ expectedRevision: 1, action: 'duplicate' })
      ).status,
    ).toBe(409);
  });
  it('serves all source topics and blocks excluded source work, unknown prerequisites and unconfigured AI use', async () => {
    const input = plan({
      mode: 'deterministic',
      curriculum: { id: nsctCurriculum.id, version: nsctCurriculum.version },
      programme: 'CS',
      customTasks: [],
      excludedTopicIds: [nsctCurriculum.courses[0]!.topics[0]!.id],
      acknowledgeSourceExclusions: true,
    });
    const saved = await create(input);
    expect(saved.tasks.filter((t) => t.sourceRequired)).toHaveLength(
      nsctCurriculum.courses
        .filter((c) => !c.programme || c.programme === 'CS')
        .reduce((n, c) => n + c.topics.length, 0),
    );
    expect(
      (
        await request(app)
          .patch(`/api/v1/roadmaps/${saved.id}/tasks/${input.excludedTopicIds[0]}`)
          .auth(token(), { type: 'bearer' })
          .send({ expectedRevision: 1, status: 'completed' })
      ).status,
    ).toBe(409);
    const dependent = saved.tasks.find((t) => t.courseId === 'object-oriented-programming')!;
    expect(
      (
        await request(app)
          .patch(`/api/v1/roadmaps/${saved.id}/tasks/${dependent.id}`)
          .auth(token(), { type: 'bearer' })
          .send({ expectedRevision: 1, status: 'completed' })
      ).status,
    ).toBe(409);
    expect(
      (
        await request(app)
          .post('/api/v1/roadmaps')
          .auth(token(), { type: 'bearer' })
          .set('Idempotency-Key', randomUUID())
          .send({ ...input, mode: 'hybrid', aiConsent: true })
      ).status,
    ).toBe(403);
  });
  it('atomically limits saved plans and rejects corrupted quotas and oversized documents', async () => {
    const uid = users[1]!.uid,
      repository = roadmapRepository(db),
      quota = db.collection('users').doc(uid).collection('private').doc('roadmapQuota');
    const original = await services.roadmaps.get(
      users[0]!.uid,
      (await services.roadmaps.list(users[0]!.uid))[0]!.id,
    );
    await quota.set({ count: 49 });
    const race = await Promise.allSettled(
      [1, 2].map(() =>
        repository.create(uid, { ...original, id: randomUUID() }, requestHash('quota-test')),
      ),
    );
    expect(race.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(race.filter((r) => r.status === 'rejected').map((r) => r.reason.code)).toEqual([
      'ROADMAP_LIMIT',
    ]);
    await quota.set({ count: -1 });
    await expect(
      repository.create(uid, { ...original, id: randomUUID() }, 'bad'),
    ).rejects.toMatchObject({ code: 'QUOTA_UNAVAILABLE' });
    const huge: Roadmap = {
      ...original,
      id: randomUUID(),
      tasks: Array.from({ length: 300 }, (_, i) => task(`large-${i}`, { title: 'x'.repeat(3000) })),
    };
    await expect(repository.create(uid, huge, 'large')).rejects.toMatchObject({
      code: 'ROADMAP_TOO_LARGE',
    });
    const existing = await repository.get(uid, (await repository.list(uid))[0]!.id);
    await expect(repository.create(uid, existing, 'different')).rejects.toMatchObject({
      code: 'IDEMPOTENCY_CONFLICT',
    });
    expect((await repository.create(uid, existing, requestHash('quota-test'))).id).toBe(
      existing.id,
    );
  });
  it('validates optional AI priorities through a synthetic adapter; no vendor call or authority is delegated', async () => {
    const repo = roadmapRepository(db),
      identity = await services.identities.verify(token());
    identity.emailVerified = true;
    const input = plan({
      mode: 'hybrid',
      curriculum: { id: nsctCurriculum.id, version: nsctCurriculum.version },
      programme: 'CS',
      aiConsent: true,
      customTasks: [],
    });
    const service = roadmapService(repo, services.catalogue, async () => ({
      courseOrder: ['database-systems'],
      explanation: 'Start here if prerequisites allow.',
      providerId: 'synthetic',
      model: 'fixture',
    }));
    const saved = await service.create(identity, input, randomUUID());
    expect(saved.aiAdvice?.providerId).toBe('synthetic');
    expect(saved.tasks.find((t) => t.courseId === 'database-systems')!.priority).toBeGreaterThan(
      100,
    );
    await expect(
      roadmapService(repo, services.catalogue).create(identity, input, randomUUID()),
    ).rejects.toMatchObject({ code: 'AI_NOT_CONFIGURED' });
    await expect(
      roadmapService(repo, services.catalogue, async () => ({
        courseOrder: ['unknown-course'],
        explanation: 'bad',
        providerId: 'synthetic',
        model: 'fixture',
      })).create(identity, input, randomUUID()),
    ).rejects.toMatchObject({ code: 'INVALID_AI_ADVICE' });
    await expect(
      roadmapService(repo, services.catalogue, async () => ({
        courseOrder: ['database-systems', 'database-systems'],
        explanation: 'bad',
        providerId: 'synthetic',
        model: 'fixture',
      })).create(identity, input, randomUUID()),
    ).rejects.toMatchObject({ code: 'INVALID_AI_ADVICE' });
    await expect(
      repo.change(
        identity.uid,
        saved.id,
        1,
        (v) => ({
          ...v,
          tasks: Array.from({ length: 300 }, (_, i) =>
            task(`oversize-${i}`, { title: 'x'.repeat(3000) }),
          ),
        }),
        { action: 'synthetic.oversize' },
      ),
    ).rejects.toMatchObject({ code: 'ROADMAP_TOO_LARGE' });
  });
});
