import { createHash } from 'node:crypto';
import { z } from 'zod';
import { nsctBlueprint } from './blueprint.js';
import { publicQuestion, validatePublishedBank, type BankQuestion } from './questions.js';

type Edge = { to: number; reverse: number; remaining: number; initial: number };
type Bucket = { edge: Edge; questions: BankQuestion[] };
const identity = (entry: BankQuestion) => `${entry.question.id}:${entry.question.version}`;

export function assembleNsctPaper(input: unknown, bankInput: unknown, secretSeed: string) {
  const blueprint = nsctBlueprint(input);
  z.string().min(16).max(256).parse(secretSeed);
  const bank = validatePublishedBank(bankInput);
  const rank = (id: string) =>
    createHash('sha256')
      .update(JSON.stringify([secretSeed, id]))
      .digest('hex');
  const ordered = <T>(items: T[], id: (item: T) => string) =>
    [...items].sort((a, b) => rank(id(a)).localeCompare(rank(id(b))) || id(a).localeCompare(id(b)));

  const courses = blueprint.courses,
    cells = blueprint.jointCognitiveGa;
  const sink = courses.length + cells.length + 1;
  const graph: Edge[][] = Array.from({ length: sink + 1 }, () => []);
  function edge(from: number, to: number, capacity: number) {
    const forward = { to, reverse: graph[to]!.length, remaining: capacity, initial: capacity };
    const backward = { to: from, reverse: graph[from]!.length, remaining: 0, initial: 0 };
    graph[from]!.push(forward);
    graph[to]!.push(backward);
    return forward;
  }
  const buckets: Bucket[] = [];
  for (const [courseIndex, course] of courses.entries()) {
    const from = courseIndex + 1;
    edge(0, from, course.count);
    for (const [cellIndex, cell] of cells.entries()) {
      const questions = bank.filter(
        ({ question: q }) =>
          q.courseId === course.id &&
          q.cognitiveLevel === cell.level &&
          q.graduateAttribute === cell.ga &&
          q.kind !== 'multiple' &&
          q.kind !== 'true-false' &&
          q.options.length === 4 &&
          q.maxMarks === 1,
      );
      buckets.push({
        edge: edge(from, courses.length + cellIndex + 1, questions.length),
        questions,
      });
    }
  }
  for (const [index, cell] of cells.entries()) edge(courses.length + index + 1, sink, cell.count);

  // Integral max flow satisfies course AND joint-cell quotas simultaneously. A greedy
  // per-course picker could consume the only questions available to a later course.
  let flow = 0;
  while (flow < blueprint.questionCount) {
    const previous = new Map<number, { from: number; index: number }>();
    const queue = [0];
    previous.set(0, { from: -1, index: -1 });
    for (let cursor = 0; cursor < queue.length && !previous.has(sink); cursor++) {
      const from = queue[cursor]!;
      for (const [index, item] of graph[from]!.entries())
        if (item.remaining > 0 && !previous.has(item.to)) {
          previous.set(item.to, { from, index });
          queue.push(item.to);
        }
    }
    if (!previous.has(sink))
      throw new Error(
        'The reviewed bank cannot satisfy this complete NSCT course and joint cognitive/GA blueprint. No partial paper was assembled.',
      );
    let amount = blueprint.questionCount - flow;
    for (let to = sink; to !== 0;) {
      const step = previous.get(to)!;
      amount = Math.min(amount, graph[step.from]![step.index]!.remaining);
      to = step.from;
    }
    for (let to = sink; to !== 0;) {
      const step = previous.get(to)!,
        item = graph[step.from]![step.index]!;
      item.remaining -= amount;
      graph[to]![item.reverse]!.remaining += amount;
      to = step.from;
    }
    flow += amount;
  }
  const selected = ordered(
    buckets.flatMap((bucket) =>
      ordered(bucket.questions, identity).slice(0, bucket.edge.initial - bucket.edge.remaining),
    ),
    identity,
  );
  // These two objects must be persisted separately by the future attempt service.
  // This backend-only return value must never be sent directly to a student route.
  return {
    publicPaper: {
      blueprint,
      questions: selected.map((entry) => {
        const question = publicQuestion(entry);
        question.options = ordered(question.options, (option) => `${identity(entry)}:${option.id}`);
        return question;
      }),
    },
    privateQuestions: selected,
  };
}
