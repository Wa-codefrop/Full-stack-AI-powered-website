import { randomUUID } from 'node:crypto';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { memoryRepository } from '../../apps/api/src/memory/repository.js';
import { memoryService } from '../../apps/api/src/memory/service.js';
import { curriculumCatalogue } from '../../apps/api/src/learning/catalogue.js';
import { nsctCurriculum } from '../../apps/api/src/learning/curricula.js';
import { proposedPolicy, emptyMemory } from '../../apps/api/src/memory/progress.js';

/** Synthetic trusted-service fixtures only; never enable a student grading endpoint. */
export async function seedMemoryBrowserEvidence(email: string, mapId: string) {
  if (!/^memory-browser-\d+@example\.test$/.test(email))
    throw new Error('Use only the fresh synthetic browser account.');
  if (
    process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8280' ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9299'
  )
    throw new Error('Memory browser fixtures require the isolated QA emulators.');
  process.env.METADATA_SERVER_DETECTION = 'none';
  const app =
    getApps().find((a) => a.name === 'memory-browser-fixtures') ??
    initializeApp({ projectId: 'demo-competencyprep' }, 'memory-browser-fixtures');
  const db = getFirestore(app),
    uid = (await getAuth(app).getUserByEmail(email)).uid;
  const repository = memoryRepository(db),
    catalogue = curriculumCatalogue(db),
    memory = memoryService(repository, catalogue);
  if (!(await repository.policy()).approved)
    await repository.publishPolicy(
      {
        uid: 'synthetic-qa-editor',
        email: null,
        emailVerified: true,
        displayName: 'Synthetic fixture editor',
        authTime: 0,
        capabilities: ['curriculum:publish'],
      },
      { ...proposedPolicy, version: 'synthetic-browser-v1' },
      null,
    );
  const topics = nsctCurriculum.courses[0]!.topics.slice(0, 6);
  await memory.replacePersonal(uid, mapId, topics[1]!.id, 0, {
    ...emptyMemory().personal,
    currentlyLearning: true,
  });
  async function grade(
    index: number,
    kind: 'objective' | 'practical' | 'revision',
    score: number,
    past = false,
  ) {
    const clock = () => new Date(Date.now() - (past ? 8 * 86400000 : 0));
    await memoryService(memoryRepository(db, clock), catalogue, clock).recordEvidence(
      uid,
      mapId,
      topics[index]!.id,
      {
        sourceId: randomUUID(),
        kind,
        score,
        misconceptions: [],
        mistakes: [],
        gradingPolicyVersion: 'synthetic-browser-grade-v1',
      },
    );
  }
  await grade(2, 'objective', 100);
  await grade(4, 'objective', 20);
  for (const kind of ['objective', 'practical', 'revision'] as const) {
    await grade(3, kind, 100);
    await grade(5, kind, 100, true);
  }
  await memory.recordRecommendation(uid, mapId, topics[3]!.id, 3, {
    sourceId: randomUUID(),
    text: 'Synthetic saved practice advice',
    providerId: 'synthetic-provider',
    model: 'synthetic-model',
  });
  return topics.map((t) => ({ id: t.id, name: t.name }));
}
