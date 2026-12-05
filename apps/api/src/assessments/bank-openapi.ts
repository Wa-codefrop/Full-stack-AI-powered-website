import { z } from 'zod';
import {
  assessmentBankMetadataSchema,
  assessmentPublicationMetadataSchema,
  bankPublicationSchema,
  rubricPublicationSchema,
} from '@competencyprep/contracts';
import { questionPublicationSchema } from './publication-policy.js';

const error = { description: 'Sanitized error envelope with requestId.' };
const protectedErrors = {
  '400': error,
  '401': error,
  '403': error,
  '404': error,
  '409': error,
  '413': error,
  '429': error,
  '503': error,
};
const versionParameters = [
  {
    name: 'id',
    in: 'path',
    required: true,
    schema: { type: 'string', pattern: '^[a-z0-9][a-z0-9-]{0,95}$' },
  },
  {
    name: 'version',
    in: 'path',
    required: true,
    schema: { type: 'string', pattern: '^[a-z0-9][a-z0-9-]{0,95}$' },
  },
];
const envelope = (schema: object) => ({
  description:
    'Metadata only; no question prompts, keys, explanations, reviewer identities or content hashes.',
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
export const assessmentBankOpenapiPaths = {
  ...Object.fromEntries(
    (['question', 'rubric', 'bank'] as const).map((kind) => {
      const schema =
        kind === 'question'
          ? z.toJSONSchema(questionPublicationSchema)
          : kind === 'rubric'
            ? z.toJSONSchema(rubricPublicationSchema)
            : z.toJSONSchema(bankPublicationSchema);
      return [
        `/admin/assessment/${kind}-versions`,
        {
          post: {
            summary: `Publish an immutable reviewed ${kind} version; verified assessment:publish capability required`,
            description:
              'Server assigns reviewer/time. UUID binds actor, operation and payload. Exact retries return metadata without another audit; changes require a new version. Question key/explanation fields are write-only and never echoed. Review and source/cross-reference checks apply server-side beyond JSON Schema.',
            parameters: [
              {
                name: 'Idempotency-Key',
                in: 'header',
                required: true,
                schema: { type: 'string', format: 'uuid' },
              },
            ],
            requestBody: { required: true, content: { 'application/json': { schema } } },
            responses: {
              '201': envelope(
                z.toJSONSchema(
                  kind === 'bank'
                    ? assessmentBankMetadataSchema
                    : assessmentPublicationMetadataSchema,
                ),
              ),
              '200': envelope(
                z.toJSONSchema(
                  kind === 'bank'
                    ? assessmentBankMetadataSchema
                    : assessmentPublicationMetadataSchema,
                ),
              ),
              ...protectedErrors,
            },
          },
        },
      ];
    }),
  ),
  ...Object.fromEntries(
    (['question', 'rubric'] as const).map((kind) => [
      `/admin/assessment/${kind}-versions/{id}/{version}`,
      {
        get: {
          summary: `Read ${kind} publication metadata; verified assessment:publish capability required`,
          parameters: versionParameters,
          responses: {
            '200': envelope(z.toJSONSchema(assessmentPublicationMetadataSchema)),
            ...protectedErrors,
          },
        },
      },
    ]),
  ),
  '/assessment-banks': {
    get: {
      summary:
        'List shared published bank metadata; authentication required; no question/key preview',
      parameters: [
        {
          name: 'limit',
          in: 'query',
          schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
        },
        { name: 'cursor', in: 'query', schema: { type: 'string', pattern: '^[a-f0-9]{64}$' } },
      ],
      responses: {
        '200': {
          description:
            'Envelope data.items of bank metadata and data.nextCursor (null at end); document-ID ordering.',
        },
        ...protectedErrors,
      },
    },
  },
  '/assessment-banks/{id}/versions/{version}': {
    get: {
      summary: 'Read shared published bank metadata; authentication required',
      parameters: versionParameters,
      responses: {
        '200': envelope(z.toJSONSchema(assessmentBankMetadataSchema)),
        ...protectedErrors,
      },
    },
  },
};
