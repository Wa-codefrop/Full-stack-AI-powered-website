import { describe, it, expect } from 'vitest';
import { checkpointMetadataSchema } from '../../packages/contracts/src/checkpoint.js';
import { canonicalCheckpointDefinition } from '../../apps/api/src/assessments/checkpoint-policy.js';
import { checkpointFixture } from '../fixtures/checkpoint.js';

describe('checkpoint publication contracts', () => {
  it('canonicalizes unordered requirements and defaults without changing source input', () => {
    const f = checkpointFixture(),
      original = structuredClone(f.definition);
    const first = canonicalCheckpointDefinition(f.definition);
    expect(
      canonicalCheckpointDefinition({
        ...f.definition,
        objectiveQuestions: [...f.definition.objectiveQuestions].reverse(),
        minimumObjectivePercentage: 80,
      }),
    ).toEqual(first);
    expect(f.definition).toEqual(original);
  });
  it('separates shared metadata from protected requirement references and private content', () => {
    const {
      objectiveQuestions,
      practicalQuestions,
      reviewed: _reviewed,
      ...fields
    } = canonicalCheckpointDefinition(checkpointFixture().definition);
    void _reviewed;
    const metadata = {
      ...fields,
      objectiveCount: objectiveQuestions.length,
      practicalCount: practicalQuestions.length,
      approvedAt: '2026-12-06T09:00:00Z',
    };
    expect(checkpointMetadataSchema.parse(metadata)).toEqual(metadata);
    for (const extra of [
      { objectiveQuestions },
      { practicalQuestions },
      { reviewerUid: 'admin' },
      { key: ['b'] },
      { digest: 'x' },
    ])
      expect(checkpointMetadataSchema.safeParse({ ...metadata, ...extra }).success).toBe(false);
    for (const patch of [
      { objectiveCount: 0 },
      { objectiveCount: 51 },
      { practicalCount: 0 },
      { practicalCount: 11 },
      { approvedAt: 'bad' },
    ])
      expect(checkpointMetadataSchema.safeParse({ ...metadata, ...patch }).success).toBe(false);
  });
});
