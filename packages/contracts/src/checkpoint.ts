import { z } from 'zod';
import {
  assessmentCurriculumRefSchema,
  assessmentIdSchema,
  assessmentVersionRefSchema,
} from './assessment.js';
import { attemptAnswerSchema } from './assessment-attempt.js';

// A definition is data, not authority: only a verified curriculum publisher may approve it.
export const checkpointDefinitionSchema = z
  .object({
    id: assessmentIdSchema,
    version: assessmentIdSchema,
    curriculum: assessmentCurriculumRefSchema,
    courseId: assessmentIdSchema,
    topicId: assessmentIdSchema,
    bank: assessmentVersionRefSchema,
    objectiveQuestions: z.array(assessmentVersionRefSchema).min(1).max(50),
    practicalQuestions: z.array(assessmentVersionRefSchema).min(1).max(10),
    minimumObjectivePercentage: z.number().int().min(1).max(100).default(80),
    minimumPracticalPercentage: z.number().int().min(1).max(100).default(80),
    durationMinutes: z.number().int().min(1).max(180).default(30),
    reviewed: z.literal(true),
  })
  .strict()
  .superRefine((value, context) => {
    const refs = [...value.objectiveQuestions, ...value.practicalQuestions];
    if (new Set(refs.map((ref) => ref.id)).size !== refs.length)
      context.addIssue({ code: 'custom', message: 'Checkpoint questions must be distinct.' });
  });
export const checkpointAnswersSchema = z
  .array(attemptAnswerSchema)
  .max(60)
  .refine(
    (answers) => new Set(answers.map((answer) => answer.questionId)).size === answers.length,
    'Duplicate checkpoint response.',
  );
const rating = z
  .object({
    criterionId: assessmentIdSchema,
    level: z.number().int().min(0).max(4),
    explanation: z.string().trim().min(1).max(1200),
    evidence: z
      .array(
        z
          .object({
            // Exact JavaScript UTF-16 offsets into the untrimmed submitted response.
            start: z.number().int().min(0).max(6000),
            end: z.number().int().min(1).max(6000),
            quote: z.string().min(1).max(2000),
          })
          .strict(),
      )
      .max(3),
  })
  .strict();
const evaluation = {
  evaluationId: z.string().uuid(),
  ratings: z
    .array(rating)
    .min(1)
    .max(10)
    .refine(
      (ratings) => new Set(ratings.map((r) => r.criterionId)).size === ratings.length,
      'Duplicate rubric rating.',
    ),
};
// Internal evaluator output contract. There is no student-facing evaluation/score setter.
export const practicalEvaluationSchema = z.discriminatedUnion('assistance', [
  z.object({ ...evaluation, assistance: z.literal('human-reviewed') }).strict(),
  z
    .object({
      ...evaluation,
      assistance: z.literal('ai-assisted'),
      providerId: z.string().trim().min(1).max(100),
      model: z.string().trim().min(1).max(200),
    })
    .strict(),
]);
export const checkpointEvaluationsSchema = z
  .array(
    z
      .object({
        question: assessmentVersionRefSchema,
        rubric: assessmentVersionRefSchema,
        responseDigest: z.string().regex(/^[a-f0-9]{64}$/),
        evaluation: practicalEvaluationSchema,
      })
      .strict(),
  )
  .max(10)
  .refine(
    (values) =>
      new Set(values.map((v) => v.question.id)).size === values.length &&
      new Set(values.map((v) => v.evaluation.evaluationId)).size === values.length,
    'Duplicate practical question or evaluation identifier.',
  );
export type CheckpointDefinition = z.infer<typeof checkpointDefinitionSchema>;
export type PracticalEvaluation = z.infer<typeof practicalEvaluationSchema>;
export type CheckpointOutcome = 'needs-corrective-practice' | 'pending-practical-review' | 'passed';

const fields = checkpointDefinitionSchema.shape;
export const checkpointMetadataSchema = z
  .object({
    id: fields.id,
    version: fields.version,
    curriculum: fields.curriculum,
    courseId: fields.courseId,
    topicId: fields.topicId,
    bank: fields.bank,
    minimumObjectivePercentage: fields.minimumObjectivePercentage,
    minimumPracticalPercentage: fields.minimumPracticalPercentage,
    durationMinutes: fields.durationMinutes,
    objectiveCount: z.number().int().min(1).max(50),
    practicalCount: z.number().int().min(1).max(10),
    approvedAt: z.string().datetime(),
  })
  .strict();
export type CheckpointMetadata = z.infer<typeof checkpointMetadataSchema>;
