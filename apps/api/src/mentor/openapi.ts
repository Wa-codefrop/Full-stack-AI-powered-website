import { z } from 'zod';
import {
  mentorCreateSchema,
  mentorGenerateSchema,
  mentorSubmitSchema,
  mentorConsentUpdateSchema,
} from '@competencyprep/contracts';
const response = {
  description:
    'Owner-scoped envelope; keys are absent before immutable checkpoint submission. Generated content is formative and never awards mastery.',
};
const errors = Object.fromEntries(
  ['400', '401', '403', '404', '409', '413', '423', '429', '500', '502', '503'].map((code) => [
    code,
    { description: 'Sanitized error envelope with requestId' },
  ]),
);
const id = { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } };
const key = {
  name: 'Idempotency-Key',
  in: 'header',
  required: true,
  schema: { type: 'string', format: 'uuid' },
};
const body = (schema: z.ZodType) => ({
  required: true,
  content: { 'application/json': { schema: z.toJSONSchema(schema) } },
});
const revision = z.object({ expectedRevision: z.number().int().min(0) }).strict();
export const mentorOpenapiPaths = {
  '/mentor/sessions': {
    get: {
      summary: 'List up to 50 active owner lessons',
      responses: { '200': response, ...errors },
    },
    post: {
      summary: 'Create a topic/version-bound lesson without provider egress',
      parameters: [key],
      requestBody: body(mentorCreateSchema),
      responses: { '201': response, ...errors },
    },
  },
  '/mentor/usage': {
    get: {
      summary: 'Read owner UTC-day mentor request/token usage and limits',
      responses: { '200': response, ...errors },
    },
  },
  '/mentor/sessions/{id}': {
    get: {
      summary: 'Read a saved lesson; invalidate derived context after personal-memory correction',
      parameters: [id],
      responses: { '200': response, ...errors },
    },
    delete: {
      summary: 'Clear private lesson content, retaining only tombstone and content-free usage',
      parameters: [id],
      requestBody: body(revision),
      responses: { '200': response, ...errors },
    },
  },
  '/mentor/sessions/{id}/generate': {
    post: {
      summary: 'Reserve budget and generate the next server-owned stage or bounded follow-up',
      parameters: [id, key],
      requestBody: body(mentorGenerateSchema),
      responses: { '200': response, ...errors },
    },
  },
  '/mentor/sessions/{id}/consent': {
    put: {
      summary: 'Replace consent and clear private derived responses/caches',
      parameters: [id],
      requestBody: body(mentorConsentUpdateSchema),
      responses: { '200': response, ...errors },
    },
  },
  '/mentor/sessions/{id}/checkpoint': {
    post: {
      summary: 'Submit immutable formative answers; reveal MCQ feedback without granting mastery',
      parameters: [id],
      requestBody: body(mentorSubmitSchema),
      responses: { '200': response, ...errors },
    },
  },
  '/mentor/sessions/{id}/reports': {
    post: {
      summary: 'Store a bounded private explanation report; no staff review implied',
      parameters: [id],
      requestBody: body(
        revision.extend({
          turnId: z.string().uuid(),
          reason: z.enum(['incorrect', 'unsafe', 'unclear', 'source']),
          message: z.string().max(500),
        }),
      ),
      responses: { '200': response, ...errors },
    },
  },
};
