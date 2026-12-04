import { describe, expect, it } from 'vitest';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import request from 'supertest';
import pino from 'pino';
import { examFrameworkSchema } from '../../packages/contracts/src/exam-framework.js';
import { activeExamFramework, loadActiveFramework } from '../../apps/api/src/exams/framework.js';
import { createApp } from '../../apps/api/src/app.js';
import { loadConfig } from '../../apps/api/src/config.js';
import type { ProfileRepository } from '../../apps/api/src/domain.js';

const raw = () => JSON.parse(readFileSync('data/exams/nsct-2027-framework-v1.json', 'utf8'));
describe('owner-selected NSCT 2027 framework', () => {
  it('uses the new two-part pattern without inventing fixed questions or an overall pass rule', () => {
    const d = examFrameworkSchema.parse(raw());
    expect(d.totalDurationMinutes).toBe(150);
    expect(d.partA.durationMinutes + d.partB.durationMinutes).toBe(150);
    expect(d.partA.approximateQuestionCount).toEqual({ min: 50, max: 70 });
    expect(d.partA.fixedQuestionCount).toBeNull();
    expect(d.partA.negativeMarking).toBe(false);
    expect(d.combinedScoreRule).toBeNull();
    expect(d.overallPassingScore).toBeNull();
    expect(d.partB.expectedWordCount.hardLimit).toBe(false);
    expect(d.partB.candidateAiAccess).toBe(false);
  });
  it('preserves ten core courses, all programme courses and exact section-share arithmetic', () => {
    const d = activeExamFramework;
    expect(d.partA.sectionI.courses).toHaveLength(10);
    expect(d.partA.sectionII.programmes).toHaveLength(10);
    expect(d.partA.sectionII.programmes.every((p) => p.courses.length === 3)).toBe(true);
    expect(d.partA.sectionI.courses.reduce((sum, c) => sum + c.weightPercentOfPartA, 0)).toBe(75);
    expect(
      (d.partA.sectionII.equalCourseShareOfPartA.numerator * 3) /
        d.partA.sectionII.equalCourseShareOfPartA.denominator,
    ).toBe(25);
    expect(
      d.partA.sectionII.programmes.find((p) => p.code === 'CS')?.courses.map((c) => c.name),
    ).toEqual([
      'Theory of Automata & Formal Languages',
      'Computer Architecture',
      'Parallel & Distributed Computing',
    ]);
  });
  it.each([
    'duration',
    'fixed-count',
    'negative-marking',
    'combined-score',
    'programme',
    'core-course',
    'course-order',
    'domain-course',
    'rubric-total',
    'rubric-ga',
    'cognitive-row',
    'ga-column',
    'matrix-total',
  ])('rejects incorrect source configuration: %s', (kind) => {
    const d = raw();
    switch (kind) {
      case 'duration':
        d.partA.durationMinutes = 150;
        break;
      case 'fixed-count':
        d.partA.fixedQuestionCount = 100;
        break;
      case 'negative-marking':
        d.partA.negativeMarking = true;
        break;
      case 'combined-score':
        d.combinedScoreRule = '75% A + 25% B';
        break;
      case 'programme':
        d.partA.sectionII.programmes[1] = d.partA.sectionII.programmes[0];
        break;
      case 'core-course':
        d.partA.sectionI.courses[1].id = d.partA.sectionI.courses[0].id;
        break;
      case 'course-order':
        d.partA.sectionI.courses[0].order = 10;
        break;
      case 'domain-course':
        d.partA.sectionII.programmes[0].courses[1].id =
          d.partA.sectionII.programmes[0].courses[0].id;
        break;
      case 'rubric-total':
        d.partB.rubric.criteria[0].weight = 19;
        break;
      case 'rubric-ga':
        d.partB.rubric.criteria[0].graduateAttribute = 'GA2';
        break;
      case 'cognitive-row':
        d.partA.cognitiveTargetsPercent.Apply = 25;
        break;
      case 'ga-column':
        d.partA.graduateAttributeTargetsPercent.GA5 = 17;
        break;
      case 'matrix-total':
        d.partA.cognitiveGaMatrixPercent[0].percent = 24;
        d.partA.cognitiveTargetsPercent.Understand = 24;
        d.partA.graduateAttributeTargetsPercent.GA2 = 39;
        break;
    }
    expect(examFrameworkSchema.safeParse(d).success).toBe(false);
  });
  it('rejects invalid rubric identity even when weights still sum to 100', () => {
    const d = raw();
    d.partB.rubric.criteria[1].id = 'C1';
    expect(examFrameworkSchema.safeParse(d).success).toBe(false);
  });
  it('rejects active-profile path traversal and a pointer to a mismatched version', () => {
    const dir = mkdtempSync(join(tmpdir(), 'competencyprep-framework-'));
    try {
      writeFileSync(
        join(dir, 'active.json'),
        JSON.stringify({
          id: 'nsct-2027',
          version: 'framework-v1',
          profileFile: '../private.json',
        }),
      );
      expect(() => loadActiveFramework(pathToFileURL(dir + '/'))).toThrow();
      writeFileSync(join(dir, 'profile.json'), JSON.stringify(raw()));
      writeFileSync(
        join(dir, 'active.json'),
        JSON.stringify({ id: 'nsct-2027', version: 'other-version', profileFile: 'profile.json' }),
      );
      expect(() => loadActiveFramework(pathToFileURL(dir + '/'))).toThrow(
        'Active exam source/version mismatch',
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it('requires authentication and serves source facts without question keys or a fake attempt', async () => {
    const app = createApp({
      config: loadConfig({ APP_ENV: 'test' }),
      profiles: { consume: async () => true } as unknown as ProfileRepository,
      identities: {
        verify: async () => ({
          uid: 'framework-reader',
          email: null,
          emailVerified: false,
          displayName: 'Reader',
          authTime: 1,
          capabilities: [],
        }),
        revoke: async () => {},
      },
      logger: pino({ level: 'silent' }),
    });
    expect((await request(app).get('/api/v1/exam-frameworks/active')).status).toBe(401);
    const response = await request(app)
      .get('/api/v1/exam-frameworks/active')
      .auth('synthetic-token', { type: 'bearer' });
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.data.version).toBe('framework-v1');
    expect(response.body.data.partA.fixedQuestionCount).toBeNull();
    expect(response.body.data).not.toHaveProperty('questions');
    expect(response.body.data).not.toHaveProperty('answerKey');
  });
});
