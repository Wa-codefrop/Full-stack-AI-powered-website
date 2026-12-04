import { z } from 'zod';
import {
  memoryCreateSchema,
  personalMemoryUpdateSchema,
  masteryPolicySchema,
} from '@competencyprep/contracts';
const body = (s: unknown) => ({ required: true, content: { 'application/json': { schema: s } } });
const errors = Object.fromEntries(
  ['400', '401', '403', '404', '409', '413', '429', '500', '503'].map((c) => [
    c,
    { description: 'Sanitized error envelope' },
  ]),
);
const response = { description: 'Owner-scoped data envelope with server requestId' };
const mapParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'string', format: 'uuid' },
};
const topicParam = {
  name: 'topicId',
  in: 'path',
  required: true,
  schema: { type: 'string', pattern: '^[a-z0-9][a-z0-9-]{0,79}$' },
};
const cursor = {
  name: 'cursor',
  in: 'query',
  required: false,
  schema: { type: 'string', maxLength: 100 },
};
export const memoryOpenapiPaths = {
  '/memory-maps': {
    get: {
      summary: 'Own most recent 20 immutable-version memory maps',
      responses: { '200': response, ...errors },
    },
    post: {
      summary: 'Create owner map; UUID idempotency binds content; max 20 maps',
      parameters: [
        {
          name: 'Idempotency-Key',
          in: 'header',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      requestBody: body(z.toJSONSchema(memoryCreateSchema)),
      responses: { '201': response, ...errors },
    },
  },
  '/memory-maps/{id}': {
    get: {
      summary:
        'Complete source/version graph and server-derived evidence projection; no personal notes/session copies',
      parameters: [mapParam],
      responses: { '200': response, ...errors },
    },
    patch: {
      summary:
        'Correct optional map title with optimistic metadata revision; version and assessed history remain unchanged',
      parameters: [mapParam],
      requestBody: body({
        type: 'object',
        additionalProperties: false,
        required: ['expectedRevision', 'title'],
        properties: {
          expectedRevision: { type: 'integer', minimum: 0 },
          title: { type: 'string', minLength: 1, maxLength: 160 },
        },
      }),
      responses: { '200': response, ...errors },
    },
  },
  '/memory-maps/{id}/topics/{topicId}': {
    get: {
      summary: 'Own full topic memory and bounded evidence window; no answer keys',
      parameters: [mapParam, topicParam],
      responses: { '200': response, ...errors },
    },
  },
  '/memory-maps/{id}/topics/{topicId}/personal': {
    put: {
      summary:
        'Replace optional notes/confidence/subtopics/relations/self-reported sessions with optimistic revision; no score setter',
      parameters: [mapParam, topicParam],
      requestBody: body(z.toJSONSchema(personalMemoryUpdateSchema)),
      responses: { '200': response, ...errors },
    },
    delete: {
      summary:
        'Delete optional personal memory and AI recommendations while retaining immutable graded evidence',
      parameters: [mapParam, topicParam],
      requestBody: body({
        type: 'object',
        additionalProperties: false,
        required: ['expectedRevision'],
        properties: { expectedRevision: { type: 'integer', minimum: 0 } },
      }),
      responses: { '200': response, ...errors },
    },
  },
  '/memory-maps/{id}/topics/{topicId}/evidence': {
    get: {
      summary: 'Paginated immutable scored receipt archive; 100 per page; no public ingest method',
      parameters: [mapParam, topicParam, cursor],
      responses: { '200': response, ...errors },
    },
  },
  '/memory-maps/{id}/history': {
    get: {
      summary: 'Own content-free action history; 100 per page with owner-bound cursor',
      parameters: [mapParam, cursor],
      responses: { '200': response, ...errors },
    },
  },
  '/mastery-policy': {
    get: {
      summary:
        'Current approved version or clearly unapproved proposal; no implicit policy activation',
      responses: { '200': response, ...errors },
    },
  },
  '/admin/mastery-policy': {
    put: {
      summary:
        'Verified curriculum:publish capability; immutable policy publication, atomic audit and optimistic activation',
      requestBody: body({
        type: 'object',
        additionalProperties: false,
        required: ['expectedVersion', 'policy'],
        properties: {
          expectedVersion: { type: ['string', 'null'] },
          policy: z.toJSONSchema(masteryPolicySchema),
        },
      }),
      responses: { '200': response, ...errors },
    },
  },
};
