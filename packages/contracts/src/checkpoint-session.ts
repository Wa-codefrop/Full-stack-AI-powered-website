import { z } from 'zod';
import {
  assessmentIdSchema,
  assessmentQuestionSchema,
  assessmentRubricSchema,
  assessmentVersionRefSchema,
} from './assessment.js';
import { checkpointAnswersSchema, checkpointDefinitionSchema } from './checkpoint.js';
import { attemptSaveSchema, attemptSubmitSchema } from './assessment-attempt.js';

export const checkpointSessionCreateSchema = z
  .object({
    checkpoint: assessmentVersionRefSchema,
    memoryMapId: z.string().uuid(),
  })
  .strict();
export const checkpointSessionSaveSchema = attemptSaveSchema;
export const checkpointSessionSubmitSchema = attemptSubmitSchema;
export const checkpointSessionStateSchema = z
  .object({
    id: z.string().uuid(),
    memoryMapId: z.string().uuid(),
    definition: checkpointDefinitionSchema,
    approvedAt: z.string().datetime(),
    mode: z.literal('checkpoint'),
    policyVersion: z.literal('checkpoint-v1'),
    questions: z.array(assessmentQuestionSchema).min(2).max(60),
    rubrics: z.array(assessmentRubricSchema).min(1).max(10),
    durationSeconds: z.number().int().min(60).max(10800),
    startedAt: z.string().datetime(),
    deadlineAt: z.string().datetime(),
    status: z.enum(['active', 'submitted']),
    revision: z.number().int().min(0).max(1001),
    submittedAt: z.string().datetime().nullable(),
    submissionReason: z.enum(['manual', 'deadline']).nullable(),
    answers: checkpointAnswersSchema,
    flaggedQuestionIds: z
      .array(assessmentIdSchema)
      .max(60)
      .refine((ids) => new Set(ids).size === ids.length, 'Duplicate question flag.'),
  })
  .strict();
export const checkpointSubmissionSchema = z
  .object({
    gradingVersion: z.literal('checkpoint-v1'),
    submittedAt: z.string().datetime(),
    elapsedSeconds: z.number().int().min(0).max(10800),
    objective: z
      .object({
        earnedUnits: z.number().int().min(0).max(500000),
        possibleUnits: z.number().int().positive().max(500000),
        percentage: z.number().min(0).max(100),
        correct: z.number().int().min(0).max(50),
        incorrect: z.number().int().min(0).max(50),
        unanswered: z.number().int().min(0).max(50),
        passed: z.boolean(),
      })
      .strict(),
    outcome: z.enum(['needs-corrective-practice', 'pending-practical-review']),
    evaluationStatus: z.literal('not-evaluated'),
    pendingPracticalCount: z.number().int().min(1).max(10),
    masteryAwarded: z.literal(false),
    questions: z
      .array(
        z
          .object({
            questionId: assessmentIdSchema,
            outcome: z.enum(['correct', 'incorrect', 'unanswered']),
            earnedUnits: z.number().int().min(0).max(10000),
            possibleUnits: z.literal(10000),
            correctOptionIds: z.array(assessmentIdSchema).min(1).max(6),
            explanation: z.string().min(1).max(6000),
          })
          .strict(),
      )
      .min(1)
      .max(50),
  })
  .strict();
export const checkpointSessionViewSchema = checkpointSessionStateSchema
  .extend({
    result: checkpointSubmissionSchema.nullable(),
    serverTime: z.string().datetime(),
  })
  .superRefine((value, context) => {
    if (
      (value.status === 'active' && value.result !== null) ||
      (value.status === 'submitted' && value.result === null)
    )
      context.addIssue({
        code: 'custom',
        message: 'Checkpoint results require authoritative submission.',
      });
  });
export const checkpointSessionSummarySchema = z
  .object({
    id: z.string().uuid(),
    checkpoint: assessmentVersionRefSchema,
    memoryMapId: z.string().uuid(),
    status: z.enum(['active', 'submitted']),
    revision: z.number().int().min(0).max(1001),
    startedAt: z.string().datetime(),
    deadlineAt: z.string().datetime(),
    submittedAt: z.string().datetime().nullable(),
    objectivePercentage: z.number().min(0).max(100).nullable(),
    outcome: z.enum(['needs-corrective-practice', 'pending-practical-review']).nullable(),
  })
  .strict();
export type CheckpointSessionState = z.infer<typeof checkpointSessionStateSchema>;
export type CheckpointSessionView = z.infer<typeof checkpointSessionViewSchema>;
