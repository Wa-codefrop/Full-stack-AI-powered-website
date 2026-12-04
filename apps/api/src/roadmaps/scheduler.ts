import type { RoadmapSettings, RoadmapTask, ScheduleResult } from '@competencyprep/contracts';
import { ApiError } from '../domain.js';
import { calendarCapacity, todayInZone } from './calendar.js';

export function scheduleTasks(
  input: RoadmapTask[],
  settings: RoadmapSettings,
  options: { fromDate?: string; preferredTaskOrder?: string[]; knownCourses?: string[] } = {},
): { tasks: RoadmapTask[]; result: ScheduleResult } {
  const tasks = structuredClone(input);
  const ids = new Set(tasks.map((t) => t.id));
  if (ids.size !== tasks.length || tasks.some((t) => t.prerequisiteIds.some((id) => !ids.has(id))))
    throw new ApiError(
      400,
      'INVALID_DEPENDENCIES',
      'Task prerequisites must exist and task IDs must be unique.',
    );
  const courseTasks = new Map<string, RoadmapTask[]>();
  for (const t of tasks) courseTasks.set(t.courseId, [...(courseTasks.get(t.courseId) ?? []), t]);
  const knownCourses = new Set(options.knownCourses ?? []);
  const dependencies = new Map(
    tasks.map((t) => [
      t.id,
      new Set([
        ...t.prerequisiteIds,
        ...t.prerequisiteCourseIds
          .filter((c) => !knownCourses.has(c))
          .flatMap((c) => courseTasks.get(c)?.map((p) => p.id) ?? ['missing-prerequisite']),
      ]),
    ]),
  );
  // Validate the full graph before scheduling, including excluded/previously completed nodes.
  const visited = new Set<string>();
  for (;;) {
    const ready = tasks.filter(
      (t) => !visited.has(t.id) && [...dependencies.get(t.id)!].every((id) => visited.has(id)),
    );
    if (!ready.length) break;
    ready.forEach((t) => visited.add(t.id));
  }
  if (visited.size !== tasks.length)
    throw new ApiError(
      400,
      'INVALID_DEPENDENCIES',
      'Task prerequisites must be present and acyclic.',
    );
  const days = calendarCapacity(settings);
  const warnings: string[] = [];
  const fromDate = options.fromDate ?? settings.startDate;
  for (const d of days) {
    if (d.date < fromDate) d.minutes = 0;
    const completedMinutes = tasks
      .filter((t) => t.status === 'completed')
      .flatMap((t) =>
        t.allocations.filter(
          (a) =>
            !t.completedAt || a.date <= todayInZone(new Date(t.completedAt), settings.timeZone),
        ),
      )
      .filter((a) => a.date === d.date)
      .reduce((sum, a) => sum + a.minutes, 0);
    if (completedMinutes > d.minutes && d.date >= fromDate && warnings.length < 98)
      warnings.push(
        `Completed work on ${d.date} exceeds the new budget; its history is preserved.`,
      );
    d.minutes = Math.max(0, d.minutes - completedMinutes);
  }
  const availableMinutes = days.reduce((sum, d) => sum + d.minutes, 0);
  const finished = new Map(
    tasks
      .filter((t) => t.status === 'completed')
      .map((t) => [
        t.id,
        t.completedAt
          ? todayInZone(new Date(t.completedAt), settings.timeZone)
          : (t.allocations.at(-1)?.date ?? settings.startDate),
      ]),
  );
  const remaining = new Set(
    tasks.filter((t) => !['completed', 'excluded'].includes(t.status)).map((t) => t.id),
  );
  const requiredMinutes = tasks
    .filter((t) => remaining.has(t.id))
    .reduce((sum, t) => sum + t.minutes, 0);
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const preferred = new Map((options.preferredTaskOrder ?? []).map((id, i) => [id, i]));
  if ([...preferred.keys()].some((id) => !ids.has(id)))
    throw new ApiError(400, 'UNKNOWN_TASK', 'Reordered tasks must belong to this roadmap.');
  const unscheduled: ScheduleResult['unscheduled'] = [];
  let scheduledMinutes = 0;
  let sequence =
    Math.max(
      -1,
      ...tasks
        .filter((t) => t.status === 'completed')
        .flatMap((t) => t.allocations.map((a) => a.sequence)),
    ) + 1;
  for (const t of tasks) if (remaining.has(t.id)) t.allocations = [];
  while (remaining.size) {
    const ready = [...remaining]
      .map((id) => byId.get(id)!)
      .filter((t) => [...dependencies.get(t.id)!].every((id) => finished.has(id)));
    ready.sort(
      (a, b) =>
        a.deadline.localeCompare(b.deadline) ||
        (preferred.get(a.id) ?? 100000) - (preferred.get(b.id) ?? 100000) ||
        b.priority - a.priority ||
        a.id.localeCompare(b.id),
    );
    const task = ready[0];
    if (!task) {
      for (const id of remaining)
        unscheduled.push({ taskId: id, minutes: byId.get(id)!.minutes, reason: 'prerequisite' });
      break;
    }
    let left = task.minutes;
    const prerequisiteEnd = [...dependencies.get(task.id)!].reduce(
      (date, id) => (finished.get(id)! > date ? finished.get(id)! : date),
      task.windowStart,
    );
    for (const day of days) {
      if (day.date < prerequisiteEnd || day.date > task.deadline || !day.minutes) continue;
      const minutes = Math.min(left, day.minutes);
      task.allocations.push({ date: day.date, minutes, sequence: sequence++ });
      day.minutes -= minutes;
      left -= minutes;
      scheduledMinutes += minutes;
      if (!left) break;
    }
    remaining.delete(task.id);
    if (left)
      unscheduled.push({
        taskId: task.id,
        minutes: left,
        reason:
          task.deadline < settings.targetDate ||
          task.windowStart > task.deadline ||
          task.windowStart > settings.targetDate
            ? 'deadline'
            : 'capacity',
      });
    else finished.set(task.id, task.allocations.at(-1)!.date);
  }
  const remainingMinutes = unscheduled.reduce((sum, t) => sum + t.minutes, 0);
  const excluded = tasks.filter((t) => t.status === 'excluded' && t.sourceRequired).length;
  if (excluded)
    warnings.push(
      `${excluded} source topics are explicitly excluded. This roadmap does not cover the full source curriculum.`,
    );
  if (unscheduled.some((t) => t.reason === 'prerequisite'))
    warnings.push(
      'Some tasks are blocked by unfinished or excluded prerequisites. Review the prerequisite work or your self-reported prior knowledge.',
    );
  return {
    tasks,
    result: {
      feasible: unscheduled.length === 0,
      requiredMinutes,
      availableMinutes,
      scheduledMinutes,
      remainingMinutes,
      unscheduled,
      warnings: warnings.slice(0, 100),
      alternatives: unscheduled.length
        ? [
            `${remainingMinutes} study minutes remain unscheduled under this order and these constraints.`,
            'Extend the target date, add study capacity, revise estimates after review, or change task order.',
            'Review missed/excluded prerequisite work. Completed work and source topics have not been removed.',
          ]
        : [],
    },
  };
}
