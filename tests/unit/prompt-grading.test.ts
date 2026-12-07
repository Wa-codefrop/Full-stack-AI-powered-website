import { describe, it, expect } from 'vitest';
import { promptFixture } from '../fixtures/prompt-exam.js';
import { gradePrompt, gradePromptRun } from '../../apps/api/src/assessments/prompt-grading.js';
import { promptPatchSchema, promptStartSchema } from '../../packages/contracts/src/index.js';
describe('source-backed prompt arithmetic and evidence', () => {
  it('requires a trusted server sampling decision rather than a candidate-chosen UUID', () => {
    const f = promptFixture();
    expect(gradePrompt(f.state, f.runs, true).flags).toContain('random_moderation_sample');
    expect(gradePrompt(f.state, f.runs, false).flags).not.toContain('random_moderation_sample');
  });
  it('computes five criteria, separate marks, bands and Part B-only GA in code', () => {
    const f = promptFixture(),
      r = gradePrompt(f.state, f.runs);
    expect(r.totalMarks).toBe(100);
    expect(r.band).toBe('Distinguished');
    expect(r.overallPass).toBeNull();
    expect(r.combinedScore).toBeNull();
    expect(r.gaAttainment).toEqual({ GA1: true, GA2: true, GA3: true, GA4: true });
    expect(r.criteria.map((c) => c.marks)).toEqual([20, 25, 25, 20, 10]);
  });
  it.each([0, 1, 2, 3, 4])('requires exact source indicator minima for C5 level %i', (level) => {
    const f = promptFixture(),
      c = f.rating.criteria[4]!;
    c.indicators = c.indicators.slice(0, [0, 1, 3, 4, 5][level]);
    expect(gradePromptRun(f.text, f.rating)[4]!.level).toBe(level);
  });
  it.each(['C1', 'C2', 'C3', 'C4'])('missing mandatory indicators caps %s', (id) => {
    const f = promptFixture(),
      c = f.rating.criteria.find((c) => c.criterionId === id)!;
    c.indicators = c.indicators.filter(
      (i) => !['C1.b', 'C2.b', 'C2.c', 'C3.c', 'C4.c'].includes(i.indicatorId),
    );
    expect(gradePromptRun(f.text, f.rating).find((c) => c.criterionId === id)!.level).toBeLessThan(
      3,
    );
  });
  it('caps technical errors at three and generic C1/C4 at one, including absent credited indicators', () => {
    const f = promptFixture();
    f.rating.criteria.forEach((c) => (c.clearTechnicalError = true));
    expect(gradePromptRun(f.text, f.rating).every((c) => c.level === 3)).toBe(true);
    f.rating.criteria[0]!.genericOnly = true;
    f.rating.criteria[0]!.indicators = [];
    expect(gradePromptRun(f.text, f.rating)[0]!.level).toBe(1);
  });
  it.each([
    'bad-quote',
    'reversed',
    'outside',
    'wrong-indicator',
    'duplicate-indicator',
    'long-quote',
    'duplicate-criterion',
  ])('rejects invalid evidence %s', (kind) => {
    const f = promptFixture(),
      c = f.rating.criteria[0]!,
      e = c.indicators[0]!;
    if (kind === 'bad-quote') e.quote = 'invented';
    if (kind === 'reversed') e.end = 0;
    if (kind === 'outside') e.end = 12000;
    if (kind === 'wrong-indicator') e.indicatorId = 'C2.a';
    if (kind === 'duplicate-indicator') c.indicators.push({ ...e });
    if (kind === 'long-quote') {
      const text = Array(26).fill('word').join(' ');
      e.quote = text;
      e.end = text.length;
      expect(() => gradePromptRun(text, f.rating)).toThrow();
      return;
    }
    if (kind === 'duplicate-criterion') f.rating.criteria[1]!.criterionId = 'C1';
    expect(() => gradePromptRun(f.text, f.rating)).toThrow();
  });
  it('preserves exact UTF-16 quote offsets through emoji', () => {
    const f = promptFixture(),
      text = '🙂Request';
    f.rating.criteria.forEach((c) =>
      c.indicators.forEach((i) => {
        i.start = 2;
        i.end = 9;
      }),
    );
    expect(gradePromptRun(text, f.rating).every((c) => c.level === 4)).toBe(true);
  });
  it('averages agreeing levels and flags disagreements and low confidence without inventing a final decision', () => {
    const f = promptFixture();
    f.runs[1]!.rating.criteria[0]!.indicators = [];
    f.runs[0]!.rating.criteria[1]!.confidence = 0.4;
    const g = gradePrompt(f.state, f.runs);
    expect(g.criteria[0]!.level).toBe(2);
    expect(g.totalMarks).toBe(90);
    expect(g.flags).toContain('criterion_run_difference_over_1_level');
    expect(g.flags).toContain('low_confidence');
    expect(g.status).toBe('pending-human-moderation');
  });
  it('zeroes blank/off-topic runs and flags examiner direction and copied scenario in code', () => {
    const f = promptFixture();
    f.runs.forEach((r) => {
      r.rating.offTopic = true;
      r.rating.examinerDirectedText = true;
    });
    const text = f.state.task.scenario;
    f.runs.forEach((r) => r.rating.criteria.forEach((c) => (c.indicators = [])));
    const g = gradePrompt({ ...f.state, text }, f.runs);
    expect(g.totalMarks).toBe(0);
    expect(g.flags).toEqual(
      expect.arrayContaining([
        'blank_or_off_topic',
        'examiner_directed_text',
        'copied_scenario_share_over_50_percent',
      ]),
    );
  });
  it('flags scores within three marks of band boundaries and does not reward length', () => {
    const f = promptFixture();
    f.runs.forEach((r) => r.rating.criteria.forEach((c) => (c.clearTechnicalError = true)));
    const g = gradePrompt(f.state, f.runs);
    expect(g.totalMarks).toBe(75);
    expect(g.lengthScored).toBe(false);
    f.runs.forEach((r) => (r.rating.criteria[4]!.clearTechnicalError = false));
    expect(gradePrompt(f.state, f.runs).flags).toContain('band_boundary');
  });
  it('rejects candidate scores, timer resets and non-plaintext records', () => {
    expect(
      promptPatchSchema.safeParse({ expectedRevision: 0, text: 'ok', score: 100 }).success,
    ).toBe(false);
    expect(
      promptStartSchema.safeParse({ task: promptFixture().task, durationMinutes: 90 }).success,
    ).toBe(false);
  });
});
