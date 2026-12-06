import { z } from 'zod';
import {
  promptTaskSchema,
  promptStartSchema,
  promptPatchSchema,
  promptRatingSchema,
  checkpointEvaluationsSchema,
} from '@competencyprep/contracts';
import { consentSchema } from '../ai/jobs.js';
const errors = Object.fromEntries(
  ['400', '401', '403', '404', '409', '413', '422', '423', '429', '502', '503'].map((code) => [
    code,
    { description: 'Sanitized error envelope; no untrusted grades or late writing are accepted.' },
  ]),
);
const id = { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
  key = {
    name: 'Idempotency-Key',
    in: 'header',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  };
const body = (schema: z.ZodType) => ({
  required: true,
  content: { 'application/json': { schema: z.toJSONSchema(schema) } },
});
const success = {
  description:
    'Owner-scoped data/requestId envelope. AI-assisted judgments are labelled; marks are computed in code. Pending moderation is explicit. No combined NSCT score or overall pass is invented.',
};
function operation(summary: string, schema?: z.ZodType, uuid = true, operationKey = false) {
  return {
    summary,
    parameters: [...(uuid ? [id] : []), ...(operationKey ? [key] : [])],
    ...(schema ? { requestBody: body(schema) } : {}),
    responses: { '200': success, '201': success, ...errors },
  };
}
export const evaluationOpenapiPaths = {
  '/checkpoint-sessions/{id}/roadmap-proposal': {
    post: operation(
      'Propose targeted corrective study from a trusted failed checkpoint; matching owned roadmap and separate approval required',
      z
        .object({
          roadmapId: z.string().uuid(),
          expectedRevision: z.number().int().min(1),
          fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        })
        .strict(),
      true,
      true,
    ),
  },
  '/admin/checkpoint-sessions/{id}/review-material': {
    get: {
      ...operation(
        'Verified distinct assessment:grade assessor: audited specified submitted work only',
      ),
      parameters: [
        id,
        {
          name: 'ownerUid',
          in: 'query',
          required: true,
          schema: { type: 'string', minLength: 1, maxLength: 128 },
        },
      ],
    },
  },
  '/admin/prompt-attempts/{id}/review-material': {
    get: {
      ...operation(
        'Verified distinct assessment:grade assessor: audited submitted prompt and original evaluations only',
      ),
      parameters: [
        id,
        {
          name: 'ownerUid',
          in: 'query',
          required: true,
          schema: { type: 'string', minLength: 1, maxLength: 128 },
        },
      ],
    },
  },
  '/admin/prompt-moderation-queue': {
    get: operation(
      'Verified assessment:grade pending flagged/borderline/private-random-sample moderation queue',
      undefined,
      false,
    ),
  },
  '/checkpoint-sessions/{id}/evaluation': {
    get: operation(
      'Own immutable practical checkpoint evaluation and atomic memory receipt references',
    ),
  },
  '/checkpoint-sessions/{id}/evaluate': {
    post: operation(
      'Consent to selected-provider rubric evaluation of submitted checkpoint work; 10 jobs/owner/day,100 globally/day, max three tries',
      consentSchema,
      true,
      true,
    ),
  },
  '/admin/checkpoint-sessions/{id}/review': {
    post: operation(
      'Verified assessment:grade reviewer, distinct from owner; exact submitted response/rubric binding',
      z
        .object({ ownerUid: z.string().min(1).max(128), evaluations: checkpointEvaluationsSchema })
        .strict(),
    ),
  },
  '/prompt-tasks': {
    get: operation(
      'Safe reviewed prompt task metadata; task content is released only after writing lock issuance',
      undefined,
      false,
    ),
  },
  '/admin/prompt-tasks': {
    post: operation(
      'Verified assessment:publish immutable reviewed prompt task with full source indicator descriptors',
      promptTaskSchema,
      false,
      true,
    ),
  },
  '/prompt-attempts': {
    get: operation('Own bounded prompt-writing history', undefined, false),
    post: operation(
      'Issue a thirty-minute writing phase and atomically deny all candidate AI requests; optional submitted NSCT Part A association is capped by the original150-minute deadline',
      promptStartSchema,
      false,
      true,
    ),
  },
  '/prompt-attempts/{id}': {
    get: operation(
      'Own pinned task/writing state; materialize server expiry without accepting late text',
    ),
  },
  '/prompt-attempts/{id}/responses': {
    put: operation(
      'Revision/UUID fenced plain-text writing save; max1000 saves,100 retained attempts',
      promptPatchSchema,
      true,
      true,
    ),
  },
  '/prompt-attempts/{id}/submit': {
    post: operation(
      'Authoritative writing submission releases AI lock; exact text remains immutable',
      promptPatchSchema,
      true,
      true,
    ),
  },
  '/prompt-attempts/{id}/evaluation': {
    get: operation(
      'Two independent recorded evaluations, exact evidence, source arithmetic, flags and separate GA attainment',
    ),
  },
  '/prompt-attempts/{id}/evaluate': {
    post: operation(
      'Consent after writing to two independent selected-model evaluations at temperature zero; different models preferred and calibration remains external',
      consentSchema,
      true,
      true,
    ),
  },
  '/prompt-attempts/{id}/moderation': {
    get: operation(
      'Own immutable human moderation when present; original AI evaluations are preserved',
    ),
  },
  '/admin/prompt-attempts/{id}/moderation': {
    post: operation(
      'Separate verified assessment:grade reviewer adjudicates indicator evidence; backend recomputes marks',
      z
        .object({
          ownerUid: z.string().min(1).max(128),
          rating: promptRatingSchema,
          note: z.string().min(1).max(1200),
        })
        .strict(),
    ),
  },
  '/assessment-attempts/{id}/evaluation': {
    get: operation('Own subjective practice feedback; no mastery receipts'),
  },
  '/assessment-attempts/{id}/evaluate': {
    post: operation(
      'Consent to bounded rubric feedback for at most ten submitted written practice responses; programming remains text only',
      consentSchema,
      true,
      true,
    ),
  },
  '/assessment-attempts/{id}/diagnostic': {
    post: operation(
      'Save backend-computed objective diagnostic summary in preferences without replacing editable self-report',
      z.object({}).strict(),
    ),
  },
  '/assessment-attempts/{id}/comparison': {
    get: operation(
      'Compare previous equivalent paper settings; do not interpret practice score change as measured mastery',
    ),
  },
  '/assessment-reports': {
    get: operation('Own bounded content reports', undefined, false),
    post: operation(
      'Report a question issued to the authenticated owner;100 retained reports, immutable UUID',
      z
        .object({
          kind: z.enum(['practice', 'checkpoint']),
          attemptId: z.string().uuid(),
          questionId: z.string(),
          category: z.enum(['incorrect-key', 'unclear', 'out-of-syllabus', 'other']),
          description: z.string().min(10).max(2000),
        })
        .strict(),
      false,
      true,
    ),
  },
  '/admin/assessment/reports': {
    get: operation(
      'Verified assessment:publish review queue;100 most recent reports',
      undefined,
      false,
    ),
  },
  '/admin/assessment/reports/{id}': {
    put: {
      ...operation(
        'Verified publisher revision-fenced report disposition; issued grades are never rewritten',
        z
          .object({
            expectedRevision: z.number().int().min(0),
            status: z.enum(['reviewed', 'dismissed']),
            note: z.string().min(10).max(2000),
          })
          .strict(),
        false,
      ),
      parameters: [{ ...id, schema: { type: 'string', pattern: '^[a-f0-9]{64}$' } }],
    },
  },
  '/admin/assessment/question-drafts': {
    post: operation(
      'Verified assessment:publish consented question proposals, structured validation and provenance; unreviewed drafts never publish themselves',
      z
        .object({
          curriculum: z.object({ id: z.string(), version: z.string() }).strict(),
          courseId: z.string(),
          topicId: z.string(),
          count: z.number().int().min(1).max(5),
          aiConsent: z.literal(true),
        })
        .strict(),
      false,
      true,
    ),
  },
};
