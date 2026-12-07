import { Router } from 'express';
import type { Identity } from '../domain.js';
import type { CheckpointService } from './checkpoint-service.js';

export function checkpointRoutes(service: CheckpointService) {
  const routes = Router();
  routes.post('/admin/assessment/checkpoint-versions', async (req, res) => {
    const result = await service.publish(
      res.locals.identity as Identity,
      req.body,
      req.header('Idempotency-Key'),
      res.locals.requestId,
    );
    res
      .status(result.created ? 201 : 200)
      .json({ data: result.publication, requestId: res.locals.requestId });
  });
  routes.get('/admin/assessment/checkpoint-versions/:id/:version', async (req, res) =>
    res.json({
      data: await service.inspect(
        res.locals.identity as Identity,
        req.params.id,
        req.params.version,
      ),
      requestId: res.locals.requestId,
    }),
  );
  routes.get('/checkpoint-versions/:id/:version', async (req, res) =>
    res.json({
      data: await service.get(req.params.id, req.params.version),
      requestId: res.locals.requestId,
    }),
  );
  routes.get('/checkpoint-versions', async (req, res) =>
    res.json({
      data: await service.list(req.query),
      requestId: res.locals.requestId,
    }),
  );
  return routes;
}
