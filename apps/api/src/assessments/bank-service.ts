import { z } from 'zod';
import {
  assessmentVersionRefSchema,
  bankPublicationSchema,
  rubricPublicationSchema,
  curriculumSchema,
} from '@competencyprep/contracts';
import { ApiError, type Identity } from '../domain.js';
import type { CurriculumCatalogue } from '../learning/catalogue.js';
import type { AssessmentBankRepository } from './bank-repository.js';
import {
  questionPublicationSchema,
  requireAssessmentPublisher,
  validateAssessmentMembership,
} from './publication-policy.js';

export function assessmentBankService(
  repository: AssessmentBankRepository,
  catalogue: CurriculumCatalogue,
) {
  async function context(
    identity: Identity,
    value: { curriculum: { id: string; version: string } },
  ) {
    requireAssessmentPublisher(identity);
    const parsed = curriculumSchema.safeParse(
      await catalogue.get(value.curriculum.id, value.curriculum.version),
    );
    if (
      !parsed.success ||
      parsed.data.id !== value.curriculum.id ||
      parsed.data.version !== value.curriculum.version
    )
      throw new ApiError(
        503,
        'ASSESSMENT_DATA_INVALID',
        'The selected curriculum version is unavailable.',
      );
    return parsed.data;
  }
  return {
    async publishQuestion(identity: Identity, body: unknown, requestId: string, key: string) {
      requireAssessmentPublisher(identity);
      const value = questionPublicationSchema.parse(body);
      const curriculum = await context(identity, value);
      validateAssessmentMembership(curriculum, value.question);
      if ('key' in value) value.key.sort();
      return repository.publishQuestion(identity, value, requestId, z.string().uuid().parse(key));
    },
    async publishRubric(identity: Identity, body: unknown, requestId: string, key: string) {
      requireAssessmentPublisher(identity);
      const value = rubricPublicationSchema.parse(body);
      validateAssessmentMembership(await context(identity, value), value);
      return repository.publishRubric(identity, value, requestId, z.string().uuid().parse(key));
    },
    async publishBank(identity: Identity, body: unknown, requestId: string, key: string) {
      requireAssessmentPublisher(identity);
      const value = bankPublicationSchema.parse(body);
      await context(identity, value);
      value.questions.sort((a, b) => a.id.localeCompare(b.id));
      return repository.publishBank(identity, value, requestId, z.string().uuid().parse(key));
    },
    async getPublication(
      identity: Identity,
      kind: 'question' | 'rubric',
      id: unknown,
      version: unknown,
    ) {
      requireAssessmentPublisher(identity);
      return repository.getMetadata(kind, assessmentVersionRefSchema.parse({ id, version }));
    },
    async getBank(id: unknown, version: unknown) {
      return repository.getBank(assessmentVersionRefSchema.parse({ id, version }));
    },
    async listBanks(query: unknown) {
      const input = z
        .object({
          limit: z.coerce.number().int().min(1).max(50).default(20),
          cursor: z
            .string()
            .regex(/^[a-f0-9]{64}$/)
            .optional(),
        })
        .strict()
        .parse(query);
      return repository.listBanks(input.limit, input.cursor);
    },
  };
}
export type AssessmentBankService = ReturnType<typeof assessmentBankService>;
