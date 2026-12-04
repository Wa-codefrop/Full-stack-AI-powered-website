import { describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  masteryPolicySchema,
  personalMemoryUpdateSchema,
  personalMemorySchema,
  memoryCreateSchema,
} from '../../packages/contracts/src/index.js';
import {
  proposedPolicy,
  projectProgress,
  emptyMemory,
} from '../../apps/api/src/memory/progress.js';
import {
  buildMemoryView,
  validatePersonal,
  selectedCourses,
} from '../../apps/api/src/memory/topology.js';
import { memorySvg } from '../../apps/web/src/pages/memory/export.js';
import { nsctCurriculum, sourceCurricula } from '../../apps/api/src/learning/curricula.js';
import { memoryCurriculum, memoryMap, memoryNow, evidence, assessed } from '../fixtures/memory.js';

const project = (
  state = emptyMemory(),
  date = memoryNow,
  approved = true,
  policy = proposedPolicy,
) => projectProgress(state, policy, approved, date, 'Asia/Karachi');
describe('evidence policy and all six knowledge states', () => {
  it('separates opening, confidence, completion and study from assessed mastery', () => {
    const s = emptyMemory();
    s.personal.confidence = 5;
    expect(project(s)).toMatchObject({
      state: 'not-started',
      score: null,
      retentionEstimate: null,
      confidence: 5,
    });
    s.personal.currentlyLearning = true;
    expect(project(s).state).toBe('learning');
    s.personal.studySessions = [
      { id: randomUUID(), studiedOn: '2026-12-03', minutes: 30, kind: 'revision' },
    ];
    expect(project(s)).toMatchObject({
      score: null,
      studyMinutes: 30,
      lastStudiedOn: '2026-12-03',
    });
  });
  it('requires objective, practical and scored revision; never redistributes missing weight', () => {
    const s = emptyMemory();
    s.evidence = [evidence('objective')];
    s.attempts = 1;
    expect(project(s)).toMatchObject({ state: 'needs-practice', score: null, attempts: 1 });
    s.evidence.push(evidence('practical'));
    expect(project(s).score).toBeNull();
    s.evidence.push(evidence('revision'));
    expect(project(s)).toMatchObject({ state: 'mastered', score: 100, retentionEstimate: 100 });
  });
  it('cannot award mastery before curriculum administrator approval', () => {
    expect(project(assessed(), memoryNow, false)).toMatchObject({
      state: 'needs-practice',
      score: null,
      retentionEstimate: null,
    });
  });
  it('calculates configurable weights and requires every component gate', () => {
    const s = assessed();
    s.evidence[2]!.score = 60;
    expect(project(s)).toMatchObject({ score: 79, state: 'needs-practice' });
    const p = {
      ...proposedPolicy,
      componentThreshold: 60,
      consistencyThreshold: 0.5,
      weights: { objective: 20, practical: 20, revision: 60 },
    };
    expect(project(s, memoryNow, true, p)).toMatchObject({ score: 76, state: 'needs-practice' });
  });
  it('caps inconsistent recent evidence even when latest components pass', () => {
    const s = assessed();
    s.evidence = [evidence('objective', 0), evidence('practical', 0), ...s.evidence];
    expect(project(s)).toMatchObject({ score: 79, consistency: 0.6, state: 'needs-practice' });
  });
  it('exposes weak results and repeated misconceptions without allowing personal mistakes to grade', () => {
    const s = assessed();
    s.evidence[0]!.score = 20;
    expect(project(s).state).toBe('weak');
    const repeated = assessed();
    repeated.evidence[0]!.misconceptions = ['Confuses value and address'];
    repeated.evidence[1]!.misconceptions = ['Confuses value and address'];
    expect(project(repeated)).toMatchObject({
      state: 'weak',
      score: 79,
      misconceptions: ['Confuses value and address'],
    });
    const personal = assessed();
    personal.personal.mistakes = ['I think I forgot this'];
    expect(project(personal).state).toBe('mastered');
  });
  it('labels revision due and estimates retention independently from earned score', () => {
    const p = project(assessed(), new Date('2026-12-11T12:00:00Z'));
    expect(p).toMatchObject({
      state: 'revision-due',
      score: 100,
      revisionDue: true,
      nextRevisionOn: '2026-12-11',
    });
    expect(p.retentionEstimate).toBeLessThan(100);
    const s = assessed();
    s.personal.studySessions = [
      { id: randomUUID(), studiedOn: '2026-12-11', minutes: 30, kind: 'revision' },
    ];
    expect(project(s, new Date('2026-12-11T12:00:00Z')).retentionEstimate).toBe(
      p.retentionEstimate,
    );
  });
  it('uses civil timezone days across midnight/DST without negative retention age', () => {
    const s = assessed();
    s.evidence.forEach((e) => (e.recordedAt = '2026-11-01T04:30:00Z'));
    const p = projectProgress(
      s,
      proposedPolicy,
      true,
      new Date('2026-11-02T05:30:00Z'),
      'America/New_York',
    );
    expect(p.nextRevisionOn).toBe('2026-11-08');
    expect(p.retentionEstimate).toBeCloseTo(97.72, 2);
    expect(project(s, new Date('2026-10-31T00:00:00Z')).retentionEstimate).toBe(100);
  });
  it('respects mastery boundaries, counts misconceptions once per receipt and shows partial weak evidence', () => {
    const s = assessed();
    s.evidence.forEach((e) => (e.score = 80));
    expect(project(s)).toMatchObject({ score: 80, state: 'mastered' });
    s.evidence[0]!.misconceptions = ['one issue', 'one issue'];
    expect(project(s).state).toBe('mastered');
    const missing = emptyMemory();
    missing.evidence = [evidence('objective', 49.99)];
    expect(project(missing)).toMatchObject({ score: null, state: 'weak' });
    const noStudy = assessed();
    noStudy.personal.confidence = 0;
    expect(project(noStudy).state).toBe('mastered');
  });
});
describe('source-preserving topology, relationships and personal validation', () => {
  it('preserves all selected programme topics, source subtopics and labelled personal subtopics', () => {
    const c = memoryCurriculum(),
      m = memoryMap(),
      s = emptyMemory();
    s.personal.subtopics = ['My example'];
    s.personal.relatedTopicIds = ['topic-2'];
    s.personal.dependencyTopicIds = ['topic-3'];
    const v = buildMemoryView(
      m,
      c,
      new Map([['topic-1', s]]),
      { approved: true, policy: proposedPolicy },
      memoryNow,
    );
    expect(v.nodes.filter((n) => n.kind === 'topic')).toHaveLength(3);
    expect(v.nodes.filter((n) => n.kind === 'subtopic')).toHaveLength(2);
    expect(new Set(v.edges.map((e) => e.kind))).toEqual(
      new Set(['contains', 'learning-path', 'related', 'mastery-prerequisite']),
    );
    expect(v.nodes.find((n) => n.id === 'topic-1')!.progress.prerequisitesMet).toBe(false);
    for (const programme of [
      'CS',
      'SE',
      'AI',
      'DS',
      'CY',
      'BI',
      'ISY',
      'MG',
      'IT',
      'CE',
    ] as const) {
      const map = {
        ...m,
        curriculum: { id: nsctCurriculum.id, version: nsctCurriculum.version },
        programme,
      };
      const actual = buildMemoryView(
        map,
        nsctCurriculum,
        new Map(),
        { approved: false, policy: proposedPolicy },
        memoryNow,
      );
      expect(
        actual.nodes
          .filter((n) => n.kind === 'topic')
          .map((n) => n.id)
          .sort(),
      ).toEqual(
        selectedCourses(map, nsctCurriculum)
          .flatMap((c) => c.topics.map((t) => t.id))
          .sort(),
      );
    }
  });
  it('keeps legacy 149 topics and version contexts separate', () => {
    const c = sourceCurricula[1]!,
      m = { ...memoryMap(), curriculum: { id: c.id, version: c.version } };
    expect(
      buildMemoryView(
        m,
        c,
        new Map(),
        { approved: false, policy: proposedPolicy },
        memoryNow,
      ).nodes.filter((n) => n.kind === 'topic'),
    ).toHaveLength(149);
    expect(() => selectedCourses(memoryMap(), nsctCurriculum)).toThrow('programme');
    const huge = memoryCurriculum();
    huge.courses = Array.from({ length: 20 }, () => ({
      ...huge.courses[0]!,
      topics: Array.from({ length: 101 }, () => huge.courses[0]!.topics[0]!),
    }));
    expect(() => selectedCourses(memoryMap(), huge)).toThrow('2,000-topic');
  });
  it('rejects unknown/self/cross-version links, future study and prerequisite cycles', () => {
    const c = memoryCurriculum(),
      m = memoryMap(),
      s = emptyMemory();
    expect(() => validatePersonal(m, c, new Map(), 'absent', s.personal, '2026-12-04')).toThrow(
      'not found',
    );
    for (const id of ['absent', 'topic-1'])
      expect(() =>
        validatePersonal(
          m,
          c,
          new Map(),
          'topic-1',
          { ...s.personal, relatedTopicIds: [id] },
          '2026-12-04',
        ),
      ).toThrow('another topic');
    s.personal.studySessions = [
      { id: randomUUID(), studiedOn: '2027-01-01', minutes: 30, kind: 'study' },
    ];
    expect(() => validatePersonal(m, c, new Map(), 'topic-1', s.personal, '2026-12-04')).toThrow(
      'future',
    );
    const other = emptyMemory();
    other.personal.dependencyTopicIds = ['topic-1'];
    expect(() =>
      validatePersonal(
        m,
        c,
        new Map([['topic-2', other]]),
        'topic-1',
        { ...emptyMemory().personal, dependencyTopicIds: ['topic-2'] },
        '2026-12-04',
      ),
    ).toThrow('acyclic');
  });
  it('allows cyclic related concepts while respecting source prerequisite barriers', () => {
    const c = memoryCurriculum(),
      m = memoryMap(),
      s = emptyMemory();
    s.personal.relatedTopicIds = ['topic-1'];
    expect(() =>
      validatePersonal(
        m,
        c,
        new Map([['topic-2', s]]),
        'topic-1',
        { ...emptyMemory().personal, relatedTopicIds: ['topic-2'] },
        '2026-12-04',
      ),
    ).not.toThrow();
    c.courses[0]!.topics[1]!.prerequisiteTopicIds = ['topic-1'];
    expect(() =>
      validatePersonal(
        m,
        c,
        new Map(),
        'topic-1',
        { ...emptyMemory().personal, dependencyTopicIds: ['topic-2'] },
        '2026-12-04',
      ),
    ).toThrow('acyclic');
  });
  it('does not master a subject with missing evidence and resolves prerequisite subjects independent of array order', () => {
    const c = memoryCurriculum(),
      second = {
        ...structuredClone(c.courses[0]!),
        id: 'advanced',
        name: 'Advanced',
        topics: [{ ...c.courses[0]!.topics[0]!, id: 'advanced-topic' }],
        prerequisiteCourseIds: ['foundations'],
      };
    c.courses = [second, c.courses[0]!];
    const states = new Map(c.courses[1]!.topics.map((t) => [t.id, assessed()]));
    const v = buildMemoryView(
      memoryMap(),
      c,
      states,
      { approved: true, policy: proposedPolicy },
      memoryNow,
    );
    expect(v.nodes.find((n) => n.id === 'course:foundations')!.progress.state).toBe('mastered');
    expect(v.nodes.find((n) => n.id === 'advanced-topic')!.progress.prerequisitesMet).toBe(true);
    expect(v.nodes.find((n) => n.id === 'course:advanced')!.progress.score).toBeNull();
    c.courses[0]!.externalPrerequisites = ['External prerequisite'];
    expect(
      buildMemoryView(
        memoryMap(),
        c,
        states,
        { approved: true, policy: proposedPolicy },
        memoryNow,
      ).nodes.find((n) => n.id === 'advanced-topic')!.progress.prerequisitesMet,
    ).toBe(false);
  });
  it('rejects mass-assigned scores/owners, duplicates, oversized notes and invalid policy weights', () => {
    const personal = emptyMemory().personal;
    expect(
      personalMemoryUpdateSchema.safeParse({ expectedRevision: 0, personal, score: 100 }).success,
    ).toBe(false);
    expect(personalMemorySchema.safeParse({ ...personal, mastery: 100 }).success).toBe(false);
    expect(personalMemorySchema.safeParse({ ...personal, notes: 'x'.repeat(8001) }).success).toBe(
      false,
    );
    for (const extra of [
      { relatedTopicIds: ['topic-1', 'topic-1'] },
      { subtopics: ['same', 'same'] },
      { confidence: 6 },
    ])
      expect(personalMemorySchema.safeParse({ ...personal, ...extra }).success).toBe(false);
    expect(
      masteryPolicySchema.safeParse({
        ...proposedPolicy,
        weights: { objective: 100, practical: 30, revision: 20 },
      }).success,
    ).toBe(false);
    expect(
      masteryPolicySchema.safeParse({
        ...proposedPolicy,
        weakThreshold: 59,
        componentThreshold: 50,
      }).success,
    ).toBe(false);
    expect(memoryCreateSchema.safeParse({ ...memoryMap(), owner: 'other' }).success).toBe(false);
  });
  it('rejects duplicate session/dependency IDs and invalid memory dates or timezones', () => {
    const p = emptyMemory().personal,
      s = { id: randomUUID(), studiedOn: '2026-12-03', minutes: 30, kind: 'study' };
    expect(personalMemorySchema.safeParse({ ...p, studySessions: [s, s] }).success).toBe(false);
    expect(
      personalMemorySchema.safeParse({ ...p, dependencyTopicIds: ['topic-1', 'topic-1'] }).success,
    ).toBe(false);
    expect(
      personalMemorySchema.safeParse({ ...p, studySessions: [{ ...s, studiedOn: '2026-02-30' }] })
        .success,
    ).toBe(false);
    const { id: _id, createdAt: _at, revision: _rev, ...input } = memoryMap();
    void _id;
    void _at;
    void _rev;
    expect(memoryCreateSchema.safeParse({ ...input, timeZone: 'not/a-zone' }).success).toBe(false);
  });
  it('rejects valid-field policy totals that do not sum to 100', () => {
    expect(masteryPolicySchema.safeParse(proposedPolicy).success).toBe(true);
    expect(
      masteryPolicySchema.safeParse({
        ...proposedPolicy,
        weights: { objective: 50, practical: 30, revision: 30 },
      }).success,
    ).toBe(false);
  });
  it('rejects unavailable programmes and bounded source/personal graph expansions without dropping nodes', () => {
    const c = memoryCurriculum();
    c.courses[0]!.programme = 'AI';
    expect(() => selectedCourses({ ...memoryMap(), programme: 'CS' }, c)).toThrow('No courses');
    const source = memoryCurriculum();
    source.courses[0]!.topics = Array.from({ length: 250 }, (_, i) => ({
      ...source.courses[0]!.topics[0]!,
      id: `topic-${i}`,
      subtopics: Array.from({ length: 40 }, (_, j) => `Source subtopic ${j}`),
    }));
    expect(() => selectedCourses(memoryMap(), source)).toThrow('10,000-node');
    const large = memoryCurriculum();
    large.courses = Array.from({ length: 4 }, (_, i) => ({
      ...large.courses[0]!,
      id: `course-${i}`,
      topics: Array.from({ length: 150 }, (_, j) => ({
        ...large.courses[0]!.topics[0]!,
        id: `topic-${i}-${j}`,
        subtopics: [],
      })),
    }));
    const states = new Map(
      large.courses.flatMap((c) =>
        c.topics.map((t) => {
          const s = emptyMemory();
          s.personal.subtopics = Array.from({ length: 20 }, (_, i) => `Personal ${i}`);
          return [t.id, s] as const;
        }),
      ),
    );
    expect(() =>
      validatePersonal(
        memoryMap(),
        large,
        states,
        'topic-0-0',
        emptyMemory().personal,
        '2026-12-04',
      ),
    ).toThrow('10,000-node');
  });
  it('namespaces generated nodes so valid generic topic IDs cannot collide with subjects/subtopics', () => {
    const c = memoryCurriculum();
    c.courses[0]!.topics[0]!.id = 'course-foundations';
    const v = buildMemoryView(
      memoryMap(),
      c,
      new Map(),
      { approved: true, policy: proposedPolicy },
      memoryNow,
    );
    expect(new Set(v.nodes.map((n) => n.id)).size).toBe(v.nodes.length);
    expect(v.nodes.filter((n) => n.kind === 'topic')).toHaveLength(3);
  });
  it('detects personal cycles that reverse a source subject prerequisite and aggregates weak/practice/revision states', () => {
    const c = memoryCurriculum(),
      advanced = {
        ...structuredClone(c.courses[0]!),
        id: 'advanced',
        prerequisiteCourseIds: ['foundations'],
        topics: [{ ...c.courses[0]!.topics[0]!, id: 'advanced-topic' }],
      };
    c.courses.push(advanced);
    expect(() =>
      validatePersonal(
        memoryMap(),
        c,
        new Map(),
        'topic-1',
        { ...emptyMemory().personal, dependencyTopicIds: ['advanced-topic'] },
        '2026-12-04',
      ),
    ).toThrow('acyclic');
    const s = emptyMemory();
    s.evidence = [evidence('objective', 10)];
    const project = (states: Map<string, ReturnType<typeof emptyMemory>>, now = memoryNow) =>
      buildMemoryView(memoryMap(), c, states, { approved: true, policy: proposedPolicy }, now);
    expect(
      project(new Map([['topic-1', s]])).nodes.find((n) => n.id === 'course:foundations')!.progress
        .state,
    ).toBe('weak');
    s.evidence = [evidence('objective', 100)];
    expect(
      project(new Map([['topic-1', s]])).nodes.find((n) => n.id === 'course:foundations')!.progress
        .state,
    ).toBe('needs-practice');
    const states = new Map(c.courses[0]!.topics.map((t) => [t.id, assessed()]));
    const due = project(states, new Date('2026-12-12T12:00:00Z'));
    expect(due.nodes.find((n) => n.id === 'course:foundations')!.progress.state).toBe(
      'revision-due',
    );
    expect(due.nodes.find((n) => n.id === 'advanced-topic')!.progress.prerequisitesMet).toBe(true);
  });
  it('exports a complete escaped map without active HTML or private note/session copies', () => {
    const m = memoryMap();
    m.title = '<script>synthetic</script>';
    const s = emptyMemory();
    s.personal.notes = 'private note not part of graph';
    const v = buildMemoryView(
        m,
        memoryCurriculum(),
        new Map([['topic-1', s]]),
        { approved: false, policy: proposedPolicy },
        memoryNow,
      ),
      svg = memorySvg(v);
    expect(svg).toContain('&lt;script&gt;');
    expect(svg).not.toContain('<script>');
    expect(svg).not.toContain('private note not part of graph');
    for (const n of v.nodes) expect(svg).toContain(n.name);
    expect(svg).toContain('estimate');
    expect(JSON.stringify(v)).not.toContain('private note not part of graph');
  });
});
