import { z } from 'zod';
import {
  checkpointSessionCreateSchema,
  checkpointSessionSaveSchema,
  checkpointSessionSubmitSchema,
  checkpointSessionViewSchema,
  checkpointSessionSummarySchema,
} from '@competencyprep/contracts';
const error = {
  description:
    'Sanitized error envelope; late save finalizes expiry before returning409. No practical grade or mastery is awarded by submission.',
};
const errors = Object.fromEntries(
  ['400', '401', '403', '404', '409', '413', '429', '503'].map((code) => [code, error]),
);
const key = {
  name: 'Idempotency-Key',
  in: 'header',
  required: true,
  schema: { type: 'string', format: 'uuid' },
};
const id = { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } };
const envelope = (schema: object) => ({
  description:
    'Owner-scoped data/requestId envelope. Active results null; objective review keys appear only after authoritative submission.',
  content: {
    'application/json': {
      schema: {
        type: 'object',
        required: ['data', 'requestId'],
        properties: { data: schema, requestId: { type: 'string', format: 'uuid' } },
      },
    },
  },
});
const response = envelope(z.toJSONSchema(checkpointSessionViewSchema));
const body = (schema: object) => ({ required: true, content: { 'application/json': { schema } } });
export const checkpointSessionOpenapiPaths = {
  '/checkpoint-sessions': {
    post: {
      summary: 'Issue an approved checkpoint for an owned memory map; verified email required',
      description:
        'Server pins approved definition, questions/rubrics/private material and timing. Curriculum/topic membership and prerequisite mastery are required. One active/100 saved checkpoint sessions. Student inputs cannot override count, thresholds, timer, owner or grades. Practice remains separate.',
      parameters: [key],
      requestBody: body(z.toJSONSchema(checkpointSessionCreateSchema)),
      responses: { '201': response, '200': response, ...errors },
    },
    get: {
      summary: 'Own checkpoint history summaries; bounded owner cursor and document-ID order',
      parameters: [
        {
          name: 'limit',
          in: 'query',
          schema: { type: 'integer', minimum: 1, maximum: 20, default: 10 },
        },
        { name: 'cursor', in: 'query', schema: { type: 'string', maxLength: 1000 } },
      ],
      responses: {
        '200': envelope(
          z.toJSONSchema(
            z
              .object({
                items: z.array(checkpointSessionSummarySchema),
                nextCursor: z.string().nullable(),
              })
              .strict(),
          ),
        ),
        ...errors,
      },
    },
  },
  '/checkpoint-sessions/{id}': {
    get: {
      summary: 'Read own checkpoint; enforce fixed deadline using last accepted responses',
      parameters: [id],
      responses: { '200': response, ...errors },
    },
  },
  '/checkpoint-sessions/{id}/responses': {
    put: {
      summary: 'Save own checkpoint answers/flags with revision and UUID binding',
      parameters: [id, key],
      requestBody: body(z.toJSONSchema(checkpointSessionSaveSchema)),
      responses: { '200': response, ...errors },
    },
  },
  '/checkpoint-sessions/{id}/submit': {
    post: {
      summary: 'Submit once; objective marks are immutable and practical review remains pending',
      description:
        'Optional final responses count only before the server deadline. Expiry is materialized on valid server interactions; no background worker. No evaluator, M03 receipt or guided unlock is enabled by this API.',
      parameters: [id, key],
      requestBody: body(z.toJSONSchema(checkpointSessionSubmitSchema)),
      responses: { '200': response, ...errors },
    },
  },
};
