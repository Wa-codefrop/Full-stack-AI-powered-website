import { checkpointDefinitionSchema } from '@competencyprep/contracts';
import { ApiError, type Identity } from '../domain.js';

export function requireCheckpointPublisher(identity: Identity) {
  if (!identity.emailVerified || !identity.capabilities.includes('curriculum:publish'))
    throw new ApiError(403, 'FORBIDDEN', 'A verified curriculum publisher is required.');
}
export function canonicalCheckpointDefinition(input: unknown) {
  const value = checkpointDefinitionSchema.parse(input);
  for (const references of [value.objectiveQuestions, value.practicalQuestions])
    references.sort((a, b) => a.id.localeCompare(b.id));
  return value;
}
