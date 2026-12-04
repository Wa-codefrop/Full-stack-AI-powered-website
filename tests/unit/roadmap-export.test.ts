import { describe, it, expect } from 'vitest';
import { roadmapSvg } from '../../apps/web/src/pages/roadmaps/export.js';
import { plan, task } from '../fixtures/roadmap.js';
import type { Roadmap } from '../../packages/contracts/src/roadmap.js';

describe('standalone image export', () => {
  it('escapes goal/task XML and includes long titles and every task without active markup', () => {
    const input = plan({ title: 'Goal <script> & "quote"', objective: 'Keep this text safe' });
    const value: Roadmap = {
      id: '00000000-0000-4000-8000-000000000000',
      revision: 1,
      input,
      status: 'active',
      tasks: [
        task('first', { title: '<script>alert(1)</script>', subtopics: ['A & B'] }),
        task('last', { title: 'β'.repeat(3000), status: 'excluded' }),
      ],
      result: {
        feasible: false,
        requiredMinutes: 60,
        availableMinutes: 0,
        scheduledMinutes: 0,
        remainingMinutes: 60,
        unscheduled: [{ taskId: 'first', minutes: 60, reason: 'capacity' }],
        warnings: ['Source exclusions need review.'],
        alternatives: [],
      },
      createdAt: '2028-02-28T00:00:00Z',
      updatedAt: '2028-02-28T00:00:00Z',
      aiAdvice: null,
    };
    const image = roadmapSvg(value);
    expect(image).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(image).not.toContain('<script>');
    expect(image).toContain('&lt;script&gt;');
    expect(image).toContain('A &amp; B');
    expect((image.match(/β/g) ?? []).length).toBe(3000);
    expect(image).toContain('EXCLUDED');
  });
});
