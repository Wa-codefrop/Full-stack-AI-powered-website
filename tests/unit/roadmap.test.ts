import { describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  roadmapCreateSchema,
  roadmapSchema,
  roadmapSettingsSchema,
} from '../../packages/contracts/src/roadmap.js';
import { compileTasks } from '../../apps/api/src/roadmaps/compiler.js';
import { scheduleTasks } from '../../apps/api/src/roadmaps/scheduler.js';
import {
  addDays,
  calendarCapacity,
  civilDays,
  todayInZone,
} from '../../apps/api/src/roadmaps/calendar.js';
import { nsctCurriculum } from '../../apps/api/src/learning/curricula.js';
import { legacyCurriculum } from '../../apps/api/src/learning/legacy.js';
import { plan, task } from '../fixtures/roadmap.js';

describe('civil-calendar scheduling and explicit capacity limits', () => {
  it('keeps leap days and local calendar dates across both DST transitions', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(civilDays('2028-02-28', '2028-03-01')).toBe(2);
    expect(todayInZone(new Date('2028-03-12T04:30:00Z'), 'America/New_York')).toBe('2028-03-11');
    expect(todayInZone(new Date('2028-03-12T07:30:00Z'), 'America/New_York')).toBe('2028-03-12');
    for (const [start, end] of [
      ['2028-03-11', '2028-03-13'],
      ['2028-11-04', '2028-11-06'],
    ]) {
      const settings = {
        ...plan().settings,
        startDate: start!,
        targetDate: end!,
        timeZone: 'America/New_York',
      };
      expect(calendarCapacity(settings).map((d) => d.minutes)).toEqual([60, 60, 60]);
    }
  });
  it('uses weekday-specific budgets, weekly rest, date rest and overlapping commitments without negative capacity', () => {
    const settings = plan().settings;
    settings.studyDays = [1, 2, 3, 4, 5];
    settings.restDays = [0, 6];
    settings.restDates = ['2028-03-01'];
    settings.dayBudgets = [{ day: 2, minutes: 120 }];
    settings.commitments = [
      { id: randomUUID(), date: '2028-02-29', title: 'Class', kind: 'assignment', minutes: 30 },
      { id: randomUUID(), date: '2028-02-29', title: 'Travel', kind: 'personal', minutes: 15 },
      { id: randomUUID(), date: '2028-03-02', title: 'Exam', kind: 'examination', minutes: 720 },
    ];
    expect(calendarCapacity(settings).map((d) => d.minutes)).toEqual([60, 75, 0, 0, 60, 0, 0]);
  });
  it('is deterministic and respects DAG order, topic order overrides, weight and same-day sequence', () => {
    const settings = { ...plan().settings, dailyMinutes: 180 };
    const tasks = [
      task('a', { courseId: 'prerequisite', priority: 1 }),
      task('b', { courseId: 'dependent', prerequisiteCourseIds: ['prerequisite'], priority: 100 }),
      task('c', { courseId: 'other', priority: 20 }),
    ];
    const a = scheduleTasks(tasks, settings),
      b = scheduleTasks(tasks, settings);
    expect(a).toEqual(b);
    expect(a.result.feasible).toBe(true);
    expect(a.tasks.find((t) => t.id === 'c')!.allocations[0]!.sequence).toBe(0);
    expect(a.tasks.find((t) => t.id === 'a')!.allocations[0]!.sequence).toBe(1);
    expect(a.tasks.find((t) => t.id === 'b')!.allocations[0]!.sequence).toBe(2);
    expect(
      scheduleTasks(tasks, settings, { preferredTaskOrder: ['a'] }).tasks[0]!.allocations[0]!
        .sequence,
    ).toBe(0);
    expect(tasks.every((t) => !t.allocations.length)).toBe(true);
  });
  it('splits work across days, carries unfinished minutes, and does not schedule dependents after a partial prerequisite', () => {
    const settings = { ...plan().settings, targetDate: '2028-02-29', dailyMinutes: 30 };
    const result = scheduleTasks(
      [task('a', { minutes: 90 }), task('b', { minutes: 30, prerequisiteIds: ['a'] })],
      settings,
    );
    expect(result.tasks[0]!.allocations.map((a) => a.minutes)).toEqual([30, 30]);
    expect(result.result).toMatchObject({
      feasible: false,
      requiredMinutes: 120,
      availableMinutes: 60,
      scheduledMinutes: 60,
      remainingMinutes: 60,
    });
    expect(result.result.unscheduled).toEqual([
      { taskId: 'a', minutes: 30, reason: 'capacity' },
      { taskId: 'b', minutes: 30, reason: 'prerequisite' },
    ]);
    expect(result.result.alternatives.join(' ')).toContain('Extend the target date');
  });
  it('honours per-task windows/deadlines and reports that the current constraints/order cannot fit the work', () => {
    const settings = plan().settings;
    const result = scheduleTasks(
      [
        task('late', { windowStart: '2028-03-02', deadline: '2028-03-02', minutes: 90 }),
        task('early', { deadline: '2028-02-28', minutes: 90 }),
      ],
      settings,
    );
    expect(result.result.unscheduled.every((t) => t.reason === 'deadline')).toBe(true);
    expect(result.tasks[0]!.allocations[0]!.date).toBe('2028-03-02');
    expect(result.tasks[1]!.allocations[0]!.date).toBe('2028-02-28');
  });
  it('retains excluded source topics and blocks their dependents instead of treating exclusion as mastery', () => {
    const r = scheduleTasks(
      [
        task('a', { sourceRequired: true, status: 'excluded' }),
        task('b', { prerequisiteIds: ['a'] }),
      ],
      plan().settings,
    );
    expect(r.tasks).toHaveLength(2);
    expect(r.result.unscheduled).toEqual([{ taskId: 'b', minutes: 60, reason: 'prerequisite' }]);
    expect(r.result.warnings.join(' ')).toContain('1 source topics');
  });
  it('preserves completed work/allocations and releases future slots when the work was already completed earlier', () => {
    const completed = task('a', {
      status: 'completed',
      completedAt: '2028-02-28T12:00:00Z',
      allocations: [{ date: '2028-03-01', minutes: 60, sequence: 4 }],
    });
    const r = scheduleTasks([completed, task('b', { prerequisiteIds: ['a'] })], plan().settings, {
      fromDate: '2028-02-29',
    });
    expect(r.tasks[0]).toEqual(completed);
    expect(r.tasks[1]!.allocations).toEqual([{ date: '2028-02-29', minutes: 60, sequence: 5 }]);
  });
  it('preserves old completed capacity if budgets shrink, and supports prior-knowledge course acknowledgment', () => {
    const complete = task('a', {
      status: 'completed',
      completedAt: '2028-02-28T12:00:00Z',
      allocations: [{ date: '2028-02-28', minutes: 60, sequence: 0 }],
    });
    const r = scheduleTasks([complete, task('b')], { ...plan().settings, dailyMinutes: 30 });
    expect(r.result.warnings[0]).toContain('history is preserved');
    expect(r.tasks[1]!.allocations[0]!.date).toBe('2028-02-29');
    const prior = scheduleTasks(
      [
        task('a', { courseId: 'foundation', status: 'excluded' }),
        task('b', { prerequisiteCourseIds: ['foundation'] }),
      ],
      plan().settings,
      { knownCourses: ['foundation'] },
    );
    expect(prior.result.feasible).toBe(true);
    const imported = task('old', { status: 'completed', completedAt: null, allocations: [] });
    expect(
      scheduleTasks([imported, task('next', { prerequisiteIds: ['old'] })], plan().settings).result
        .feasible,
    ).toBe(true);
  });
  it.each(['duplicate', 'missing-task', 'cycle', 'missing-course', 'unknown-order'])(
    'rejects invalid task graph/order: %s',
    (kind) => {
      const a = task('a'),
        b = task('b');
      if (kind === 'duplicate') b.id = 'a';
      if (kind === 'missing-task') a.prerequisiteIds = ['missing'];
      if (kind === 'cycle') {
        a.prerequisiteIds = ['b'];
        b.prerequisiteIds = ['a'];
      }
      if (kind === 'missing-course') a.prerequisiteCourseIds = ['missing'];
      expect(() =>
        scheduleTasks(
          [a, b],
          plan().settings,
          kind === 'unknown-order' ? { preferredTaskOrder: ['missing'] } : {},
        ),
      ).toThrow();
    },
  );
});
describe('source-aware/manual/template task compilation', () => {
  it('includes every topic for a programme, adds requested practice and applies explicit weak/strong/priority estimates', () => {
    const p = plan({
      mode: 'deterministic',
      curriculum: { id: nsctCurriculum.id, version: nsctCurriculum.version },
      programme: 'CS',
      customTasks: [],
      weakCourseIds: ['programming-fundamentals'],
      strongCourseIds: ['database-systems'],
      priorityCourseIds: ['programming-fundamentals'],
      revisionMinutes: 60,
      mockMinutes: 150,
      includePromptPractice: true,
      topicMinutes: [{ topicId: nsctCurriculum.courses[0]!.topics[0]!.id, minutes: 40 }],
    });
    p.settings.dailyMinutes = 720;
    p.settings.targetDate = '2028-06-01';
    const compiled = compileTasks(p, nsctCurriculum);
    expect(compiled.filter((t) => t.origin === 'source')).toHaveLength(
      nsctCurriculum.courses
        .filter((c) => !c.programme || c.programme === 'CS')
        .reduce((n, c) => n + c.topics.length, 0),
    );
    expect(compiled[0]!.minutes).toBe(60);
    expect(compiled.find((t) => t.courseId === 'database-systems')!.minutes).toBe(24);
    expect(compiled.find((t) => t.id === 'application-prompt')!.minutes).toBe(30);
    expect(compiled.filter((t) => t.origin === 'application').map((t) => t.kind)).toEqual([
      'revision',
      'mock',
      'prompt',
    ]);
    const full = scheduleTasks(compiled, p.settings);
    expect(full.result.feasible).toBe(true);
    expect(
      roadmapSchema.parse({
        id: randomUUID(),
        revision: 1,
        input: p,
        status: 'active',
        ...full,
        createdAt: '2028-02-28T00:00:00Z',
        updatedAt: '2028-02-28T00:00:00Z',
        aiAdvice: null,
      }).tasks.length,
    ).toBe(compiled.length);
  });
  it('retains all 149 historical topics and reproduces the optional 53-day subject windows without making it current NSCT', () => {
    expect(legacyCurriculum.courses.flatMap((c) => c.topics)).toHaveLength(149);
    expect(legacyCurriculum.courses.every((c) => !c.learningOutcomes.length)).toBe(true);
    const p = plan({
      mode: 'template',
      curriculum: { id: legacyCurriculum.id, version: legacyCurriculum.version },
      customTasks: [],
      settings: {
        ...plan().settings,
        startDate: '2026-12-01',
        targetDate: '2027-01-22',
        dailyMinutes: 180,
      },
      revisionMinutes: 180,
      mockMinutes: 150,
    });
    const tasks = compileTasks(p, legacyCurriculum);
    expect(tasks.find((t) => t.courseId === 'hec-area-01')).toMatchObject({
      windowStart: '2026-12-01',
      deadline: '2026-12-09',
    });
    expect(tasks.find((t) => t.courseId === 'hec-area-02')).toMatchObject({
      windowStart: '2026-12-10',
      deadline: '2026-12-14',
    });
    expect(tasks.find((t) => t.id === 'application-placement')!.windowStart).toBe('2027-01-20');
    expect(scheduleTasks(tasks, p.settings).result.feasible).toBe(true);
    p.settings.targetDate = '2027-02-01';
    expect(compileTasks(p, legacyCurriculum)[0]!.deadline).not.toBe('2026-12-09');
  });
  it('retains manual subjects/subtopics/milestones/deadlines and explicit source exclusions', () => {
    const p = plan(),
      first = p.customTasks[0]!;
    p.customTasks.push({
      ...first,
      id: randomUUID(),
      title: 'Milestone',
      kind: 'milestone',
      subtopics: ['Review'],
      deadline: '2028-03-01',
      prerequisiteIds: [first.id],
    });
    const tasks = compileTasks(p);
    expect(tasks[1]).toMatchObject({
      subject: 'Foundations',
      subtopics: ['Review'],
      deadline: '2028-03-01',
      prerequisiteIds: [`manual-${first.id}`],
    });
    const topic = nsctCurriculum.courses[0]!.topics[0]!.id;
    const source = plan({
      mode: 'deterministic',
      curriculum: { id: nsctCurriculum.id, version: nsctCurriculum.version },
      programme: 'CS',
      excludedTopicIds: [topic],
      acknowledgeSourceExclusions: true,
    });
    expect(compileTasks(source, nsctCurriculum).find((t) => t.id === topic)!.status).toBe(
      'excluded',
    );
  });
  it('supports a manual daily task with an earliest date and retains all generic source subtopics', () => {
    const p = plan();
    p.customTasks[0]!.earliestDate = '2028-03-02';
    p.customTasks[0]!.deadline = '2028-03-02';
    const result = scheduleTasks(compileTasks(p), p.settings);
    expect(result.tasks[0]!.allocations[0]!.date).toBe('2028-03-02');
    p.customTasks[0]!.earliestDate = '2028-03-10';
    expect(scheduleTasks(compileTasks(p), p.settings).result.unscheduled[0]!.reason).toBe(
      'deadline',
    );
    const c = structuredClone(nsctCurriculum);
    c.courses = [c.courses[0]!];
    c.courses[0]!.topics = [c.courses[0]!.topics[0]!];
    c.courses[0]!.topics[0]!.subtopics = Array.from({ length: 40 }, () => 'x'.repeat(500));
    const input = plan({
      mode: 'deterministic',
      curriculum: { id: c.id, version: c.version },
      customTasks: [],
    });
    const compiled = compileTasks(input, c);
    expect(compiled[0]!.subtopics).toHaveLength(40);
    expect(
      roadmapSchema.safeParse({
        id: randomUUID(),
        revision: 1,
        input,
        status: 'active',
        ...scheduleTasks(compiled, input.settings),
        createdAt: '2028-02-28T00:00:00Z',
        updatedAt: '2028-02-28T00:00:00Z',
        aiAdvice: null,
      }).success,
    ).toBe(true);
  });
  it('requires review of external prerequisites instead of inventing missing foundation content', () => {
    const p = plan({
      mode: 'deterministic',
      curriculum: { id: nsctCurriculum.id, version: nsctCurriculum.version },
      programme: 'DS',
    });
    expect(() => compileTasks(p, nsctCurriculum)).toThrow('external prerequisites');
    p.reviewedExternalPrerequisites = [
      ...new Set(
        nsctCurriculum.courses
          .filter((c) => !c.programme || c.programme === 'DS')
          .flatMap((c) => c.externalPrerequisites),
      ),
    ];
    expect(compileTasks(p, nsctCurriculum).length).toBeGreaterThan(0);
  });
  it.each(['template-current', 'programme-missing', 'unknown-course', 'unknown-topic', 'empty'])(
    'rejects invalid source choices: %s',
    (kind) => {
      const p = plan({
        mode: 'deterministic',
        curriculum: { id: nsctCurriculum.id, version: nsctCurriculum.version },
        programme: 'CS',
      });
      if (kind === 'template-current') p.mode = 'template';
      if (kind === 'programme-missing') delete p.programme;
      if (kind === 'unknown-course') p.weakCourseIds = ['not-selected'];
      if (kind === 'unknown-topic') p.excludedTopicIds = ['missing'];
      if (kind === 'empty') {
        delete p.curriculum;
        p.customTasks = [];
      }
      expect(() => compileTasks(p, kind === 'empty' ? undefined : nsctCurriculum)).toThrow();
    },
  );
});
describe('bounded roadmap request contracts', () => {
  it('applies supplied difficulty to app defaults, respects explicit estimates, and never silently caps weak-area time', () => {
    const c = structuredClone(nsctCurriculum);
    c.courses = [c.courses[0]!];
    c.courses[0]!.topics = c.courses[0]!.topics.slice(0, 3);
    const [advanced, intro, explicit] = c.courses[0]!.topics;
    advanced!.difficulty = 'advanced';
    intro!.difficulty = 'introductory';
    explicit!.difficulty = 'advanced';
    explicit!.estimateOrigin = 'administrator';
    const input = plan({
      mode: 'deterministic',
      curriculum: { id: c.id, version: c.version },
      customTasks: [],
    });
    expect(compileTasks(input, c).map((t) => t.minutes)).toEqual([45, 24, 30]);
    input.weakCourseIds = [c.courses[0]!.id];
    input.topicMinutes = [{ topicId: advanced!.id, minutes: 1440 }];
    expect(compileTasks(input, c)[0]!.minutes).toBe(2160);
    advanced!.estimatedMinutes = 1440;
    input.topicMinutes = [];
    expect(compileTasks(input, c)[0]!.minutes).toBe(3240);
    expect(roadmapCreateSchema.safeParse({ ...input, revisionMinutes: 1 }).success).toBe(false);
    expect(roadmapCreateSchema.safeParse({ ...input, mockMinutes: 4 }).success).toBe(false);
    expect(
      roadmapCreateSchema.safeParse({ ...input, mockMinutes: 5, revisionMinutes: 0 }).success,
    ).toBe(true);
  });
  it.each(['reversed', 'too-long', 'overlap', 'duplicate-day', 'duplicate-commitment'])(
    'rejects invalid availability: %s',
    (kind) => {
      const s = plan().settings;
      if (kind === 'reversed') s.targetDate = '2027-01-01';
      if (kind === 'too-long') s.targetDate = '2035-01-01';
      if (kind === 'overlap') s.restDays = [1];
      if (kind === 'duplicate-day')
        s.dayBudgets = [
          { day: 1, minutes: 30 },
          { day: 1, minutes: 40 },
        ];
      if (kind === 'duplicate-commitment') {
        const c = {
          id: randomUUID(),
          date: s.startDate,
          minutes: 30,
          title: 'Class',
          kind: 'personal' as const,
        };
        s.commitments = [c, c];
      }
      expect(roadmapSettingsSchema.safeParse(s).success).toBe(false);
    },
  );
  it.each([
    'curriculum',
    'manual-empty',
    'consent',
    'exclusion',
    'strength',
    'duplicate-task',
    'duplicate-estimate',
    'owner',
    'score',
  ])('rejects ambiguous or protected requests: %s', (kind) => {
    const p = plan() as unknown as Record<string, unknown>;
    if (kind === 'curriculum') p.mode = 'deterministic';
    if (kind === 'manual-empty') p.customTasks = [];
    if (kind === 'consent') p.mode = 'hybrid';
    if (kind === 'exclusion') p.excludedTopicIds = ['source-topic'];
    if (kind === 'strength') {
      p.weakCourseIds = ['a'];
      p.strongCourseIds = ['a'];
    }
    if (kind === 'duplicate-task')
      p.customTasks = [(p.customTasks as unknown[])[0], (p.customTasks as unknown[])[0]];
    if (kind === 'duplicate-estimate')
      p.topicMinutes = [
        { topicId: 'a', minutes: 30 },
        { topicId: 'a', minutes: 40 },
      ];
    if (kind === 'owner') p.uid = 'other';
    if (kind === 'score') p.mastery = 100;
    expect(roadmapCreateSchema.safeParse(p).success).toBe(false);
  });
});
