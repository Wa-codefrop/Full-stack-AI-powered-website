import { z } from 'zod';
import {
  roadmapCreateSchema,
  roadmapSchema,
  roadmapProposalSchema,
  roadmapTaskUpdateSchema,
  roadmapActionSchema,
  rescheduleInputSchema,
} from '@competencyprep/contracts';

const json = (schema: unknown) => ({ 'application/json': { schema } });
const body = (schema: unknown) => ({ required: true, content: json(schema) });
const envelope = (name: string) => ({
  description: `Owner-scoped ${name} envelope`,
  content: json({
    type: 'object',
    required: ['data', 'requestId'],
    properties: {
      data: { $ref: `#/components/schemas/${name}` },
      requestId: { type: 'string', format: 'uuid' },
    },
  }),
});
const errors = Object.fromEntries(
  ['400', '401', '403', '404', '409', '413', '429', '500', '502', '503'].map((code) => [
    code,
    { description: 'Sanitized error envelope; no private content or provider response bodies' },
  ]),
);
const params = [
  { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
];
const idempotency = {
  name: 'Idempotency-Key',
  in: 'header',
  required: true,
  schema: { type: 'string', format: 'uuid' },
};
const revision = body({
  type: 'object',
  additionalProperties: false,
  required: ['expectedRevision'],
  properties: { expectedRevision: { type: 'integer', minimum: 1 } },
});
const requestSchema = (schema: z.ZodType) => body(z.toJSONSchema(schema));
export const roadmapOpenapiSchemas = {
  RoadmapCreate: z.toJSONSchema(roadmapCreateSchema),
  Roadmap: z.toJSONSchema(roadmapSchema),
  RoadmapProposal: z.toJSONSchema(roadmapProposalSchema),
};
export const roadmapOpenapiPaths = {
  '/roadmaps': {
    get: {
      summary: 'Own most recent 50 plan summaries; no owner query parameter',
      responses: { '200': { description: 'Array of summary DTOs in data envelope' }, ...errors },
    },
    post: {
      summary:
        'Save manual/deterministic/template/AI/hybrid plan; AI requires verified consent and saved connection, five reservations per UTC day with 30-second cooldown',
      parameters: [idempotency],
      requestBody: body({ $ref: '#/components/schemas/RoadmapCreate' }),
      responses: { '201': envelope('Roadmap'), ...errors },
    },
  },
  '/roadmaps/preview': {
    post: {
      summary: 'Deterministic unsaved preview; no provider request, even for AI mode',
      requestBody: body({ $ref: '#/components/schemas/RoadmapCreate' }),
      responses: {
        '200': {
          description: 'Tasks and explicit feasibility/remaining-work result in data envelope',
        },
        ...errors,
      },
    },
  },
  '/roadmaps/{id}': {
    get: {
      summary: 'Own saved plan and its source/estimate metadata',
      parameters: params,
      responses: { '200': envelope('Roadmap'), ...errors },
    },
  },
  '/roadmaps/{id}/tasks/{taskId}': {
    patch: {
      summary:
        'Self-reported study status with expectedRevision; completion cannot set scores/mastery or rewrite completed history',
      parameters: [
        ...params,
        {
          name: 'taskId',
          in: 'path',
          required: true,
          schema: { type: 'string', pattern: '^[a-zA-Z0-9-]{1,100}$' },
        },
      ],
      requestBody: requestSchema(roadmapTaskUpdateSchema),
      responses: { '200': envelope('Roadmap'), ...errors },
    },
  },
  '/roadmaps/{id}/actions': {
    post: {
      summary:
        'Pause/resume/archive/duplicate; duplicate requires UUID Idempotency-Key and resets completion claims',
      parameters: [...params, { ...idempotency, required: false }],
      requestBody: requestSchema(roadmapActionSchema),
      responses: { '200': envelope('Roadmap'), ...errors },
    },
  },
  '/roadmaps/{id}/proposals': {
    get: {
      summary: 'Own ten most recent persisted proposals',
      parameters: params,
      responses: { '200': { description: 'Array of RoadmapProposal envelopes' }, ...errors },
    },
    post: {
      summary:
        'Propose remaining-work schedule without applying changes or making a fresh provider request; preserves completion/history',
      parameters: [...params, idempotency],
      requestBody: requestSchema(rescheduleInputSchema),
      responses: { '201': envelope('RoadmapProposal'), ...errors },
    },
  },
  '/roadmaps/{id}/proposals/{proposalId}/approve': {
    post: {
      summary:
        'Explicit atomic approval: owner + base revision + 24-hour expiry; idempotent after application',
      parameters: [
        ...params,
        {
          name: 'proposalId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      requestBody: revision,
      responses: { '200': envelope('Roadmap'), ...errors },
    },
  },
  '/roadmaps/{id}/history': {
    get: {
      summary: 'Own most recent 100 events; older history remains stored',
      parameters: params,
      responses: { '200': { description: 'Event DTO array in data envelope' }, ...errors },
    },
  },
};
