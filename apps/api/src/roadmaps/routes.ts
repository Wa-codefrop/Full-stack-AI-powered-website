import { Router } from 'express';
import { z } from 'zod';
import {
  roadmapCreateSchema,
  roadmapActionSchema,
  roadmapTaskUpdateSchema,
  rescheduleInputSchema,
} from '@competencyprep/contracts';
import type { Identity } from '../domain.js';
import type { RoadmapService } from './service.js';

const revisionSchema = z.object({ expectedRevision: z.number().int().min(1) }).strict();
const uuid = z.string().uuid();
const taskId = z.string().regex(/^[a-zA-Z0-9-]{1,100}$/);
export function roadmapRoutes(service: RoadmapService) {
  const routes = Router();
  routes.get('/roadmaps', async (_req, res) =>
    res.json({
      data: await service.list((res.locals.identity as Identity).uid),
      requestId: res.locals.requestId,
    }),
  );
  routes.post('/roadmaps/preview', async (req, res) =>
    res.json({
      data: await service.preview(
        res.locals.identity as Identity,
        roadmapCreateSchema.parse(req.body),
      ),
      requestId: res.locals.requestId,
    }),
  );
  routes.post('/roadmaps', async (req, res) =>
    res.status(201).json({
      data: await service.create(
        res.locals.identity as Identity,
        roadmapCreateSchema.parse(req.body),
        uuid.parse(req.header('Idempotency-Key')),
      ),
      requestId: res.locals.requestId,
    }),
  );
  routes.get('/roadmaps/:id', async (req, res) =>
    res.json({
      data: await service.get((res.locals.identity as Identity).uid, uuid.parse(req.params.id)),
      requestId: res.locals.requestId,
    }),
  );
  routes.patch('/roadmaps/:id/tasks/:taskId', async (req, res) => {
    const input = roadmapTaskUpdateSchema.parse(req.body);
    res.json({
      data: await service.updateTask(
        (res.locals.identity as Identity).uid,
        uuid.parse(req.params.id),
        taskId.parse(req.params.taskId),
        input.expectedRevision,
        input.status,
      ),
      requestId: res.locals.requestId,
    });
  });
  routes.post('/roadmaps/:id/actions', async (req, res) => {
    const input = roadmapActionSchema.parse(req.body);
    res.json({
      data: await service.action(
        (res.locals.identity as Identity).uid,
        uuid.parse(req.params.id),
        input.expectedRevision,
        input.action,
        input.action === 'duplicate' ? uuid.parse(req.header('Idempotency-Key')) : undefined,
      ),
      requestId: res.locals.requestId,
    });
  });
  routes.post('/roadmaps/:id/proposals', async (req, res) =>
    res.status(201).json({
      data: await service.propose(
        res.locals.identity as Identity,
        uuid.parse(req.params.id),
        uuid.parse(req.header('Idempotency-Key')),
        rescheduleInputSchema.parse(req.body),
      ),
      requestId: res.locals.requestId,
    }),
  );
  routes.get('/roadmaps/:id/proposals', async (req, res) =>
    res.json({
      data: await service.proposals(
        (res.locals.identity as Identity).uid,
        uuid.parse(req.params.id),
      ),
      requestId: res.locals.requestId,
    }),
  );
  routes.post('/roadmaps/:id/proposals/:proposalId/approve', async (req, res) =>
    res.json({
      data: await service.approve(
        (res.locals.identity as Identity).uid,
        uuid.parse(req.params.id),
        uuid.parse(req.params.proposalId),
        revisionSchema.parse(req.body).expectedRevision,
      ),
      requestId: res.locals.requestId,
    }),
  );
  routes.get('/roadmaps/:id/history', async (req, res) =>
    res.json({
      data: await service.history((res.locals.identity as Identity).uid, uuid.parse(req.params.id)),
      requestId: res.locals.requestId,
    }),
  );
  return routes;
}
