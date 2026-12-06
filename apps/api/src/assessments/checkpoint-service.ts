import { z } from 'zod';
import { assessmentVersionRefSchema } from '@competencyprep/contracts';
import type { Identity } from '../domain.js';
import type { CurriculumCatalogue } from '../learning/catalogue.js';
import type { AssessmentBankRepository } from './bank-repository.js';
import type { CheckpointRepository } from './checkpoint-repository.js';
import { canonicalCheckpointDefinition, requireCheckpointPublisher } from './checkpoint-policy.js';
import { prepareCheckpoint } from './checkpoint-grading.js';

export function checkpointService(
  repository: CheckpointRepository,
  banks: AssessmentBankRepository,
  catalogue: CurriculumCatalogue,
) {
  return {
    async publish(identity: Identity, body: unknown, key: unknown, requestId: unknown) {
      requireCheckpointPublisher(identity);
      const value = canonicalCheckpointDefinition(body);
      const existing = await repository.existing(identity, value, key, requestId);
      if (existing) return existing;
      const snapshot = await banks.loadForAttempt(value.bank),
        source = await catalogue.get(value.curriculum.id, value.curriculum.version);
      const prepared = prepareCheckpoint(identity, value, source, snapshot);
      return repository.publish(identity, prepared.definition, key, requestId);
    },
    async get(id: unknown, version: unknown) {
      return (await repository.get(assessmentVersionRefSchema.parse({ id, version }))).publication;
    },
    async inspect(identity: Identity, id: unknown, version: unknown) {
      requireCheckpointPublisher(identity);
      return repository.get(assessmentVersionRefSchema.parse({ id, version }));
    },
    async list(query: unknown) {
      const input = z
        .object({
          limit: z.coerce.number().int().min(1).max(20).default(10),
          cursor: z
            .string()
            .regex(/^[a-f0-9]{64}$/)
            .optional(),
        })
        .strict()
        .parse(query);
      return repository.list(input.limit, input.cursor);
    },
  };
}
export type CheckpointService = ReturnType<typeof checkpointService>;
