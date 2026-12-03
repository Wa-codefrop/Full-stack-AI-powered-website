import { readFileSync } from 'node:fs';
import { curriculumSchema, type Curriculum } from '@competencyprep/contracts';
import { ApiError } from '../domain.js';

const root = new URL('../../../../data/curricula/', import.meta.url);
export const nsctCurriculum = curriculumSchema.parse(
  JSON.parse(readFileSync(new URL('nsct-2027-curriculum-v1.json', root), 'utf8')),
);

export function curriculumVersion(id: string, version: string): Curriculum {
  if (id !== nsctCurriculum.id || version !== nsctCurriculum.version)
    throw new ApiError(404, 'NOT_FOUND', 'Curriculum version not found.');
  return nsctCurriculum;
}
