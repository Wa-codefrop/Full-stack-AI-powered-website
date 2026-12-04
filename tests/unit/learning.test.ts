import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  civilDateSchema,
  curriculumSchema,
  learningPreferencesSchema,
  preferencesUpdateSchema,
  timeZoneSchema,
} from '../../packages/contracts/src/learning.js';
import { curriculumVersion, nsctCurriculum } from '../../apps/api/src/learning/curricula.js';
import { activeExamFramework } from '../../apps/api/src/exams/framework.js';

describe('source-preserving curriculum import', () => {
  it('imports every course page, learning outcome, programme and exact source weight', () => {
    const d = nsctCurriculum;
    expect(d.sourceSha256).toBe(activeExamFramework.source.sha256);
    expect(d.sourceAuthenticityVerified).toBe(false);
    expect(d.courses).toHaveLength(40);
    expect(d.courses.flatMap((c) => c.learningOutcomes)).toHaveLength(163);
    expect(d.courses.flatMap((c) => c.topics)).toHaveLength(778);
    for (const p of activeExamFramework.partA.sectionII.programmes) {
      const courses = d.courses.filter((c) => !c.programme || c.programme === p.code);
      expect(courses).toHaveLength(13);
      expect(
        courses.reduce((s, c) => s + c.weight.numerator / c.weight.denominator, 0),
      ).toBeCloseTo(100, 10);
      for (const source of [...activeExamFramework.partA.sectionI.courses, ...p.courses]) {
        const course = courses.find((c) => c.id === source.id)!;
        expect(course.name).toBe(source.name);
        expect(course.source.page).toBe(source.contentPage);
        expect(course.learningOutcomes.length).toBeGreaterThanOrEqual(3);
        expect(
          course.topics.every(
            (t) => t.sourceRequired && t.estimateOrigin === 'application-default',
          ),
        ).toBe(true);
        // Delimiter-only segmentation must preserve every outline token in order.
        const tokens = (s: string) => s.replace(/[,;\s]/g, '');
        expect(tokens(course.topics.map((t) => t.name).join(''))).toBe(tokens(course.outline));
      }
    }
  });
  it('restores visually reviewed missing glyph text without inventing taxonomy or external prerequisites', () => {
    const algorithm = nsctCurriculum.courses.find((c) => c.id === 'analysis-of-algorithms')!;
    expect(algorithm.learningOutcomes[0]!.text).toContain('“worst” case');
    expect(algorithm.learningOutcomes.every((o) => o.taxonomy === null)).toBe(true);
    expect(algorithm.outline).toContain('Big Ω, Big Θ');
    const theory = nsctCurriculum.courses.find((c) => c.id === 'cs-1')!;
    expect(theory.outline).toContain('Chomsky’s hierarchy');
    expect(nsctCurriculum.courses.find((c) => c.id === 'cs-2')!.outline).toContain('Amdahl’s law');
    const neural = nsctCurriculum.courses.find((c) => c.id === 'ai-2')!;
    expect(neural.externalPrerequisites).toEqual(['Programming for Artificial Intelligence']);
    expect(neural.prerequisiteCourseIds).toEqual([]);
    expect(nsctCurriculum.courses.find((c) => c.id === 'cs-2')!.source.provenance).toBe(
      'framework-best-practice',
    );
  });
  it('keeps old source snapshots and all 149 legacy topic IDs separately available', () => {
    const old = JSON.parse(
      readFileSync('data/curricula/hec-annex-a-source-review-v1.json', 'utf8'),
    );
    expect(old.subjects.flatMap((s: { topics: unknown[] }) => s.topics)).toHaveLength(149);
    const crosswalk = JSON.parse(
      readFileSync('data/curricula/nsct-2027-legacy-crosswalk-v1.json', 'utf8'),
    );
    expect(crosswalk.entries).toHaveLength(149);
    expect(
      new Set(crosswalk.entries.map((t: { legacyTopicId: string }) => t.legacyTopicId)),
    ).toEqual(
      new Set(old.subjects.flatMap((s: { topics: { id: string }[] }) => s.topics.map((t) => t.id))),
    );
    for (const entry of crosswalk.entries) {
      expect(entry.exactTopicCoverageVerified).toBe(false);
      expect(
        entry.relatedCourseIds.every((id: string) =>
          nsctCurriculum.courses.some((c) => c.id === id),
        ),
      ).toBe(true);
    }
    expect(curriculumVersion('nsct-2027', 'curriculum-v1')).toBe(nsctCurriculum);
    expect(() => curriculumVersion('nsct-2027', 'missing')).toThrow('not found');
    expect(() => curriculumVersion('other', 'curriculum-v1')).toThrow('not found');
  });
  it.each([
    'duplicate-course',
    'duplicate-topic',
    'course-cycle',
    'topic-cycle',
    'missing-course',
    'missing-topic',
  ])('rejects an unsafe curriculum graph: %s', (kind) => {
    const d = structuredClone(nsctCurriculum);
    const first = d.courses[0]!,
      second = d.courses[1]!;
    if (kind === 'duplicate-course') second.id = first.id;
    if (kind === 'duplicate-topic') first.topics[1]!.id = first.topics[0]!.id;
    if (kind === 'course-cycle') first.prerequisiteCourseIds = [second.id];
    if (kind === 'missing-course') first.prerequisiteCourseIds = ['missing'];
    if (kind === 'topic-cycle') first.topics[0]!.prerequisiteTopicIds = [first.topics[0]!.id];
    if (kind === 'missing-topic') first.topics[0]!.prerequisiteTopicIds = ['missing'];
    expect(curriculumSchema.safeParse(d).success).toBe(false);
  });
});
describe('generic curriculum metadata', () => {
  it('permits unknown source metadata for administrative content without allowing missing references on transcribed sources', () => {
    const d = structuredClone(nsctCurriculum);
    d.id = 'custom-outline';
    d.sourceSha256 = null;
    d.courses = [d.courses[0]!];
    expect(curriculumSchema.safeParse(d).success).toBe(false);
    d.sourceSha256 = nsctCurriculum.sourceSha256;
    d.courses[0]!.source.page = null;
    expect(curriculumSchema.safeParse(d).success).toBe(false);
    d.sourceSha256 = null;
    d.courses[0]!.source.provenance = 'administrator';
    d.courses[0]!.topics.forEach((t) => {
      t.source.provenance = 'administrator';
      t.source.page = null;
    });
    expect(curriculumSchema.safeParse(d).success).toBe(true);
    d.courses[0]!.weight = { numerator: 101, denominator: 1 };
    expect(curriculumSchema.safeParse(d).success).toBe(false);
  });
});
describe('optional editable learning preferences', () => {
  it('accepts skipping every question and does not manufacture a study plan or official pass score', () => {
    expect(learningPreferencesSchema.parse({})).toEqual({});
    expect(
      preferencesUpdateSchema.parse({ expectedRevision: 0, preferences: {} }).preferences,
    ).toEqual({});
    expect(
      learningPreferencesSchema.parse({
        dailyMinutes: 0,
        targetScorePercent: 0,
        studyDays: [],
        restDays: [],
      }).dailyMinutes,
    ).toBe(0);
  });
  it.each([
    '2027-02-29',
    '2028-02-30',
    '2027-13-01',
    '2027-00-01',
    '2027-1-01',
    '1999-12-31',
    '2101-01-01',
  ])('rejects invalid civil date %s', (date) =>
    expect(civilDateSchema.safeParse(date).success).toBe(false),
  );
  it('accepts leap days and IANA zones without converting a civil deadline through UTC offsets', () => {
    expect(civilDateSchema.parse('2028-02-29')).toBe('2028-02-29');
    expect(timeZoneSchema.parse('Asia/Karachi')).toBe('Asia/Karachi');
    expect(timeZoneSchema.parse('America/New_York')).toBe('America/New_York');
    expect(timeZoneSchema.safeParse('made/up').success).toBe(false);
  });
  it.each([
    { uid: 'other' },
    { role: 'admin' },
    { mastery: 100 },
    { dailyMinutes: 721 },
    { semester: 0 },
    { programme: 'unknown' },
    { studyDays: [1, 1] },
    { studyDays: [1], restDays: [1] },
    { strongSubjects: ['SQL'], weakSubjects: ['SQL'] },
    { objectives: 'x'.repeat(1001) },
    { language: ' ' },
    { targetScorePercent: 101 },
  ])('rejects protected, ambiguous or unbounded input %j', (input) =>
    expect(learningPreferencesSchema.safeParse(input).success).toBe(false),
  );
  it('rejects stale-request mass assignment and negative revision values', () => {
    expect(
      preferencesUpdateSchema.safeParse({ expectedRevision: -1, preferences: {} }).success,
    ).toBe(false);
    expect(
      preferencesUpdateSchema.safeParse({ expectedRevision: 0, preferences: {}, uid: 'someone' })
        .success,
    ).toBe(false);
  });
});
