import { Fragment, type ReactNode } from 'react';
import { MathNotation } from './math.js';
import type { MentorReply } from '@competencyprep/contracts';

// Intentionally narrow Markdown: React text nodes only. No raw HTML, embeds or links.
function inline(text: string): ReactNode[] {
  return text
    .split(/(`[^`]+`|\*\*[^*]+\*\*|\$[^$]+\$)/g)
    .map((s, i) =>
      s.startsWith('`') ? (
        <code key={i}>{s.slice(1, -1)}</code>
      ) : s.startsWith('**') ? (
        <strong key={i}>{s.slice(2, -2)}</strong>
      ) : s.startsWith('$') ? (
        <MathNotation key={i} source={s.slice(1, -1)} />
      ) : (
        s
      ),
    );
}
export function MentorContent({ text }: { text: string }) {
  const lines = text.replace(/\r/g, '').split('\n'),
    blocks: ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.startsWith('```')) {
      const language = line.slice(3).trim().slice(0, 40),
        code: string[] = [];
      while (++i < lines.length && !lines[i]!.startsWith('```')) code.push(lines[i]!);
      blocks.push(
        <figure key={i}>
          <figcaption>{language || 'Example'}</figcaption>
          <pre tabIndex={0}>
            <code>{code.join('\n')}</code>
          </pre>
        </figure>,
      );
    } else if (line.startsWith('$$')) {
      const parts = [line.slice(2)];
      while (!parts.at(-1)!.endsWith('$$') && ++i < lines.length) parts.push(lines[i]!);
      const value = parts.join('\n').replace(/\$\$$/, '');
      blocks.push(
        <div className="mentor-math" key={i}>
          <MathNotation source={value} block />
        </div>,
      );
    } else if (/^#{1,4} /.test(line)) {
      const content = line.replace(/^#{1,4} /, '');
      blocks.push(<h4 key={i}>{inline(content)}</h4>);
    } else if (line.includes('|') && /^\s*\|?\s*:?-{3}/.test(lines[i + 1] ?? '')) {
      const cells = (s: string) =>
        s
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => c.trim());
      const header = cells(line),
        rows: string[][] = [];
      i++;
      while (lines[i + 1]?.includes('|')) rows.push(cells(lines[++i]!));
      blocks.push(
        <div className="mentor-table" key={i}>
          <table>
            <thead>
              <tr>
                {header.map((c, j) => (
                  <th key={j} scope="col">
                    {inline(c)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, j) => (
                <tr key={j}>
                  {row.map((c, k) => (
                    <td key={k}>{inline(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    } else if (/^[-*] /.test(line)) {
      const items = [line.slice(2)];
      while (/^[-*] /.test(lines[i + 1] ?? '')) items.push(lines[++i]!.slice(2));
      blocks.push(
        <ul key={i}>
          {items.map((s, j) => (
            <li key={j}>{inline(s)}</li>
          ))}
        </ul>,
      );
    } else if (line.trim()) blocks.push(<p key={i}>{inline(line)}</p>);
  }
  return <div className="mentor-content">{blocks}</div>;
}
export function MentorDiagram({ diagram }: { diagram: NonNullable<MentorReply['diagram']> }) {
  const width = 320,
    height = Math.max(100, diagram.nodes.length * 76),
    position = new Map(diagram.nodes.map((n, i) => [n.id, { x: 160, y: 36 + i * 76 }]));
  return (
    <figure className="mentor-diagram">
      <figcaption>Concept connections · AI-generated</figcaption>
      <svg
        role="img"
        aria-label="Generated concept diagram. Connections also listed below."
        viewBox={`0 0 ${width} ${height}`}
      >
        {diagram.edges.map((e, i) => {
          const a = position.get(e.from)!,
            b = position.get(e.to)!;
          return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
        })}
        {diagram.nodes.map((n) => {
          const p = position.get(n.id)!;
          return (
            <g key={n.id}>
              <rect x={p.x - 130} y={p.y - 25} width={260} height={50} rx={12} />
              <text x={p.x} y={p.y + 4} textAnchor="middle">
                {n.label.length > 28 ? n.label.slice(0, 27) + '…' : n.label}
              </text>
            </g>
          );
        })}
      </svg>
      <ul aria-label="Diagram concepts">
        {diagram.nodes.map((n) => (
          <li key={n.id}>{n.label}</li>
        ))}
      </ul>
      <ul>
        {diagram.edges.map((e, i) => (
          <li key={i}>
            <Fragment>
              {diagram.nodes.find((n) => n.id === e.from)?.label} →{' '}
              {diagram.nodes.find((n) => n.id === e.to)?.label}
              {e.label ? `: ${e.label}` : ''}
            </Fragment>
          </li>
        ))}
      </ul>
    </figure>
  );
}
