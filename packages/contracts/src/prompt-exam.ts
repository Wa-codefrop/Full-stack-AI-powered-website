import { z } from 'zod';
import { assessmentIdSchema, assessmentVersionRefSchema } from './assessment.js';
export const promptTaskSchema = z
  .object({
    id: assessmentIdSchema,
    version: assessmentIdSchema,
    title: z.string().trim().min(1).max(160),
    scenario: z.string().trim().min(20).max(12000),
    instructions: z.string().trim().min(20).max(6000),
    rubric: z.object({ id: z.literal('nsct-2027'), version: z.literal('framework-v1') }).strict(),
    provenance: z.enum(['human-authored-practice', 'ai-assisted-practice', 'source-sample']),
    sourceNote: z.string().trim().min(1).max(1000),
    reviewed: z.literal(true),
    indicatorDescriptors: z.record(
      z.string().regex(/^C[1-5]\.[a-g]$/),
      z.string().trim().min(10).max(1500),
    ),
  })
  .strict();
export const promptStartSchema = z
  .object({ task: assessmentVersionRefSchema, partAAttemptId: z.string().uuid().optional() })
  .strict();
export const promptPatchSchema = z
  .object({ expectedRevision: z.number().int().min(0).max(1000), text: z.string().max(12000) })
  .strict();
export const promptStateSchema = z
  .object({
    id: z.string().uuid(),
    task: promptTaskSchema,
    partAAttemptId: z.string().uuid().nullable(),
    startedAt: z.string().datetime(),
    deadlineAt: z.string().datetime(),
    submittedAt: z.string().datetime().nullable(),
    status: z.enum(['writing', 'submitted']),
    revision: z.number().int().min(0).max(1001),
    text: z.string().max(12000),
    rubricVersion: z.literal('framework-v1'),
    submissionReason: z.enum(['manual', 'deadline']).nullable(),
  })
  .strict();
const evidence = z
  .object({
    indicatorId: z.string().regex(/^C[1-5]\.[a-g]$/),
    start: z.number().int().min(0).max(12000),
    end: z.number().int().min(1).max(12000),
    quote: z.string().min(1).max(1000),
  })
  .strict();
export const promptRatingSchema = z
  .object({
    criteria: z
      .array(
        z
          .object({
            criterionId: z.enum(['C1', 'C2', 'C3', 'C4', 'C5']),
            indicators: z.array(evidence).max(7),
            clearTechnicalError: z.boolean(),
            genericOnly: z.boolean(),
            confidence: z.number().min(0).max(1),
            explanation: z.string().trim().min(1).max(1200),
          })
          .strict(),
      )
      .length(5),
    offTopic: z.boolean(),
    examinerDirectedText: z.boolean(),
  })
  .strict();
export const promptRunSchema = z
  .object({
    id: z.string().uuid(),
    assistance: z.enum(['ai-assisted', 'human-reviewed']),
    providerId: z.string().min(1).max(100).nullable(),
    model: z.string().min(1).max(200).nullable(),
    rating: promptRatingSchema,
  })
  .strict();
export const promptRunsSchema = z
  .array(promptRunSchema)
  .length(2)
  .refine((v) => v[0]!.id !== v[1]!.id, 'Independent evaluation identifiers required.');
export type PromptState = z.infer<typeof promptStateSchema>;
export type PromptTask = z.infer<typeof promptTaskSchema>;
