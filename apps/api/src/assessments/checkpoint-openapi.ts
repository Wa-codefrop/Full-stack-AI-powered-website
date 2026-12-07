import { z } from 'zod';
import { checkpointDefinitionSchema, checkpointMetadataSchema } from '@competencyprep/contracts';
const error = {
  description:
    'Sanitized error envelope. Immutable/version or UUID conflicts return 409; invalid stored data returns 503.',
};
const errors = Object.fromEntries(
  ['400', '401', '403', '404', '409', '413', '422', '429', '503'].map((code) => [code, error]),
);
const reference = ['id', 'version'].map((name) => ({
  name,
  in: 'path',
  required: true,
  schema: { type: 'string', pattern: '^[a-z0-9][a-z0-9-]{0,95}$' },
}));
const envelope = (schema: object) => ({
  description:
    'Data/requestId envelope; no question contents, keys, approval actor or internal bindings.',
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
const publication = envelope(z.toJSONSchema(checkpointMetadataSchema));
export const checkpointOpenapiPaths = {
  '/admin/assessment/checkpoint-versions': {
    post: {
      summary: 'Approve an immutable checkpoint definition; verified curriculum:publish required',
      description:
        'Backend validates reviewed bank/material and exact curriculum membership. Defaults: objective80%, each practical80%, duration30 minutes. Reference order is canonicalized. First publication201; identical version/UUID retries200 with one audit. No checkpoint issuance or grading write is performed.',
      parameters: [
        {
          name: 'Idempotency-Key',
          in: 'header',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: z.toJSONSchema(checkpointDefinitionSchema) } },
      },
      responses: { '201': publication, '200': publication, ...errors },
    },
  },
  '/admin/assessment/checkpoint-versions/{id}/{version}': {
    get: {
      summary:
        'Inspect exact approved requirement references; verified curriculum:publish required',
      parameters: reference,
      responses: {
        '200': envelope(
          z.toJSONSchema(
            z
              .object({
                definition: checkpointDefinitionSchema,
                publication: checkpointMetadataSchema,
              })
              .strict(),
          ),
        ),
        ...errors,
      },
    },
  },
  '/checkpoint-versions/{id}/{version}': {
    get: {
      summary: 'Authenticated shared approved checkpoint metadata only',
      parameters: reference,
      responses: { '200': publication, ...errors },
    },
  },
  '/checkpoint-versions': {
    get: {
      summary: 'Authenticated paginated shared checkpoint metadata; document-ID order',
      parameters: [
        {
          name: 'limit',
          in: 'query',
          schema: { type: 'integer', minimum: 1, maximum: 20, default: 10 },
        },
        { name: 'cursor', in: 'query', schema: { type: 'string', pattern: '^[a-f0-9]{64}$' } },
      ],
      responses: {
        '200': envelope(
          z.toJSONSchema(
            z
              .object({
                items: z.array(checkpointMetadataSchema),
                nextCursor: z.string().nullable(),
              })
              .strict(),
          ),
        ),
        ...errors,
      },
    },
  },
};
