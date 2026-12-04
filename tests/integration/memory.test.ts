import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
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
import { loadConfig } from '../../apps/api/src/config.js';
import { firebaseServices } from '../../apps/api/src/firebase.js';
import { memoryRepository } from '../../apps/api/src/memory/repository.js';
import { memoryService } from '../../apps/api/src/memory/service.js';
import { proposedPolicy, emptyMemory } from '../../apps/api/src/memory/progress.js';
import { memoryCurriculum, memoryMap, memoryNow, evidence } from '../fixtures/memory.js';
import { emulatorAddress } from '../fixtures/emulators.js';
import type { MemoryMap } from '../../packages/contracts/src/index.js';
import type { CurriculumCatalogue } from '../../apps/api/src/learning/catalogue.js';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Use isolated emulators.');
const config = loadConfig({ ...process.env, APP_ENV: 'test' }),
  services = firebaseServices(config);
const db = getFirestore(getApp(config.FIREBASE_PROJECT_ID)),
  auth = getAuth(getApp(config.FIREBASE_PROJECT_ID));
const repository = memoryRepository(db, () => memoryNow);
const catalogue: CurriculumCatalogue = {
  list: async () => [],
  get: async (id, version) => {
    if (id !== 'synthetic-memory' || !['v1', 'v2'].includes(version))
      throw new Error('Unexpected synthetic curriculum');
    return { ...memoryCurriculum(), version };
  },
  publish: async () => {
    throw new Error('No publishing in this synthetic catalogue');
  },
};
const memory = memoryService(repository, catalogue, () => memoryNow),
  app = createApp({ config, ...services, memory, logger: pino({ level: 'silent' }) });
