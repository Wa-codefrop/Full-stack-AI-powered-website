import { afterAll, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { getApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { loadConfig } from '../../apps/api/src/config.js';
import { firebaseServices } from '../../apps/api/src/firebase.js';
import { assessmentAttemptService } from '../../apps/api/src/assessments/attempt-service.js';
import { attemptRepository } from '../../apps/api/src/assessments/attempt-repository.js';
import { assessmentBankRepository } from '../../apps/api/src/assessments/bank-repository.js';
import { legacyCurriculum } from '../../apps/api/src/learning/legacy.js';
import { attemptFixture } from '../fixtures/assessment-attempts.js';
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Use isolated emulators.');
const config = loadConfig({ ...process.env, APP_ENV: 'test' }),
  services = firebaseServices(config),
  db = getFirestore(getApp(config.FIREBASE_PROJECT_ID)),
  owners: string[] = [];
afterAll(async () => {
  for (const uid of owners) await db.recursiveDelete(db.collection('users').doc(uid));
});
function fixture() {
  const f = attemptFixture(),
    uid = `legacy-mock-${randomUUID()}`;
  owners.push(uid);
  f.snapshot.bank.curriculum = { id: legacyCurriculum.id, version: legacyCurriculum.version };
  f.snapshot.entries = legacyCurriculum.courses.flatMap((c) =>
    Array.from({ length: c.weight.numerator / c.weight.denominator + 1 }, (_, index) => {
      const entry = structuredClone(f.snapshot.entries[0]!);
      entry.publication.question = {
        ...entry.publication.question,
        id: `legacy-${randomUUID()}`,
        courseId: c.id,
        topicId: c.topics[0]!.id,
        prompt: `Synthetic reviewed legacy ${c.id} item ${index}: choose the assigned value.`,
      };
      return entry;
    }),
  );
  f.snapshot.rubrics = [];
  f.snapshot.bank.questions = f.snapshot.entries.map((e) => ({
    id: e.publication.question.id,
    version: e.publication.question.version,
  }));
  let clock = new Date('2026-12-07T10:00:00Z');
  const service = assessmentAttemptService(
      attemptRepository(db, () => clock),
      { ...assessmentBankRepository(db), loadForAttempt: async () => f.snapshot },
      services.catalogue,
    ),
    identity = {
      uid,
      email: 'synthetic@example.test',
      emailVerified: true,
      displayName: 'Synthetic legacy owner',
      authTime: 0,
      capabilities: [],
    };
  return {
    f,
    service,
    identity,
    input: {
      mode: 'legacy-weighted-mock',
      bank: { id: f.snapshot.bank.id, version: 'v1' },
      durationMinutes: 120,
    },
    setClock: (v: Date) => {
      clock = v;
    },
  };
}
it('persists all100 weighted objective items, keeps keys private, grades configured practice penalties and preserves owner history', async () => {
  const t = fixture(),
    body = { ...t.input, wrongAnswerPenaltyBps: 2500 },
    id = randomUUID(),
    created = await t.service.create(t.identity, body, id);
  expect(created.attempt.questions).toHaveLength(100);
  expect(created.attempt.result).toBeNull();
  expect(JSON.stringify(created.attempt)).not.toContain('"key"');
  for (const c of legacyCurriculum.courses)
    expect(created.attempt.questions.filter((q) => q.courseId === c.id)).toHaveLength(
      c.weight.numerator / c.weight.denominator,
    );
  const replay = await t.service.create(t.identity, body, id);
  expect(replay.created).toBe(false);
  expect(replay.attempt.startedAt).toBe(created.attempt.startedAt);
  await expect(t.service.get('foreign-owner', id)).rejects.toMatchObject({ status: 404 });
  const submitted = await t.service.change(
    t.identity.uid,
    id,
    'submit',
    {
      expectedRevision: 0,
      answers: created.attempt.questions.map((q) => ({
        questionId: q.id,
        selectedOptionIds: ['a'],
      })),
    },
    randomUUID(),
  );
  expect(submitted.result!.objective.percentage).toBe(-25);
  expect(submitted.result!.objective.incorrect).toBe(100);
  expect(submitted.result!.questions.every((q) => q.correctOptionIds?.includes('b'))).toBe(true);
  expect(submitted.result!.masteryAwarded).toBe(false);
  expect((await t.service.list(t.identity.uid, {})).items[0]!.mode).toBe('legacy-weighted-mock');
});
it('preserves omitted-penalty retries and materializes the original server deadline without accepting late100-question edits', async () => {
  const t = fixture(),
    id = randomUUID(),
    created = await t.service.create(t.identity, t.input, id);
  expect(created.attempt.wrongAnswerPenaltyBps).toBe(0);
  t.setClock(new Date(created.attempt.deadlineAt));
  await expect(
    t.service.change(
      t.identity.uid,
      id,
      'save',
      {
        expectedRevision: 0,
        answers: created.attempt.questions.map((q) => ({
          questionId: q.id,
          selectedOptionIds: ['b'],
        })),
      },
      randomUUID(),
    ),
  ).rejects.toMatchObject({ code: 'ATTEMPT_SUBMITTED' });
  const expired = await t.service.get(t.identity.uid, id);
  expect(expired.result!.objective.unanswered).toBe(100);
  expect(expired.result!.elapsedSeconds).toBe(7200);
  expect((await t.service.create(t.identity, t.input, id)).attempt.deadlineAt).toBe(
    created.attempt.deadlineAt,
  );
});
