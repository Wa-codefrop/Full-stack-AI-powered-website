import { randomUUID } from 'node:crypto';
import type {
  Curriculum,
  MemoryMap,
  MemoryEvidence,
  MemoryState,
} from '../../packages/contracts/src/index.js';
import { nsctCurriculum } from '../../apps/api/src/learning/curricula.js';
import { emptyMemory } from '../../apps/api/src/memory/progress.js';

export const memoryNow = new Date('2026-12-04T12:00:00Z');
export function memoryCurriculum(): Curriculum {
  const course = structuredClone(nsctCurriculum.courses[0]!);
  course.id = 'foundations';
  course.name = 'Synthetic foundations';
  course.programme = null;
  course.prerequisiteCourseIds = [];
  course.externalPrerequisites = [];
  course.topics = course.topics.slice(0, 3).map((t, i) => ({
    ...t,
    id: `topic-${i + 1}`,
    name: `Synthetic topic ${i + 1}`,
    prerequisiteTopicIds: [],
    subtopics: i === 0 ? ['Source subtopic'] : [],
  }));
  return { ...nsctCurriculum, id: 'synthetic-memory', version: 'v1', courses: [course] };
}
export function memoryMap(): MemoryMap {
  return {
    id: randomUUID(),
    revision: 0,
    title: 'Synthetic memory',
    curriculum: { id: 'synthetic-memory', version: 'v1' },
    programme: null,
    timeZone: 'Asia/Karachi',
    createdAt: memoryNow.toISOString(),
  };
}
export function evidence(
  kind: MemoryEvidence['kind'],
  score = 100,
  extra: Partial<MemoryEvidence> = {},
): MemoryEvidence {
  return {
    sourceId: randomUUID(),
    kind,
    score,
    misconceptions: [],
    mistakes: [],
    gradingPolicyVersion: 'synthetic-grade-v1',
    recordedAt: memoryNow.toISOString(),
    ...extra,
  };
}
export function assessed(): MemoryState {
  return {
    ...emptyMemory(),
    attempts: 3,
    evidence: [evidence('objective'), evidence('practical'), evidence('revision')],
  };
}
