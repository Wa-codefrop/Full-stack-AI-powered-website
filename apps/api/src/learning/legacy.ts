import { readFileSync } from 'node:fs';
import { curriculumSchema } from '@competencyprep/contracts';

type Legacy = {
  sourceSha256: string;
  subjects: {
    id: string;
    sourceName: string;
    weightPercent: number;
    topics: { id: string; sourceName: string; pdfPage: number }[];
  }[];
};
const original = JSON.parse(
  readFileSync(
    new URL('../../../../data/curricula/hec-annex-a-source-review-v1.json', import.meta.url),
    'utf8',
  ),
) as Legacy;
export const legacyCurriculum = curriculumSchema.parse({
  id: 'hec-nsct-legacy',
  version: 'annex-a-source-review-v1',
  title: 'Historical HEC 149-topic preparation profile',
  status: 'published',
  sourceAuthenticityVerified: false,
  sourceSha256: original.sourceSha256,
  estimateNotice:
    'Historical 149-topic profile and original 53-day allocation; not the active NSCT 2027 pattern. Thirty-minute topic estimates are adjustable application defaults, not official teaching hours. The source supplies no CLOs, difficulty or topic prerequisites.',
  courses: original.subjects.map((s) => ({
    id: s.id,
    name: s.sourceName,
    section: 'custom',
    programme: null,
    weight: { numerator: s.weightPercent, denominator: 1 },
    source: {
      sourceId: 'SRC-09',
      page: s.topics[0]!.pdfPage,
      provenance: 'legacy-supplied-source',
    },
    creditHoursText: 'Not specified',
    prerequisiteText: 'Not specified in supplied notification',
    prerequisiteCourseIds: [],
    externalPrerequisites: [],
    learningOutcomes: [],
    outline: s.topics.map((t) => t.sourceName).join('; '),
    topics: s.topics.map((t) => ({
      id: t.id,
      name: t.sourceName,
      sourceRequired: true,
      source: { sourceId: 'SRC-09', page: t.pdfPage, provenance: 'legacy-supplied-source' },
      prerequisiteTopicIds: [],
      difficulty: 'unspecified',
      estimatedMinutes: 30,
      estimateOrigin: 'application-default',
      subtopics: [],
    })),
  })),
});
