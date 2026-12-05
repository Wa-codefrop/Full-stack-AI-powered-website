import { createElement as h, type ReactNode } from 'react';

// Bounded MathML construction. Unknown notation stays literal; no TeX/HTML execution.
export function mathExpression(source: string): ReactNode {
  const tokens = source.match(/\\[a-zA-Z]+|[0-9]+(?:\.[0-9]+)?|[a-zA-Z]+|[^\s]/g) ?? [];
  if (tokens.length > 256) return h('mtext', null, source);
  let at = 0;
  const symbols: Record<string, string> = {
    '\\alpha': 'α',
    '\\beta': 'β',
    '\\gamma': 'γ',
    '\\theta': 'θ',
    '\\pi': 'π',
    '\\times': '×',
    '\\cdot': '·',
    '\\le': '≤',
    '\\ge': '≥',
    '\\ne': '≠',
    '\\sum': '∑',
    '\\int': '∫',
    '\\infty': '∞',
  };
  function atom(depth: number): ReactNode {
    if (depth > 16) return h('mtext', null, tokens.slice(at++).join(''));
    const token = tokens[at++];
    if (token === undefined) return h('mtext', null, '');
    if (token === '{') return row(depth + 1, true);
    if (token === '\\frac') return h('mfrac', null, atom(depth + 1), atom(depth + 1));
    if (token === '\\sqrt') return h('msqrt', null, atom(depth + 1));
    return h(
      /^\d/.test(token) ? 'mn' : /^[a-zA-Z]+$/.test(token) ? 'mi' : symbols[token] ? 'mo' : 'mtext',
      null,
      symbols[token] ?? token,
    );
  }
  function row(depth: number, group = false): ReactNode {
    const nodes: ReactNode[] = [];
    while (at < tokens.length) {
      if (group && tokens[at] === '}') {
        at++;
        break;
      }
      let value = atom(depth);
      if (tokens[at] === '^' || tokens[at] === '_') {
        const op = tokens[at++];
        value = h(op === '^' ? 'msup' : 'msub', null, value, atom(depth + 1));
      }
      nodes.push(value);
    }
    return h('mrow', null, ...nodes);
  }
  return row(0);
}
export function MathNotation({ source, block = false }: { source: string; block?: boolean }) {
  return h(
    'math',
    { display: block ? 'block' : 'inline', 'aria-label': source },
    mathExpression(source),
  );
}
