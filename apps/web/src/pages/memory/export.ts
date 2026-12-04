import type { MemoryView } from '@competencyprep/contracts';

const escape = (s: string) =>
  Array.from(s, (c) => {
    const n = c.codePointAt(0)!;
    return n === 9 ||
      n === 10 ||
      n === 13 ||
      (n >= 32 && n <= 0xd7ff) ||
      (n >= 0xe000 && n <= 0xfffd) ||
      (n >= 0x10000 && n <= 0x10ffff)
      ? c
      : '�';
  })
    .join('')
    .replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!,
    );
export function memorySvg(view: MemoryView) {
  const courses = [...new Set(view.nodes.map((n) => n.courseId))],
    width = Math.max(1100, courses.length * 360 + 60);
  const rows = new Map<string, number>();
  const layout = view.nodes.map((n) => {
    const lines = n.name.match(/.{1,34}(?:\s|$)|\S{1,34}/gu) ?? [''];
    const x = 30 + courses.indexOf(n.courseId) * 360 + (n.kind === 'subtopic' ? 15 : 0),
      y = rows.get(n.courseId) ?? 140,
      height = 75 + lines.length * 20;
    rows.set(n.courseId, y + height + 35);
    return { n, x, y, height, lines };
  });
  const positions = new Map(layout.map((l) => [l.n.id, l])),
    height = Math.max(280, ...rows.values()) + 40;
  const colors = {
    'not-started': '#64748b',
    learning: '#2563eb',
    'needs-practice': '#ea580c',
    mastered: '#16a34a',
    weak: '#dc2626',
    'revision-due': '#9333ea',
  };
  const links = view.edges
    .map((e) => {
      const a = positions.get(e.source),
        b = positions.get(e.target);
      if (!a || !b) return '';
      return `<path d="M${a.x + 145},${a.y + a.height} L${b.x + 145},${b.y}" fill="none" stroke="#94a3b8" stroke-width="2"${e.origin === 'application' ? ' stroke-dasharray="5 5"' : ''}><title>${escape(e.kind + ': ' + e.explanation)}</title></path>`;
    })
    .join('');
  const boxes = layout
    .map(
      ({ n, x, y, height, lines }) =>
        `<g><title>${escape(n.name + '; ' + n.description)}</title><rect x="${x}" y="${y}" width="310" height="${height}" rx="10" fill="white" stroke="${colors[n.progress.state]}" stroke-width="3"/>${lines.map((l, i) => `<text x="${x + 12}" y="${y + 24 + i * 20}">${escape(l)}</text>`).join('')}<text x="${x + 12}" y="${y + height - 39}" font-size="13">${escape(n.kind + ' | ' + n.progress.state)}</text><text x="${x + 12}" y="${y + height - 18}" font-size="13">${escape('Mastery: ' + (n.progress.score ?? 'insufficient evidence'))}</text></g>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><title>${escape(view.map.title)}</title><rect width="100%" height="100%" fill="white"/><g fill="#17233d" font-family="Arial, sans-serif" font-size="16"><text x="30" y="30">${escape(view.map.title)}</text><text x="30" y="57">${escape(view.map.curriculum.id + ' / ' + view.map.curriculum.version + ' | Policy ' + view.policy.policy.version + ' (' + (view.policy.approved ? 'approved' : 'pending approval') + ')')}</text><text x="30" y="84">${view.nodes.length} nodes. Retention is an estimate; study/confidence are self-reported. Subtopics inherit parent evidence.</text>${links}${boxes}</g></svg>`;
}
export function exportMemory(view: MemoryView, format: 'json' | 'svg') {
  const url = URL.createObjectURL(
    new Blob([format === 'json' ? JSON.stringify(view, null, 2) : memorySvg(view)], {
      type: format === 'json' ? 'application/json' : 'image/svg+xml',
    }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = `memory-map-${view.map.id}.${format}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
