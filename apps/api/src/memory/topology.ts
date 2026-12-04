import type {
  Curriculum,
  MemoryMap,
  MemoryState,
  MemoryNode,
  MemoryEdge,
  MemoryView,
  MasteryPolicy,
  PersonalMemory,
} from '@competencyprep/contracts';
import { ApiError } from '../domain.js';
import { emptyMemory, projectProgress } from './progress.js';

export function selectedCourses(map: Pick<MemoryMap, 'programme'>, curriculum: Curriculum) {
  if (curriculum.courses.some((c) => c.programme !== null) && !map.programme)
    throw new ApiError(400, 'PROGRAMME_REQUIRED', 'Select a programme for this curriculum.');
  const courses = curriculum.courses.filter((c) => !c.programme || c.programme === map.programme);
  if (!courses.length)
    throw new ApiError(
      400,
      'PROGRAMME_UNAVAILABLE',
      'No courses are published for this programme in this version.',
    );
  if (
    courses.reduce((n, c) => n + c.topics.length, 0) > 2000 ||
    courses.reduce((n, c) => n + 1 + c.topics.reduce((s, t) => s + 1 + t.subtopics.length, 0), 0) >
      10000
  )
    throw new ApiError(
      413,
      'MEMORY_TOO_LARGE',
      'This curriculum exceeds the 2,000-topic / 10,000-node map limit. Publish appropriately scoped versions.',
    );
  return courses;
}
export function validatePersonal(
  map: MemoryMap,
  curriculum: Curriculum,
  states: Map<string, MemoryState>,
  topicId: string,
  personal: PersonalMemory,
  today: string,
) {
  const courses = selectedCourses(map, curriculum),
    ids = new Set(courses.flatMap((c) => c.topics.map((t) => t.id)));
  const totalNodes = courses.reduce(
    (n, c) =>
      n +
      1 +
      c.topics.reduce(
        (s, t) =>
          s +
          1 +
          t.subtopics.length +
          ((t.id === topicId ? personal : states.get(t.id)?.personal)?.subtopics.length ?? 0),
        0,
      ),
    0,
  );
  if (totalNodes > 10000)
    throw new ApiError(
      413,
      'MEMORY_TOO_LARGE',
      'Personal subtopics exceed the 10,000-node map limit.',
    );
  if (!ids.has(topicId))
    throw new ApiError(404, 'NOT_FOUND', 'Memory topic not found in this version.');
  if (
    [...personal.relatedTopicIds, ...personal.dependencyTopicIds].some(
      (id) => !ids.has(id) || id === topicId,
    )
  )
    throw new ApiError(
      400,
      'INVALID_RELATION',
      'Relationships must reference another topic in this map version.',
    );
  if (personal.studySessions.some((s) => s.studiedOn > today))
    throw new ApiError(400, 'FUTURE_STUDY', 'Self-reported study dates cannot be in the future.');
  const deps = new Map<string, string[]>();
  for (const c of courses)
    for (const t of c.topics)
      deps.set(t.id, [
        ...t.prerequisiteTopicIds,
        ...((t.id === topicId ? personal : states.get(t.id)?.personal)?.dependencyTopicIds ?? []),
      ]);
  // Course prerequisites are barriers: topic dependencies must not reverse them.
  const byCourse = new Map(courses.map((c) => [c.id, c]));
  for (const c of courses)
    for (const t of c.topics)
      deps
        .get(t.id)!
        .push(
          ...c.prerequisiteCourseIds.flatMap(
            (id) => byCourse.get(id)?.topics.map((p) => p.id) ?? [],
          ),
        );
  const visiting = new Set<string>(),
    done = new Set<string>();
  function visit(id: string) {
    if (visiting.has(id))
      throw new ApiError(
        400,
        'DEPENDENCY_CYCLE',
        'Learning dependencies must remain acyclic, including curriculum prerequisites.',
      );
    if (done.has(id)) return;
    visiting.add(id);
    for (const p of deps.get(id) ?? []) visit(p);
    visiting.delete(id);
    done.add(id);
  }
  for (const id of ids) visit(id);
}
export function buildMemoryView(
  map: MemoryMap,
  curriculum: Curriculum,
  states: Map<string, MemoryState>,
  policy: { approved: boolean; policy: MasteryPolicy },
  now: Date,
): MemoryView {
  const courses = selectedCourses(map, curriculum),
    nodes: MemoryNode[] = [],
    edges: MemoryEdge[] = [];
  const edge = (
    source: string,
    target: string,
    kind: MemoryEdge['kind'],
    origin: MemoryEdge['origin'],
    explanation: string,
  ) => edges.push({ id: `${kind}:${source}:${target}`, source, target, kind, origin, explanation });
  for (const c of courses) {
    const sourceId = `course:${c.id}`;
    const base = projectProgress(emptyMemory(), policy.policy, policy.approved, now, map.timeZone);
    nodes.push({
      id: sourceId,
      name: c.name,
      description: c.outline,
      kind: 'subject',
      courseId: c.id,
      topicId: null,
      parentId: null,
      origin: 'curriculum',
      progress: base,
    });
    for (const [index, t] of c.topics.entries()) {
      const s = states.get(t.id) ?? emptyMemory(),
        progress = projectProgress(s, policy.policy, policy.approved, now, map.timeZone);
      nodes.push({
        id: t.id,
        name: t.name,
        description: `Source outline segment from ${c.name}. ${t.source.page === null ? 'Page not specified.' : `Source page ${t.source.page}.`} Study estimates do not establish mastery. External prerequisites: ${c.externalPrerequisites.join('; ') || 'none stated'}.`,
        kind: 'topic',
        courseId: c.id,
        topicId: t.id,
        parentId: sourceId,
        origin: 'curriculum',
        progress,
      });
      edge(sourceId, t.id, 'contains', 'curriculum', 'This topic belongs to the source subject.');
      for (const p of t.prerequisiteTopicIds)
        edge(p, t.id, 'prerequisite', 'curriculum', 'Source-defined topic prerequisite.');
      for (const p of s.personal.dependencyTopicIds)
        edge(
          p,
          t.id,
          'mastery-prerequisite',
          'personal',
          'Your prerequisite: demonstrate mastery before continuing.',
        );
      for (const p of s.personal.relatedTopicIds)
        edge(
          t.id,
          p,
          'related',
          'personal',
          'Your optional related-concept link; not an official prerequisite.',
        );
      if (index > 0)
        edge(
          c.topics[index - 1]!.id,
          t.id,
          'learning-path',
          'application',
          'Suggested source-outline order; not an official prerequisite or a forced unlock.',
        );
      t.subtopics.forEach((name, i) => {
        const id = `source-subtopic:${t.id}:${i}`;
        nodes.push({
          id,
          name,
          description:
            'Source subtopic. Progress is inherited from its parent topic; separate assessment is not claimed.',
          kind: 'subtopic',
          courseId: c.id,
          topicId: t.id,
          parentId: t.id,
          origin: 'curriculum',
          progress,
        });
        edge(
          t.id,
          id,
          'contains',
          'curriculum',
          'Source subtopic, with evidence tracked at parent topic.',
        );
      });
      s.personal.subtopics.forEach((name, i) => {
        const id = `personal-subtopic:${t.id}:${i}`;
        nodes.push({
          id,
          name,
          description:
            'Personal subtopic. Displayed progress is inherited from its parent topic; no separate assessment is claimed.',
          kind: 'subtopic',
          courseId: c.id,
          topicId: t.id,
          parentId: t.id,
          origin: 'personal',
          progress,
        });
        edge(
          t.id,
          id,
          'contains',
          'personal',
          'Personal subtopic; evidence is tracked at the parent topic.',
        );
      });
    }
    for (const p of c.prerequisiteCourseIds)
      if (courses.some((v) => v.id === p))
        edge(
          `course:${p}`,
          sourceId,
          'prerequisite',
          'curriculum',
          'Complete prerequisite subject evidence before progressing.',
        );
  }
  const byId = new Map(nodes.map((n) => [n.id, n]));
  for (const c of courses) {
    const own = nodes.filter((n) => n.kind === 'topic' && n.courseId === c.id),
      parent = byId.get(`course:${c.id}`)!;
    const allScored = own.every((n) => n.progress.score !== null);
    parent.progress = {
      ...parent.progress,
      score: allScored
        ? Math.round((own.reduce((s, n) => s + n.progress.score!, 0) / own.length) * 100) / 100
        : null,
      state: own.some((n) => n.progress.state === 'weak')
        ? 'weak'
        : own.some((n) => n.progress.state === 'needs-practice')
          ? 'needs-practice'
          : own.every((n) => n.progress.state === 'mastered')
            ? 'mastered'
            : own.some((n) => n.progress.revisionDue)
              ? 'revision-due'
              : own.some((n) => n.progress.state !== 'not-started')
                ? 'learning'
                : 'not-started',
      studyMinutes: own.reduce((s, n) => s + n.progress.studyMinutes, 0),
      attempts: own.reduce((s, n) => s + n.progress.attempts, 0),
      revisionDue: own.some((n) => n.progress.revisionDue),
      explanation:
        'Subject progress aggregates its source topics. No subject mastery is claimed while required topic evidence is missing.',
    };
  }
  for (const c of courses) {
    const own = nodes.filter((n) => n.kind === 'topic' && n.courseId === c.id);
    const prerequisites = c.prerequisiteCourseIds
      .map((id) => byId.get(`course:${id}`))
      .filter((n) => !!n);
    for (const n of own) {
      const topicDeps = edges
        .filter(
          (e) =>
            e.target === n.id && (e.kind === 'prerequisite' || e.kind === 'mastery-prerequisite'),
        )
        .map((e) => byId.get(e.source))
        .filter((v) => !!v);
      n.progress.prerequisitesMet =
        c.externalPrerequisites.length === 0 &&
        prerequisites.length === c.prerequisiteCourseIds.length &&
        [...prerequisites, ...topicDeps].every((v) =>
          ['mastered', 'revision-due'].includes(v.progress.state),
        );
      if (!n.progress.prerequisitesMet)
        n.progress.nextAction =
          'Review the prerequisite evidence first. Flexible study is allowed; missing prerequisites are not marked mastered.';
    }
  }
  return {
    map,
    nodes,
    edges: edges.filter((e) => byId.has(e.source) && byId.has(e.target)),
    policy,
    generatedAt: now.toISOString(),
    evidenceWindow: 50,
  };
}
