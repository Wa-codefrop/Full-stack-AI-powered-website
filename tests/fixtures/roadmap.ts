import { randomUUID } from 'node:crypto';
import {
  roadmapCreateSchema,
  type RoadmapCreate,
  type RoadmapTask,
} from '../../packages/contracts/src/roadmap.js';

export function plan(overrides: Partial<RoadmapCreate> = {}): RoadmapCreate {
  return roadmapCreateSchema.parse({
    title: 'Computing study goal',
    objective: 'Prepare at a sustainable pace',
    mode: 'manual',
    settings: {
      startDate: '2028-02-28',
      targetDate: '2028-03-05',
      timeZone: 'Asia/Karachi',
      dailyMinutes: 60,
      studyDays: [0, 1, 2, 3, 4, 5, 6],
      restDays: [],
      restDates: [],
      dayBudgets: [],
      commitments: [],
    },
    customTasks: [
      {
        id: randomUUID(),
        title: 'Read foundations',
        subject: 'Foundations',
        subtopics: [],
        minutes: 60,
        kind: 'study',
        prerequisiteIds: [],
      },
    ],
    excludedTopicIds: [],
    acknowledgeSourceExclusions: false,
    priorityCourseIds: [],
    weakCourseIds: [],
    strongCourseIds: [],
    knownPrerequisiteCourseIds: [],
    reviewedExternalPrerequisites: [],
    topicMinutes: [],
    revisionMinutes: 0,
    mockMinutes: 0,
    includePromptPractice: false,
    aiConsent: false,
    ...overrides,
  });
}
export function task(id: string, overrides: Partial<RoadmapTask> = {}): RoadmapTask {
  return {
    id,
    title: id,
    subject: 'Foundations',
    courseId: 'foundations',
    topicId: null,
    sourceRequired: false,
    origin: 'manual',
    subtopics: [],
    kind: 'study',
    minutes: 60,
    prerequisiteIds: [],
    prerequisiteCourseIds: [],
    windowStart: '2028-02-28',
    deadline: '2028-03-05',
    priority: 10,
    status: 'todo',
    completedAt: null,
    allocations: [],
    ...overrides,
  };
}