const users: { uid: string; token: string }[] = [];
let rules: RulesTestEnvironment;
beforeAll(async () => {
  rules = await initializeTestEnvironment({
    projectId: config.FIREBASE_PROJECT_ID,
    firestore: {
      ...emulatorAddress(config.FIRESTORE_EMULATOR_HOST),
      rules: readFileSync('infra/firebase/firestore.rules', 'utf8'),
    },
  });
  for (const role of ['student', 'other', 'editor', 'unverified-editor']) {
    const email = `memory-${role}-${Date.now()}@example.test`,
      u = await auth.createUser({
        email,
        password: 'Synthetic-only!2026',
        emailVerified: role !== 'unverified-editor',
      });
    if (role.includes('editor'))
      await auth.setCustomUserClaims(u.uid, { capabilities: ['curriculum:publish'] });
    const response = await fetch(
      `http://${config.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'Synthetic-only!2026', returnSecureToken: true }),
      },
    );
    users.push({ uid: u.uid, token: ((await response.json()) as { idToken: string }).idToken });
  }
});
afterAll(async () => {
  await rules.cleanup();
  await Promise.all(users.map((u) => auth.deleteUser(u.uid)));
});
async function create(id = randomUUID(), version = 'v1') {
  const { id: _id, createdAt: _at, revision: _rev, ...input } = memoryMap();
  void _id;
  void _at;
  void _rev;
  input.curriculum.version = version;
  const r = await request(app)
    .post('/api/v1/memory-maps')
    .auth(users[0]!.token, { type: 'bearer' })
    .set('Idempotency-Key', id)
    .send(input);
  expect(r.status).toBe(201);
  return r.body.data as MemoryMap;
}
const base = (id: string) => `/api/v1/memory-maps/${id}`;
const authA = () => ({ type: 'bearer' as const });
describe('memory persistence, privacy, trusted evidence and policy', () => {
  it('requires auth, strict owner-free inputs and UUID creation keys', async () => {
    expect((await request(app).get('/api/v1/memory-maps')).status).toBe(401);
    expect(
      (
        await request(app)
          .post('/api/v1/memory-maps')
          .auth(users[0]!.token, authA())
          .send({ owner: 'other' })
      ).status,
    ).toBe(400);
    const { id: _id, createdAt: _at, revision: _rev, ...input } = memoryMap();
    void _id;
    void _at;
    void _rev;
    expect(
      (await request(app).post('/api/v1/memory-maps').auth(users[0]!.token, authA()).send(input))
        .status,
    ).toBe(400);
    expect((await request(app).get(base('not-a-uuid')).auth(users[0]!.token, authA())).status).toBe(
      400,
    );
  });
  it('persists creation idempotently and isolates versioned maps and two owners', async () => {
    const id = randomUUID(),
      m = await create(id);
    expect((await create(id)).id).toBe(m.id);
    const { id: _id, createdAt: _at, revision: _rev, ...input } = m;
    void _id;
    void _at;
    void _rev;
    expect(
      (
        await request(app)
          .post('/api/v1/memory-maps')
          .auth(users[0]!.token, authA())
          .set('Idempotency-Key', id)
          .send({ ...input, title: 'different' })
      ).status,
    ).toBe(409);
    const v = await create(randomUUID(), 'v2');
    expect(v.curriculum.version).toBe('v2');
    for (const path of [
      base(m.id),
      `${base(m.id)}/topics/topic-1`,
      `${base(m.id)}/history`,
      `${base(m.id)}/topics/topic-1/evidence`,
    ])
      expect((await request(app).get(path).auth(users[1]!.token, authA())).status).toBe(404);
    expect(
      (await request(app).get('/api/v1/memory-maps').auth(users[1]!.token, authA())).body.data,
    ).toEqual([]);
    expect(
      (
        await request(app)
          .get(`${base(m.id)}/topics/absent`)
          .auth(users[0]!.token, authA())
      ).status,
    ).toBe(404);
  });
  it('saves optional notes/confidence/study, rejects score assignment and conflicts on stale edits', async () => {
    const m = await create(),
      p = {
        ...emptyMemory().personal,
        confidence: 5,
        notes: 'Synthetic personal note',
        currentlyLearning: true,
        studySessions: [{ id: randomUUID(), studiedOn: '2026-12-03', minutes: 30, kind: 'study' }],
      };
    const url = `${base(m.id)}/topics/topic-1/personal`;
    const saved = await request(app)
      .put(url)
      .auth(users[0]!.token, authA())
      .send({ expectedRevision: 0, personal: p });
    expect(saved.status).toBe(200);
    expect(
      (
        await request(app)
          .put(url)
          .auth(users[0]!.token, authA())
          .send({ expectedRevision: 0, personal: p })
      ).status,
    ).toBe(409);
    expect(
      (
        await request(app)
          .put(url)
          .auth(users[0]!.token, authA())
          .send({ expectedRevision: 1, personal: { ...p, score: 100 } })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(app)
          .put(url)
          .auth(users[1]!.token, authA())
          .send({ expectedRevision: 0, personal: p })
      ).status,
    ).toBe(404);
    const detail = (
      await request(app)
        .get(`${base(m.id)}/topics/topic-1`)
        .auth(users[0]!.token, authA())
    ).body.data;
    expect(detail.node.progress).toMatchObject({
      state: 'learning',
      score: null,
      confidence: 5,
      studyMinutes: 30,
    });
    expect(detail.state.personal.notes).toBe(p.notes);
    expect((await request(app).get(base(m.id)).auth(users[0]!.token, authA())).text).not.toContain(
      p.notes,
    );
  });
  it('rejects unknown links, future dates and concurrent dependency cycles transactionally', async () => {
    const m = await create(),
      p = emptyMemory().personal;
    expect(
      (
        await request(app)
          .put(`${base(m.id)}/topics/topic-1/personal`)
          .auth(users[0]!.token, authA())
          .send({ expectedRevision: 0, personal: { ...p, relatedTopicIds: ['absent'] } })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(app)
          .put(`${base(m.id)}/topics/topic-1/personal`)
          .auth(users[0]!.token, authA())
          .send({
            expectedRevision: 0,
            personal: {
              ...p,
              studySessions: [
                { id: randomUUID(), studiedOn: '2027-01-01', minutes: 20, kind: 'study' },
              ],
            },
          })
      ).status,
    ).toBe(400);
    const edits = await Promise.allSettled([
      memory.replacePersonal(users[0]!.uid, m.id, 'topic-1', 0, {
        ...p,
        dependencyTopicIds: ['topic-2'],
      }),
      memory.replacePersonal(users[0]!.uid, m.id, 'topic-2', 0, {
        ...p,
        dependencyTopicIds: ['topic-1'],
      }),
    ]);
    expect(edits.filter((e) => e.status === 'fulfilled')).toHaveLength(1);
    expect(edits.filter((e) => e.status === 'rejected')).toHaveLength(1);
  });
  it('admits one winner in a personal revision race and supports correction/deletion', async () => {
    const m = await create(),
      p = emptyMemory().personal;
    const edits = await Promise.allSettled([
      memory.replacePersonal(users[0]!.uid, m.id, 'topic-1', 0, { ...p, notes: 'first' }),
      memory.replacePersonal(users[0]!.uid, m.id, 'topic-1', 0, { ...p, notes: 'second' }),
    ]);
    expect(edits.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const r = await request(app)
      .delete(`${base(m.id)}/topics/topic-1/personal`)
      .auth(users[0]!.token, authA())
      .send({ expectedRevision: 1 });
    expect(r.status).toBe(200);
    expect(r.body.data.personal.notes).toBe('');
    const history = await memory.history(users[0]!.uid, m.id);
    expect(JSON.stringify(history)).not.toContain('first');
    expect(history.events.some((e) => e.action === 'personal.cleared')).toBe(true);
  });
  it('requires verified curriculum capability, optimistic activation and immutable policy versions', async () => {
    const input = {
      expectedVersion: null,
      policy: { ...proposedPolicy, version: `memory-test-${Date.now()}` },
    };
    expect(
      (
        await request(app)
          .put('/api/v1/admin/mastery-policy')
          .auth(users[0]!.token, authA())
          .send(input)
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .put('/api/v1/admin/mastery-policy')
          .auth(users[3]!.token, authA())
          .send(input)
      ).status,
    ).toBe(403);
    for (const invalid of [
      { ...input.policy, weights: { objective: 50, practical: 30, revision: 30 } },
      { ...input.policy, weakThreshold: 59, componentThreshold: 50 },
    ]) {
      expect(
        (
          await request(app)
            .put('/api/v1/admin/mastery-policy')
            .auth(users[2]!.token, authA())
            .send({ ...input, policy: invalid })
        ).status,
      ).toBe(400);
    }
    expect(
      (await request(app).get('/api/v1/mastery-policy').auth(users[0]!.token, authA())).body.data
        .approved,
    ).toBe(false);
    const saved = await request(app)
      .put('/api/v1/admin/mastery-policy')
      .auth(users[2]!.token, authA())
      .send(input);
    expect(saved.status).toBe(200);
    expect(saved.body.data.approved).toBe(true);
    expect(
      (
        await request(app)
          .put('/api/v1/admin/mastery-policy')
          .auth(users[2]!.token, authA())
          .send(input)
      ).status,
    ).toBe(409);
    expect(
      (
        await request(app)
          .put('/api/v1/admin/mastery-policy')
          .auth(users[2]!.token, authA())
          .send({ ...input, expectedVersion: input.policy.version })
      ).status,
    ).toBe(409);
  });
  it('accepts only internal immutable graded receipts and preserves them through personal deletion', async () => {
    const m = await create(),
      uid = users[0]!.uid;
    const item = evidence('objective');
    const { recordedAt: _at, ...receipt } = item;
    void _at;
    const first = await memory.recordEvidence(uid, m.id, 'topic-1', receipt);
    expect((await memory.recordEvidence(uid, m.id, 'topic-1', receipt)).attempts).toBe(
      first.attempts,
    );
    await expect(
      memory.recordEvidence(uid, m.id, 'topic-1', { ...receipt, score: 0 }),
    ).rejects.toThrow('immutable');
    await expect(memory.recordEvidence(uid, m.id, 'absent', receipt)).rejects.toThrow('version');
    for (const kind of ['practical', 'revision'] as const) {
      const { recordedAt: _time, ...e } = evidence(kind);
      void _time;
      await memory.recordEvidence(uid, m.id, 'topic-1', e);
    }
    const states = await repository.states(uid, m.id);
    await memory.replacePersonal(uid, m.id, 'topic-1', states.get('topic-1')!.revision, {
      ...emptyMemory().personal,
      notes: 'Optional private note',
      confidence: 1,
    });
    const before = await memory.detail(uid, m.id, 'topic-1');
    expect(before.node.progress).toMatchObject({ state: 'mastered', score: 100 });
    const cleared = await request(app)
      .delete(`${base(m.id)}/topics/topic-1/personal`)
      .auth(users[0]!.token, authA())
      .send({ expectedRevision: before.state.revision });
    expect(cleared.status).toBe(200);
    const after = await memory.detail(uid, m.id, 'topic-1');
    expect(after.state.evidence).toEqual(before.state.evidence);
    expect(after.state.attempts).toBe(3);
    expect(after.node.progress.score).toBe(100);
    expect(
      (
        await request(app)
          .post(`${base(m.id)}/topics/topic-1/evidence`)
          .auth(users[0]!.token, authA())
          .send(receipt)
      ).status,
    ).toBe(404);
  });
  it('retains full graded receipts beyond the bounded scoring window and paginates histories', async () => {
    const m = await create(),
      uid = users[0]!.uid;
    const ref = db.collection('users').doc(uid).collection('memoryMaps').doc(m.id);
    const batch = db.batch();
    for (let i = 0; i < 105; i++)
      batch.create(ref.collection('history').doc(), {
        at: memoryNow.toISOString(),
        action: 'synthetic.fixture',
      });
    for (let i = 0; i < 105; i++)
      batch.create(
        ref.collection('topics').doc('topic-1').collection('evidence').doc(randomUUID()),
        { value: evidence('objective'), requestHash: 'synthetic' },
      );
    await batch.commit();
    const first = await memory.history(uid, m.id);
    expect(first.events).toHaveLength(100);
    expect(first.nextCursor).not.toBeNull();
    const next = await memory.history(uid, m.id, first.nextCursor!);
    expect(next.events).toHaveLength(6);
    expect(next.nextCursor).toBeNull();
    const page = await memory.evidence(uid, m.id, 'topic-1');
    expect(page.evidence).toHaveLength(100);
    expect((await memory.evidence(uid, m.id, 'topic-1', page.nextCursor!)).evidence).toHaveLength(
      5,
    );
    await expect(memory.history(uid, m.id, 'absent')).rejects.toThrow('cursor');
    await expect(memory.evidence(uid, m.id, 'topic-1', randomUUID())).rejects.toThrow('cursor');
    expect(
      (
        await request(app)
          .get(`${base(m.id)}/history?uid=other`)
          .auth(users[0]!.token, authA())
      ).status,
    ).toBe(400);
  });
  it('denies direct client memory, evidence and policy access even to the owner', async () => {
    const m = await create();
    for (const context of [
      rules.unauthenticatedContext(),
      rules.authenticatedContext(users[0]!.uid),
      rules.authenticatedContext(users[1]!.uid),
    ]) {
      for (const path of [
        `users/${users[0]!.uid}/memoryMaps/${m.id}`,
        `users/${users[0]!.uid}/memoryMaps/${m.id}/topics/topic-1`,
        'masteryPolicySettings/active',
      ]) {
        await assertFails(getDoc(doc(context.firestore(), path)));
        await assertFails(setDoc(doc(context.firestore(), path), { score: 100 }));
      }
    }
  });
  it('retains the complete trusted receipt archive while bounding the scoring window', async () => {
    const m = await create(),
      uid = users[0]!.uid;
    for (let i = 0; i < 53; i++) {
      const { recordedAt: _time, ...r } = evidence(
        (['objective', 'practical', 'revision'] as const)[i % 3]!,
      );
      void _time;
      await memory.recordEvidence(uid, m.id, 'topic-1', r);
    }
    const detail = await memory.detail(uid, m.id, 'topic-1');
    expect(detail.state.attempts).toBe(53);
    expect(detail.state.evidence).toHaveLength(50);
    expect((await memory.evidence(uid, m.id, 'topic-1')).evidence).toHaveLength(53);
    expect(
      (
        await request(app)
          .get(`${base(m.id)}/topics/topic-1/evidence`)
          .auth(users[0]!.token, authA())
      ).status,
    ).toBe(200);
    expect(
      (
        await request(app)
          .get(`${base(m.id)}/topics/absent/evidence`)
          .auth(users[0]!.token, authA())
      ).status,
    ).toBe(404);
  });
  it('stores bounded AI-labelled advice internally and rejects stale replies after optional deletion', async () => {
    const m = await create(),
      uid = users[0]!.uid;
    const advice = {
      sourceId: randomUUID(),
      text: 'Synthetic advice <script> is untrusted text',
      providerId: 'synthetic-provider',
      model: 'synthetic-model',
    };
    const saved = await memory.recordRecommendation(uid, m.id, 'topic-1', 0, advice);
    expect(saved.recommendations).toHaveLength(1);
    expect((await memory.recordRecommendation(uid, m.id, 'topic-1', 0, advice)).revision).toBe(
      saved.revision,
    );
    await expect(
      memory.recordRecommendation(uid, m.id, 'topic-1', 0, { ...advice, text: 'changed' }),
    ).rejects.toThrow('different content');
    await expect(memory.recordRecommendation(uid, m.id, 'absent', 0, advice)).rejects.toThrow(
      'version',
    );
    expect((await memory.detail(uid, m.id, 'topic-1')).aiRecommendations[0]).toContain(
      'Synthetic advice',
    );
    expect((await memory.detail(uid, m.id, 'topic-1')).node.progress.score).toBeNull();
    const cleared = await memory.clearPersonal(uid, m.id, 'topic-1', saved.revision);
    expect(cleared.recommendations).toEqual([]);
    await expect(memory.recordRecommendation(uid, m.id, 'topic-1', 0, advice)).rejects.toThrow(
      'changed',
    );
    await expect(
      repository.recordRecommendation(uid, randomUUID(), 'topic-1', 0, advice),
    ).rejects.toThrow('not found');
    await expect(
      repository.recordEvidence(uid, randomUUID(), 'topic-1', {
        sourceId: randomUUID(),
        kind: 'objective',
        score: 100,
        misconceptions: [],
        mistakes: [],
        gradingPolicyVersion: 'v1',
      }),
    ).rejects.toThrow('not found');
    expect(
      (
        await request(app)
          .put(`${base(m.id)}/topics/topic-1/personal`)
          .auth(users[0]!.token, authA())
          .send({
            expectedRevision: cleared.revision,
            personal: emptyMemory().personal,
            recommendations: [advice],
          })
      ).status,
    ).toBe(400);
  });
  it('returns saved prerequisites/related details, permits correction and rejects cross-owner deletion', async () => {
    const m = await create(),
      uid = users[0]!.uid,
      p = {
        ...emptyMemory().personal,
        relatedTopicIds: ['topic-2'],
        dependencyTopicIds: ['topic-3'],
      };
    await memory.replacePersonal(uid, m.id, 'topic-1', 0, p);
    const d = await memory.detail(uid, m.id, 'topic-1');
    expect(d.prerequisites.map((n) => n.id)).toContain('topic-3');
    expect(d.related.map((n) => n.id)).toContain('topic-2');
    expect((await memory.detail(uid, m.id, 'topic-2')).related.map((n) => n.id)).toContain(
      'topic-1',
    );
    expect(
      (
        await request(app)
          .delete(`${base(m.id)}/topics/topic-1/personal`)
          .auth(users[1]!.token, authA())
          .send({ expectedRevision: 0 })
      ).status,
    ).toBe(404);
    expect(
      (
        await request(app)
          .put(`${base(m.id)}/topics/topic-1/personal`)
          .auth(users[0]!.token, authA())
          .send({ expectedRevision: 1, personal: { ...p, notes: 'corrected' } })
      ).status,
    ).toBe(200);
  });
  it('enforces saved-map quota, corrupt-counter failure and bounded document size', async () => {
    const uid = `memory-quota-${randomUUID()}`,
      quota = db.collection('users').doc(uid).collection('private').doc('memoryMapQuota');
    await quota.set({ count: 19 });
    const result = await Promise.allSettled([
      memory.create(uid, randomUUID(), memoryMap()),
      memory.create(uid, randomUUID(), memoryMap()),
    ]);
    // Service DTOs are strictly validated at the HTTP boundary; direct test input keeps metadata absent.
    expect(result.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    await quota.set({ count: 'corrupt' });
    await expect(repository.create(uid, memoryMap())).rejects.toThrow('temporarily');
    const m = await create();
    const large = emptyMemory().personal;
    large.notes = 'x'.repeat(610000);
    await expect(
      repository.replacePersonal(users[0]!.uid, m.id, 'topic-1', 0, large, () => {}),
    ).rejects.toThrow();
    expect(
      (await request(app).get(base(m.id)).auth(users[0]!.token, authA())).body.data.nodes.length,
    ).toBeGreaterThan(0);
  });
  it('corrects optional map titles with revision checks while keeping curriculum/evidence immutable', async () => {
    const m = await create(),
      uid = users[0]!.uid;
    const rename = await request(app)
      .patch(base(m.id))
      .auth(users[0]!.token, authA())
      .send({ expectedRevision: 0, title: 'My learning memory' });
    expect(rename.status).toBe(200);
    expect(rename.body.data.revision).toBe(1);
    expect(
      (
        await request(app)
          .patch(base(m.id))
          .auth(users[0]!.token, authA())
          .send({ expectedRevision: 0, title: 'stale' })
      ).status,
    ).toBe(409);
    expect(
      (
        await request(app)
          .patch(base(m.id))
          .auth(users[1]!.token, authA())
          .send({ expectedRevision: 0, title: 'other' })
      ).status,
    ).toBe(404);
    expect(
      (
        await request(app)
          .patch(base(m.id))
          .auth(users[0]!.token, authA())
          .send({ expectedRevision: 1, title: 'bad', curriculum: { id: 'other', version: 'v1' } })
      ).status,
    ).toBe(400);
    expect((await memory.get(uid, m.id)).map.curriculum).toEqual(m.curriculum);
  });
});
