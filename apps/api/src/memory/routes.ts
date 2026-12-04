import { Router } from 'express';
import { z } from 'zod';
import {
  memoryCreateSchema,
  personalMemoryUpdateSchema,
  masteryPolicySchema,
  curriculumIdSchema,
} from '@competencyprep/contracts';
import type { Identity } from '../domain.js';
import type { MemoryService } from './service.js';

const uuid = z.string().uuid(),
  revision = z.object({ expectedRevision: z.number().int().min(0) }).strict();
const policyUpdate = z
  .object({ expectedVersion: curriculumIdSchema.nullable(), policy: masteryPolicySchema })
  .strict();
export function memoryRoutes(service: MemoryService) {
  const routes = Router();
  routes.get('/mastery-policy', async (_req, res) =>
    res.json({ data: await service.policy(), requestId: res.locals.requestId }),
  );
  routes.put('/admin/mastery-policy', async (req, res) => {
    const input = policyUpdate.parse(req.body);
    res.json({
      data: await service.publishPolicy(
        res.locals.identity as Identity,
        input.policy,
        input.expectedVersion,
      ),
      requestId: res.locals.requestId,
    });
  });
  routes.get('/memory-maps', async (_req, res) =>
    res.json({
      data: await service.list((res.locals.identity as Identity).uid),
      requestId: res.locals.requestId,
    }),
  );
  routes.post('/memory-maps', async (req, res) =>
    res.status(201).json({
      data: await service.create(
        (res.locals.identity as Identity).uid,
        uuid.parse(req.header('Idempotency-Key')),
        memoryCreateSchema.parse(req.body),
      ),
      requestId: res.locals.requestId,
    }),
  );
  routes.patch('/memory-maps/:id', async (req, res) => {
    const input = z
      .object({
        expectedRevision: z.number().int().min(0),
        title: z.string().trim().min(1).max(160),
      })
      .strict()
      .parse(req.body);
    res.json({
      data: await service.rename(
        (res.locals.identity as Identity).uid,
        uuid.parse(req.params.id),
        input.expectedRevision,
        input.title,
      ),
      requestId: res.locals.requestId,
    });
  });
  routes.get('/memory-maps/:id', async (req, res) =>
    res.json({
      data: await service.get((res.locals.identity as Identity).uid, uuid.parse(req.params.id)),
      requestId: res.locals.requestId,
    }),
  );
  routes.get('/memory-maps/:id/topics/:topicId', async (req, res) =>
    res.json({
      data: await service.detail(
        (res.locals.identity as Identity).uid,
        uuid.parse(req.params.id),
        curriculumIdSchema.parse(req.params.topicId),
      ),
      requestId: res.locals.requestId,
    }),
  );
  routes.put('/memory-maps/:id/topics/:topicId/personal', async (req, res) => {
    const input = personalMemoryUpdateSchema.parse(req.body);
    res.json({
      data: await service.replacePersonal(
        (res.locals.identity as Identity).uid,
        uuid.parse(req.params.id),
        curriculumIdSchema.parse(req.params.topicId),
        input.expectedRevision,
        input.personal,
      ),
      requestId: res.locals.requestId,
    });
  });
  routes.delete('/memory-maps/:id/topics/:topicId/personal', async (req, res) => {
    const input = revision.parse(req.body);
    res.json({
      data: await service.clearPersonal(
        (res.locals.identity as Identity).uid,
        uuid.parse(req.params.id),
        curriculumIdSchema.parse(req.params.topicId),
        input.expectedRevision,
      ),
      requestId: res.locals.requestId,
    });
  });
  routes.get('/memory-maps/:id/topics/:topicId/evidence', async (req, res) => {
    const { cursor } = z.object({ cursor: z.string().uuid().optional() }).strict().parse(req.query);
    res.json({
      data: await service.evidence(
        (res.locals.identity as Identity).uid,
        uuid.parse(req.params.id),
        curriculumIdSchema.parse(req.params.topicId),
        cursor,
      ),
      requestId: res.locals.requestId,
    });
  });
  routes.get('/memory-maps/:id/history', async (req, res) => {
    const { cursor } = z
      .object({
        cursor: z
          .string()
          .max(100)
          .regex(/^[a-zA-Z0-9-]+$/)
          .optional(),
      })
      .strict()
      .parse(req.query);
    res.json({
      data: await service.history(
        (res.locals.identity as Identity).uid,
        uuid.parse(req.params.id),
        cursor,
      ),
      requestId: res.locals.requestId,
    });
  });
  return routes;
}
