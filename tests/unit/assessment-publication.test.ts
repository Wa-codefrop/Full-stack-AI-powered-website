import { describe, expect, it } from 'vitest';
import {
  bankPublicationSchema,
  subjectiveQuestionSchema,
} from '../../packages/contracts/src/index.js';
import {
  questionPublicationSchema,
  requireAssessmentPublisher,
  validateAssessmentMembership,
} from '../../apps/api/src/assessments/publication-policy.js';
import {
  assessmentCurriculum,
  bankPublication,
  objectivePublication,
  rubricPublication,
  subjectivePublication,
} from '../fixtures/assessment-publications.js';
import type { Identity } from '../../apps/api/src/domain.js';
import {
  assessmentBankMetadataSchema,
  objectiveAnswerSchema,
} from '../../packages/contracts/src/assessment.js';

const publisher: Identity = {
  uid: 'synthetic-publisher',
  email: 'publisher@example.test',
  emailVerified: true,
  displayName: 'Publisher',
  authTime: 0,
  capabilities: ['assessment:publish'],
};
describe('assessment publication boundaries', () => {
  it('rejects duplicated selections at the public answer contract boundary', () => {
    expect(objectiveAnswerSchema.safeParse({ selectedOptionIds: ['a', 'a'] }).success).toBe(false);
    expect(objectiveAnswerSchema.safeParse({ selectedOptionIds: ['a', 'b'] }).success).toBe(true);
  });
  it('validates published metadata counts and rejects private-field additions', () => {
    const value = {
      id: 'bank',
      version: 'v1',
      curriculum: { id: 'synthetic-memory', version: 'v1' },
      publishedAt: '2026-12-05T00:00:00Z',
      title: 'Practice bank',
      questionCount: 1,
      objectiveCount: 1,
      subjectiveCount: 0,
    };
    expect(assessmentBankMetadataSchema.safeParse(value).success).toBe(true);
    expect(assessmentBankMetadataSchema.safeParse({ ...value, subjectiveCount: 1 }).success).toBe(
      false,
    );
    expect(
      assessmentBankMetadataSchema.safeParse({ ...value, digest: 'private-hash' }).success,
    ).toBe(false);
  });
  it.each(['short-answer', 'practical', 'programming', 'interview'] as const)(
    'supports reviewed %s definitions with immutable rubric references',
    (kind) => {
      const rubric = rubricPublication(),
        q = subjectivePublication(rubric.rubric);
      expect(subjectiveQuestionSchema.parse({ ...q.question, kind }).rubric).toEqual({
        id: rubric.rubric.id,
        version: 'v1',
      });
    },
  );
  it.each([
    { capabilities: [] },
    { capabilities: ['curriculum:publish'] },
    { capabilities: ['operations:read'] },
    { emailVerified: false },
  ])('rejects an insufficient publisher identity %j', (patch) => {
    expect(() => requireAssessmentPublisher({ ...publisher, ...patch })).toThrow(
      'publisher capability',
    );
  });
  it('accepts the exact scoped publisher and validates course/topic membership', () => {
    expect(() => requireAssessmentPublisher(publisher)).not.toThrow();
    expect(() =>
      validateAssessmentMembership(assessmentCurriculum(), {
        courseId: 'foundations',
        topicId: 'topic-1',
      }),
    ).not.toThrow();
    for (const item of [
      { courseId: 'unknown', topicId: 'topic-1' },
      { courseId: 'foundations', topicId: 'unknown' },
    ])
      expect(() => validateAssessmentMembership(assessmentCurriculum(), item)).toThrow(
        'course and topic',
      );
  });
  it.each([
    { reviewed: false },
    { reviewerUid: 'forged-editor' },
    { ownerId: 'another-owner' },
    { score: 100 },
    { key: ['unknown'] },
    { key: ['b', 'b'] },
    { key: ['a', 'b'] },
    { explanation: '' },
  ])('rejects forged or incomplete objective publication %j', (patch) => {
    expect(
      questionPublicationSchema.safeParse({ ...objectivePublication(), ...patch }).success,
    ).toBe(false);
  });
  it('rejects objective keys on subjective publications and duplicate bank versions of one question', () => {
    const q = subjectivePublication(rubricPublication().rubric);
    expect(
      questionPublicationSchema.safeParse({ ...q, key: ['a'], explanation: 'forged' }).success,
    ).toBe(false);
    const bank = bankPublication([{ id: 'one', version: 'v1' }]);
    expect(
      bankPublicationSchema.safeParse({
        ...bank,
        questions: [
          { id: 'one', version: 'v1' },
          { id: 'one', version: 'v2' },
        ],
      }).success,
    ).toBe(false);
    expect(bankPublicationSchema.safeParse({ ...bank, questions: [] }).success).toBe(false);
    expect(
      bankPublicationSchema.safeParse({
        ...bank,
        questions: Array.from({ length: 251 }, (_, index) => ({ id: `q-${index}`, version: 'v1' })),
      }).success,
    ).toBe(false);
  });
});
