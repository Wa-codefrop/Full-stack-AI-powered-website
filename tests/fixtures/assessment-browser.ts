import { randomUUID } from 'node:crypto';
import { getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { loadConfig } from '../../apps/api/src/config.js';
import { firebaseServices } from '../../apps/api/src/firebase.js';
import { legacyCurriculum } from '../../apps/api/src/learning/legacy.js';
import { promptFixture } from './prompt-exam.js';
export async function seedAssessmentBrowser(email: string) {
  if (
    !/^assessment-browser-[a-z0-9-]+@example\.test$/.test(email) ||
    process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8280' ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9299'
  )
    throw new Error(
      'Assessment browser fixtures require fresh synthetic accounts on isolated QA emulators.',
    );
  const config = loadConfig({ ...process.env, APP_ENV: 'test' }),
    services = firebaseServices(config),
    auth = getAuth(getApp(config.FIREBASE_PROJECT_ID)),
    user = await auth.getUserByEmail(email),
    publisher = {
      uid: 'synthetic-m05-browser-publisher',
      email: null,
      emailVerified: true,
      displayName: 'Synthetic fixture publisher',
      authTime: 0,
      capabilities: ['assessment:publish', 'curriculum:publish'],
    },
    course = legacyCurriculum.courses[0]!,
    topic = course.topics[0]!,
    curriculum = { id: legacyCurriculum.id, version: legacyCurriculum.version },
    suffix = randomUUID(),
    rubric = {
      id: `browser-rubric-${suffix}`,
      version: 'v1',
      kind: 'practical' as const,
      criteria: [
        {
          id: 'reasoning',
          title: 'Reasoning with a boundary case',
          weight: 100,
          minimumLevel: 3,
          levels: [
            'No evidence',
            'Limited evidence',
            'Partial explanation',
            'Reasoned explanation',
            'Reasoned explanation with boundary case',
          ],
        },
      ],
    };
  await services.assessmentBanks.publishRubric(
    publisher,
    { curriculum, courseId: course.id, topicId: topic.id, rubric, reviewed: true },
    randomUUID(),
    randomUUID(),
  );
  const questions = [0, 1].map((i) => ({
      id: `browser-question-${suffix}-${i}`,
      version: 'v1',
      courseId: course.id,
      topicId: topic.id,
      kind: (i === 1 ? 'code-output' : 'single') as 'code-output' | 'single',
      prompt:
        i === 1
          ? `Synthetic code question ${suffix}: what is printed?\nclass Queue:\n    pass\nq = Queue()\nprint(type(q).__name__)`
          : `Synthetic browser question ${i + 1}: which data structure preserves arrival order? ${suffix}`,
      options: [
        { id: 'a', text: 'Stack' },
        { id: 'b', text: 'Queue' },
      ],
      maxMarks: 1,
      cognitiveLevel: 'Apply' as const,
      graduateAttribute: 'GA2' as const,
      provenance: 'authored-practice' as const,
    })),
    written = {
      id: `browser-written-${suffix}`,
      version: 'v1',
      courseId: course.id,
      topicId: topic.id,
      kind: 'practical' as const,
      prompt: `Explain a queue with an empty boundary case. Synthetic exercise ${suffix}.`,
      maxMarks: 1,
      cognitiveLevel: 'Apply' as const,
      graduateAttribute: 'GA2' as const,
      provenance: 'authored-practice' as const,
      rubric: { id: rubric.id, version: 'v1' },
    };
  for (const question of questions)
    await services.assessmentBanks.publishQuestion(
      publisher,
      {
        curriculum,
        question,
        key: ['b'],
        explanation:
          'A queue preserves arrival order; an empty queue must be handled before removing an item. PRIVATE_BROWSER_EXPLANATION',
        reviewed: true,
      },
      randomUUID(),
      randomUUID(),
    );
  await services.assessmentBanks.publishQuestion(
    publisher,
    { curriculum, question: written, reviewed: true },
    randomUUID(),
    randomUUID(),
  );
  const bank = {
    id: `browser-bank-${suffix}`,
    version: 'v1',
    curriculum,
    title: `Browser practice ${suffix}`,
    questions: [...questions, written].map((q) => ({ id: q.id, version: q.version })),
    reviewed: true,
  };
  await services.assessmentBanks.publishBank(publisher, bank, randomUUID(), randomUUID());
  const checkpoint = {
    id: `browser-checkpoint-${suffix}`,
    version: 'v1',
    curriculum,
    courseId: course.id,
    topicId: topic.id,
    bank: { id: bank.id, version: bank.version },
    objectiveQuestions: questions.map((q) => ({ id: q.id, version: q.version })),
    practicalQuestions: [{ id: written.id, version: written.version }],
    reviewed: true,
    durationMinutes: 1,
  };
  await services.checkpoints.publish(publisher, checkpoint, randomUUID(), randomUUID());
  const task = promptFixture().task;
  await services.promptExams.publish(publisher, task, randomUUID());
  const mapId = randomUUID();
  await services.memory.create(user.uid, mapId, {
    title: `Browser assessment memory ${suffix}`,
    curriculum,
    programme: null,
    timeZone: 'Asia/Karachi',
  });
  return { bank, checkpoint, task, mapId, uid: user.uid };
}
