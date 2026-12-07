import { randomUUID } from 'node:crypto';
import {
  promptTaskSchema,
  promptStateSchema,
  promptRatingSchema,
} from '../../packages/contracts/src/index.js';
import { activeExamFramework } from '../../apps/api/src/exams/framework.js';
export function promptFixture() {
  const text =
      'Request architecture models, quantitative thresholds, evidence of failure, inclusive safety testing and justified tools with limits.',
    task = promptTaskSchema.parse({
      id: `task-${randomUUID()}`,
      version: 'v1',
      title: 'Synthetic reviewed prompt task',
      scenario:
        'Synthetic district needs a reliable, inclusive warning system under a stated budget and maintenance constraint.',
      instructions:
        'Write an English prompt requesting an evidence-based design and its evaluation. Do not generate the design itself.',
      rubric: { id: 'nsct-2027', version: 'framework-v1' },
      provenance: 'human-authored-practice',
      sourceNote: 'Synthetic local testing only; no official question claim.',
      reviewed: true,
      indicatorDescriptors: Object.fromEntries(
        activeExamFramework.partB.rubric.criteria.flatMap((c) =>
          c.indicators.map((id) => [
            id,
            `Synthetic observable request corresponding to ${id}; validate against this scenario.`,
          ]),
        ),
      ),
    }),
    rating = promptRatingSchema.parse({
      criteria: activeExamFramework.partB.rubric.criteria.map((c) => ({
        criterionId: c.id,
        indicators: c.indicators.map((indicatorId) => ({
          indicatorId,
          start: 0,
          end: 7,
          quote: 'Request',
        })),
        clearTechnicalError: false,
        genericOnly: false,
        confidence: 1,
        explanation: 'Synthetic indicator evidence for protocol tests only.',
      })),
      offTopic: false,
      examinerDirectedText: false,
    }),
    state = promptStateSchema.parse({
      id: randomUUID(),
      task,
      partAAttemptId: null,
      startedAt: '2026-12-06T10:00:00Z',
      deadlineAt: '2026-12-06T10:30:00Z',
      status: 'submitted',
      submittedAt: '2026-12-06T10:20:00Z',
      revision: 1,
      text,
      rubricVersion: 'framework-v1',
      submissionReason: 'manual',
    }),
    runs = [0, 1].map(() => ({
      id: randomUUID(),
      assistance: 'ai-assisted' as const,
      providerId: 'synthetic',
      model: 'synthetic/model',
      rating: structuredClone(rating),
    }));
  return { text, task, rating, state, runs };
}
