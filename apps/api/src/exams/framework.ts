import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { examFrameworkSchema } from '@competencyprep/contracts';

export function loadActiveFramework(
  directory = new URL('../../../../data/exams/', import.meta.url),
) {
  const active = z
    .object({
      id: z.string(),
      version: z.string(),
      profileFile: z.string().regex(/^[a-z0-9][a-z0-9-]*\.json$/),
    })
    .parse(JSON.parse(readFileSync(new URL('active.json', directory), 'utf8')));
  const profile = examFrameworkSchema.parse(
    JSON.parse(readFileSync(new URL(active.profileFile, directory), 'utf8')),
  );
  if (profile.id !== active.id || profile.version !== active.version)
    throw new Error('Active exam source/version mismatch.');
  return profile;
}
export const activeExamFramework = loadActiveFramework();
