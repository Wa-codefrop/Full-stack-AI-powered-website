import { Router } from 'express';
import type { Identity } from '../domain.js';
import type { CheckpointSessionService } from './checkpoint-session-service.js';
export function checkpointSessionRoutes(service: CheckpointSessionService) {
  const routes = Router();
  routes.post('/checkpoint-sessions', async (req, res) => {
    const result = await service.create(
      res.locals.identity as Identity,
      req.body,
      req.header('Idempotency-Key'),
    );
    res
      .status(result.created ? 201 : 200)
      .json({ data: result.session, requestId: res.locals.requestId });
  });
  routes.get('/checkpoint-sessions', async (req, res) =>
    res.json({
      data: await service.list((res.locals.identity as Identity).uid, req.query),
      requestId: res.locals.requestId,
    }),
  );
  routes.get('/checkpoint-sessions/:id', async (req, res) =>
    res.json({
      data: await service.get((res.locals.identity as Identity).uid, req.params.id),
      requestId: res.locals.requestId,
    }),
  );
  routes.put('/checkpoint-sessions/:id/responses', async (req, res) =>
    res.json({
      data: await service.change(
        (res.locals.identity as Identity).uid,
        req.params.id,
        'save',
        req.body,
        req.header('Idempotency-Key'),
      ),
      requestId: res.locals.requestId,
    }),
  );
  routes.post('/checkpoint-sessions/:id/submit', async (req, res) =>
    res.json({
      data: await service.change(
        (res.locals.identity as Identity).uid,
        req.params.id,
        'submit',
        req.body,
        req.header('Idempotency-Key'),
      ),
      requestId: res.locals.requestId,
    }),
  );
  return routes;
}
