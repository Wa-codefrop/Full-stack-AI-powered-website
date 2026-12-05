import { z } from 'zod';
import {
  assessmentCurriculumRefSchema,
  assessmentQuestionSchema,
  objectiveQuestionSchema,
  subjectiveQuestionSchema,
  type AssessmentQuestion,
  type Curriculum,
} from '@competencyprep/contracts';
import { ApiError, type Identity } from '../domain.js';
import { bankQuestionSchema } from './questions.js';

// Answer-key input is an API-only schema, never part of browser contracts.
export const questionPublicationSchema = z
  .union([
    z
      .object({
        curriculum: assessmentCurriculumRefSchema,
        question: objectiveQuestionSchema,
        key: z.array(z.string()).min(1).max(6).meta({ writeOnly: true }),
        explanation: z.string().trim().min(1).max(6000).meta({ writeOnly: true }),
        reviewed: z.literal(true),
      })
      .strict(),
    z
      .object({
        curriculum: assessmentCurriculumRefSchema,
        question: subjectiveQuestionSchema,
        reviewed: z.literal(true),
      })
      .strict(),
  ])
  .superRefine((value, context) => {
    if ('key' in value) {
      const parsed = bankQuestionSchema.safeParse({
        question: value.question,
        key: value.key,
        explanation: value.explanation,
        review: { status: 'draft' },
      });
      if (!parsed.success)
        context.addIssue({ code: 'custom', message: 'Invalid objective answer key.' });
    }
  });
export type QuestionPublication = z.infer<typeof questionPublicationSchema>;
export const storedPublicQuestionSchema = z
  .object({
    curriculum: assessmentCurriculumRefSchema,
    question: assessmentQuestionSchema,
  })
  .strict();

export function requireAssessmentPublisher(identity: Identity) {
  if (!identity.emailVerified || !identity.capabilities.includes('assessment:publish'))
    throw new ApiError(403, 'FORBIDDEN', 'A verified assessment publisher capability is required.');
}
export function validateAssessmentMembership(
  curriculum: Curriculum,
  item: Pick<AssessmentQuestion, 'courseId' | 'topicId'>,
) {
  if (
    !curriculum.courses.some(
      (course) =>
        course.id === item.courseId && course.topics.some((topic) => topic.id === item.topicId),
    )
  )
    throw new ApiError(
      400,
      'ASSESSMENT_SOURCE_MISMATCH',
      'The course and topic must belong to the selected curriculum version.',
    );
}
