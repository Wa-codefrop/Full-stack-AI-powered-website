import { createHash } from 'node:crypto';
import type { Curriculum, RoadmapCreate, RoadmapTask } from '@competencyprep/contracts';
import { ApiError } from '../domain.js';
import { addDays, civilDays } from './calendar.js';

export function compileTasks(input: RoadmapCreate, curriculum?: Curriculum): RoadmapTask[] {
  if (input.mode === 'template' && curriculum?.id !== 'hec-nsct-legacy')
    throw new ApiError(
      400,
      'TEMPLATE_PROFILE',
      'The historical 53-day allocation applies only to the legacy curriculum, not the current NSCT framework.',
    );
  if (curriculum?.courses.some((c) => c.programme) && !input.programme)
    throw new ApiError(400, 'PROGRAMME_REQUIRED', 'Choose a programme for this curriculum.');
  const courses =
    curriculum?.courses.filter((c) => !c.programme || c.programme === input.programme) ?? [];
  const courseIds = new Set(courses.map((c) => c.id)),
    topicIds = new Set(courses.flatMap((c) => c.topics.map((t) => t.id)));
  if (
    [
      ...input.priorityCourseIds,
      ...input.weakCourseIds,
      ...input.strongCourseIds,
      ...input.knownPrerequisiteCourseIds,
    ].some((id) => !courseIds.has(id)) ||
    [...input.excludedTopicIds, ...input.topicMinutes.map((t) => t.topicId)].some(
      (id) => !topicIds.has(id),
    )
  )
    throw new ApiError(
      400,
      'UNKNOWN_CURRICULUM_ITEM',
      'Choose courses and topics from the selected curriculum and programme.',
    );
  const external = [...new Set(courses.flatMap((c) => c.externalPrerequisites))];
  if (external.some((p) => !input.reviewedExternalPrerequisites.includes(p)))
    throw new ApiError(
      400,
      'EXTERNAL_PREREQUISITES',
      'Review the external prerequisites in the curriculum and acknowledge them before planning.',
    );
  const tasks: RoadmapTask[] = [];
  const common = { completedAt: null, allocations: [], status: 'todo' as const };
  const spans = [0, 9, 14, 19, 24, 29, 34, 39, 44, 47, 50, 53];
  const templateCourses = [...courses].sort((a, b) => a.id.localeCompare(b.id));
  for (const c of courses) {
    const templateIndex = templateCourses.findIndex((v) => v.id === c.id);
    const length = civilDays(input.settings.startDate, input.settings.targetDate) + 1;
    const start =
      input.mode === 'template'
        ? addDays(input.settings.startDate, Math.floor((length * spans[templateIndex]!) / 53))
        : input.settings.startDate;
    const deadline =
      input.mode === 'template'
        ? addDays(
            input.settings.startDate,
            Math.max(0, Math.floor((length * spans[templateIndex + 1]!) / 53) - 1),
          )
        : input.settings.targetDate;
    for (const topic of c.topics) {
      const override = input.topicMinutes.find((v) => v.topicId === topic.id);
      const sourceMinutes = override?.minutes ?? topic.estimatedMinutes;
      const difficultyFactor =
        !override && topic.estimateOrigin === 'application-default'
          ? topic.difficulty === 'advanced'
            ? 1.5
            : topic.difficulty === 'introductory'
              ? 0.8
              : 1
          : 1;
      const personalFactor = input.weakCourseIds.includes(c.id)
        ? 1.5
        : input.strongCourseIds.includes(c.id)
          ? 0.8
          : 1;
      tasks.push({
        ...common,
        id: topic.id,
        topicId: topic.id,
        title: topic.name,
        subject: c.name,
        courseId: c.id,
        sourceRequired: topic.sourceRequired,
        origin: 'source',
        subtopics: topic.subtopics,
        kind: 'study',
        minutes: Math.max(5, Math.ceil(sourceMinutes * personalFactor * difficultyFactor)),
        prerequisiteIds: topic.prerequisiteTopicIds,
        prerequisiteCourseIds: c.prerequisiteCourseIds,
        windowStart: start,
        deadline,
        priority:
          (c.weight.numerator / c.weight.denominator) *
            (input.priorityCourseIds.includes(c.id) ? 2 : 1) *
            (input.weakCourseIds.includes(c.id) ? 1.5 : 1) +
          (topic.difficulty === 'advanced' ? 1 : 0),
        status: input.excludedTopicIds.includes(topic.id) ? 'excluded' : 'todo',
      });
    }
  }
  for (const t of input.customTasks)
    tasks.push({
      ...common,
      id: `manual-${t.id}`,
      title: t.title,
      subject: t.subject,
      courseId: `custom-${createHash('sha256').update(t.subject).digest('hex').slice(0, 16)}`,
      topicId: null,
      sourceRequired: false,
      origin: 'manual',
      subtopics: t.subtopics,
      kind: t.kind,
      minutes: t.minutes,
      prerequisiteIds: t.prerequisiteIds.map((id) => `manual-${id}`),
      prerequisiteCourseIds: [],
      windowStart:
        t.earliestDate && t.earliestDate > input.settings.startDate
          ? t.earliestDate
          : input.settings.startDate,
      deadline: t.deadline ?? input.settings.targetDate,
      priority: 10,
    });
  const add = (id: string, title: string, kind: RoadmapTask['kind'], duration: number) =>
    tasks.push({
      ...common,
      id,
      title,
      subject: 'Review and practice',
      courseId: 'application-practice',
      topicId: null,
      sourceRequired: false,
      origin: 'application',
      subtopics: [],
      kind,
      minutes: duration,
      prerequisiteIds: [],
      prerequisiteCourseIds: [],
      windowStart:
        input.mode === 'template'
          ? addDays(
              input.settings.startDate,
              Math.floor(
                ((civilDays(input.settings.startDate, input.settings.targetDate) + 1) * 50) / 53,
              ),
            )
          : input.settings.startDate,
      deadline: input.settings.targetDate,
      priority: 0,
    });
  if (input.revisionMinutes)
    add(
      'application-revision',
      'Review your study notes and revisit weak topics',
      'revision',
      input.revisionMinutes,
    );
  if (input.mockMinutes)
    add(
      'application-mock',
      'Reserved mock practice session (assessment engine separate)',
      'mock',
      input.mockMinutes,
    );
  if (input.mode === 'template')
    add('application-placement', 'Reserved placement preparation session', 'placement', 60);
  if (input.includePromptPractice && curriculum?.id === 'nsct-2027')
    add(
      'application-prompt',
      'Part B prompt-writing practice and self-review (not graded)',
      'prompt',
      30,
    );
  if (!tasks.length)
    throw new ApiError(400, 'EMPTY_ROADMAP', 'Include at least one study or practice task.');
  return tasks;
}
