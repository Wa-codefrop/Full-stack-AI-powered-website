import { describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  emptyMemory,
  proposedPolicy,
  projectProgress,
} from '../../apps/api/src/memory/progress.js';
describe('checkpoint gate provenance in memory projection', () => {
  it('does not reset revision timing from a high percentage that failed its stricter checkpoint gate', () => {
    const state = emptyMemory(),
      successfulAt = '2026-12-01T00:00:00Z';
    state.evidence = (['objective', 'practical', 'revision'] as const).map((kind) => ({
      sourceId: randomUUID(),
      kind,
      score: 100,
      gateSatisfied: true,
      misconceptions: [],
      mistakes: [],
      gradingPolicyVersion: 'checkpoint-evidence-v1',
      recordedAt: successfulAt,
    }));
    state.evidence.push({
      ...state.evidence[0]!,
      sourceId: randomUUID(),
      score: 90,
      gateSatisfied: false,
      recordedAt: '2026-12-07T00:00:00Z',
    });
    const progress = projectProgress(
      state,
      proposedPolicy,
      true,
      new Date('2026-12-07T01:00:00Z'),
      'UTC',
    );
    expect(progress.lastSuccessfulAt).toBe(successfulAt);
    expect(progress.nextRevisionOn).toBe('2026-12-08');
    expect(progress.state).not.toBe('mastered');
  });
  it.each(['objective', 'practical', 'revision'] as const)(
    'preserves a failed %s gate despite high scores and later policy changes',
    (kind) => {
      const state = emptyMemory();
      state.evidence = (['objective', 'practical', 'revision'] as const).map((k) => ({
        sourceId: randomUUID(),
        kind: k,
        score: 100,
        gateSatisfied: k !== kind,
        misconceptions: [],
        mistakes: [],
        gradingPolicyVersion: 'checkpoint-evidence-v1',
        recordedAt: '2026-12-07T00:00:00Z',
      }));
      const progress = projectProgress(
        state,
        { ...proposedPolicy, componentThreshold: 70, masteryThreshold: 70 },
        true,
        new Date('2026-12-07T01:00:00Z'),
        'UTC',
      );
      expect(progress.state).not.toBe('mastered');
      expect(progress.score).toBeLessThan(70);
      expect(progress.explanation).toContain('required checkpoint threshold');
    },
  );
  it('does not reinterpret existing trusted evidence lacking the optional checkpoint gate field', () => {
    const state = emptyMemory();
    state.evidence = (['objective', 'practical', 'revision'] as const).map((kind) => ({
      sourceId: randomUUID(),
      kind,
      score: 100,
      misconceptions: [],
      mistakes: [],
      gradingPolicyVersion: 'previous-trusted-v1',
      recordedAt: '2026-12-07T00:00:00Z',
    }));
    expect(
      projectProgress(state, proposedPolicy, true, new Date('2026-12-07T01:00:00Z'), 'UTC').state,
    ).toBe('mastered');
  });
});
