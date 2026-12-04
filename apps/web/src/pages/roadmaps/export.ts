import type { Roadmap } from '@competencyprep/contracts';

const xml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!,
  );
export function roadmapSvg(roadmap: Roadmap): string {
  const lines = [
    roadmap.input.title,
    roadmap.input.objective,
    `${roadmap.input.settings.startDate} to ${roadmap.input.settings.targetDate} | ${roadmap.input.settings.timeZone}`,
    `Study completion is self-reported, not mastery. ${roadmap.result.remainingMinutes} minutes unscheduled.`,
    ...roadmap.result.warnings,
    '',
  ];
  for (const t of roadmap.tasks) {
    lines.push(
      `${t.status.toUpperCase()} | ${t.subject} | ${t.title}`,
      `${t.minutes} estimated minutes | ${t.allocations.map((a) => `${a.date}: ${a.minutes} min`).join('; ') || 'No scheduled allocation'} | Deadline ${t.deadline}`,
      ...t.subtopics.map((s) => `  - ${s}`),
      '',
    );
  }
  const wrapped = lines.flatMap((line) => line.match(/.{1,110}(?:\s|$)|\S{1,110}/gu) ?? ['']);
  const height = 70 + wrapped.length * 23;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="${height}" viewBox="0 0 1280 ${height}"><title>${xml(roadmap.input.title)}</title><rect width="100%" height="100%" fill="white"/><g fill="#17233d" font-family="Arial, sans-serif" font-size="16">${wrapped.map((s, i) => `<text x="36" y="${45 + i * 23}">${xml(s)}</text>`).join('')}</g></svg>`;
}
export function downloadRoadmapImage(roadmap: Roadmap) {
  const url = URL.createObjectURL(
    new Blob([roadmapSvg(roadmap)], { type: 'image/svg+xml;charset=utf-8' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = `${roadmap.input.title.replace(/[^a-z0-9-]/gi, '-').slice(0, 80) || 'study-roadmap'}.svg`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
