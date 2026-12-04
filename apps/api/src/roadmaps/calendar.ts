import type { RoadmapSettings } from '@competencyprep/contracts';

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
}
export function civilDays(start: string, end: string): number {
  return Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000);
}
export function todayInZone(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  return ['year', 'month', 'day']
    .map((type) => parts.find((p) => p.type === type)!.value)
    .join('-');
}
export function calendarCapacity(settings: RoadmapSettings) {
  const days: { date: string; minutes: number }[] = [];
  const rest = new Set(settings.restDates);
  const commitments = new Map<string, number>();
  for (const c of settings.commitments)
    commitments.set(c.date, (commitments.get(c.date) ?? 0) + c.minutes);
  for (let date = settings.startDate; date <= settings.targetDate; date = addDays(date, 1)) {
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    const budget =
      settings.dayBudgets.find((d) => d.day === weekday)?.minutes ?? settings.dailyMinutes;
    const available =
      settings.studyDays.includes(weekday) &&
      !settings.restDays.includes(weekday) &&
      !rest.has(date);
    days.push({
      date,
      minutes: available ? Math.max(0, budget - (commitments.get(date) ?? 0)) : 0,
    });
  }
  return days;
}
