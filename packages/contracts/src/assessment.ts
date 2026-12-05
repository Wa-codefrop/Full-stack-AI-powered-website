import { z } from 'zod';
import { curriculumIdSchema, programmeSchema } from './learning.js';

export const assessmentIdSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{0,95}$/);
export const nsctBlueprintInputSchema = z
  .object({
    programme: programmeSchema,
    questionCount: z.number().int().min(50).max(70),
  })
  .strict();
export const cognitiveLevelSchema = z.enum(['Understand', 'Apply', 'Analyze', 'Evaluate']);
export const partAGraduateAttributeSchema = z.enum(['GA2', 'GA3', 'GA4', 'GA5']);

export const objectiveQuestionSchema = z
  .object({
    id: assessmentIdSchema,
    version: assessmentIdSchema,
    courseId: assessmentIdSchema,
    topicId: assessmentIdSchema,
    kind: z.enum(['single', 'multiple', 'true-false', 'scenario', 'code-output', 'debugging']),
    prompt: z.string().trim().min(10).max(6000),
    options: z
      .array(
        z
          .object({
            id: assessmentIdSchema,
            text: z.string().trim().min(1).max(2000),
          })
          .strict(),
      )
      .min(2)
      .max(6),
    maxMarks: z.number().int().min(1).max(100),
    cognitiveLevel: cognitiveLevelSchema,
    graduateAttribute: partAGraduateAttributeSchema,
    provenance: z.enum(['authored-practice', 'ai-assisted-practice']),
  })
  .strict()
  .superRefine((value, context) => {
    const fail = (message: string) => context.addIssue({ code: 'custom', message });
    if (new Set(value.options.map((option) => option.id)).size !== value.options.length)
      fail('Option identifiers must be unique.');
    const normalized = value.options.map((option) => normalizedAssessmentText(option.text));
    if (new Set(normalized).size !== normalized.length) fail('Duplicate option text.');
    if (
      value.kind === 'true-false' &&
      (value.options.length !== 2 || !['false|true', 'true|false'].includes(normalized.join('|')))
    )
      fail('True/false questions need exactly the True and False options.');
  });
export function normalizedAssessmentText(text: string) {
  return text.normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim();
}
export const objectiveAnswerSchema = z
  .object({
    selectedOptionIds: z.array(assessmentIdSchema).max(6),
  })
  .strict()
  .superRefine((value, context) => {
    if (new Set(value.selectedOptionIds).size !== value.selectedOptionIds.length)
      context.addIssue({ code: 'custom', message: 'Duplicate selected option.' });
  });

export const assessmentRubricSchema = z
  .object({
    id: assessmentIdSchema,
    version: assessmentIdSchema,
    kind: z.enum(['short-answer', 'practical', 'programming', 'interview']),
    criteria: z
      .array(
        z
          .object({
            id: assessmentIdSchema,
            title: z.string().trim().min(1).max(160),
            weight: z.number().int().min(1).max(100),
            levels: z.array(z.string().trim().min(1).max(1000)).length(5),
            minimumLevel: z.number().int().min(0).max(4),
          })
          .strict(),
      )
      .min(1)
      .max(10),
  })
  .strict()
  .superRefine((value, context) => {
    if (new Set(value.criteria.map((criterion) => criterion.id)).size !== value.criteria.length)
      context.addIssue({ code: 'custom', message: 'Duplicate criterion identifier.' });
    if (value.criteria.reduce((sum, criterion) => sum + criterion.weight, 0) !== 100)
      context.addIssue({ code: 'custom', message: 'Rubric weights must total 100.' });
  });
export type ObjectiveQuestion = z.infer<typeof objectiveQuestionSchema>;
export type ObjectiveAnswer = z.infer<typeof objectiveAnswerSchema>;
export type AssessmentRubric = z.infer<typeof assessmentRubricSchema>;

export const assessmentVersionRefSchema = z
  .object({ id: assessmentIdSchema, version: assessmentIdSchema })
  .strict();
export const assessmentCurriculumRefSchema = z
  .object({ id: curriculumIdSchema, version: curriculumIdSchema })
  .strict();
export const subjectiveQuestionSchema = z
  .object({
    id: assessmentIdSchema,
    version: assessmentIdSchema,
    courseId: assessmentIdSchema,
    topicId: assessmentIdSchema,
    kind: z.enum(['short-answer', 'practical', 'programming', 'interview']),
    prompt: z.string().trim().min(10).max(6000),
    maxMarks: z.number().int().min(1).max(100),
    cognitiveLevel: cognitiveLevelSchema,
    graduateAttribute: partAGraduateAttributeSchema,
    provenance: z.enum(['authored-practice', 'ai-assisted-practice']),
    rubric: assessmentVersionRefSchema,
  })
  .strict();
export const assessmentQuestionSchema = z.union([
  objectiveQuestionSchema,
  subjectiveQuestionSchema,
]);
export const rubricPublicationSchema = z
  .object({
    curriculum: assessmentCurriculumRefSchema,
    courseId: assessmentIdSchema,
    topicId: assessmentIdSchema,
    rubric: assessmentRubricSchema,
    reviewed: z.literal(true),
  })
  .strict();
export const bankPublicationSchema = z
  .object({
    id: assessmentIdSchema,
    version: assessmentIdSchema,
    title: z.string().trim().min(1).max(160),
    curriculum: assessmentCurriculumRefSchema,
    questions: z.array(assessmentVersionRefSchema).min(1).max(250),
    reviewed: z.literal(true),
  })
  .strict()
  .superRefine((value, context) => {
    if (new Set(value.questions.map((item) => item.id)).size !== value.questions.length)
      context.addIssue({
        code: 'custom',
        message: 'A bank may contain only one version of each question.',
      });
  });
export const assessmentPublicationMetadataSchema = z
  .object({
    id: assessmentIdSchema,
    version: assessmentIdSchema,
    curriculum: assessmentCurriculumRefSchema,
    publishedAt: z.string().datetime(),
  })
  .strict();
export const assessmentBankMetadataSchema = assessmentPublicationMetadataSchema
  .extend({
    title: z.string().min(1).max(160),
    questionCount: z.number().int().min(1).max(250),
    objectiveCount: z.number().int().min(0).max(250),
    subjectiveCount: z.number().int().min(0).max(250),
  })
  .superRefine((value, context) => {
    if (value.objectiveCount + value.subjectiveCount !== value.questionCount)
      context.addIssue({ code: 'custom', message: 'Invalid bank counts.' });
  });
export type AssessmentQuestion = z.infer<typeof assessmentQuestionSchema>;
export type RubricPublication = z.infer<typeof rubricPublicationSchema>;
export type BankPublication = z.infer<typeof bankPublicationSchema>;
export type AssessmentPublicationMetadata = z.infer<typeof assessmentPublicationMetadataSchema>;
export type AssessmentBankMetadata = z.infer<typeof assessmentBankMetadataSchema>;
