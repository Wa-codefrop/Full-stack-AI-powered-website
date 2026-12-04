import { readFileSync } from 'node:fs';
import { curriculumSchema, type Curriculum } from '@competencyprep/contracts';
import { ApiError } from '../domain.js';
import { legacyCurriculum } from './legacy.js';

const root = new URL('../../../../data/curricula/', import.meta.url);
export const nsctCurriculum = curriculumSchema.parse(
  JSON.parse(readFileSync(new URL('nsct-2027-curriculum-v1.json', root), 'utf8')),
);
export const sourceCurricula = [nsctCurriculum, legacyCurriculum];

export function curriculumVersion(id: string, version: string): Curriculum {
  const match = sourceCurricula.find((c) => c.id === id && c.version === version);
  if (!match) throw new ApiError(404, 'NOT_FOUND', 'Curriculum version not found.');
  return match;
}
