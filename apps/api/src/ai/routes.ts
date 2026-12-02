import { Router } from 'express';
import { aiIntegrationInputSchema } from '@competencyprep/contracts';
import { ApiError, type Identity } from '../domain.js';
import type { AiIntegrationService } from './types.js';

export function aiIntegrationRoutes(service: AiIntegrationService) {
  const routes = Router();
  routes.get('/me/ai-integration', async (_req, res) =>
    res.json({
      data: await service.state(res.locals.identity as Identity),
      requestId: res.locals.requestId,
    }),
  );
  routes.put('/me/ai-integration', async (req, res) =>
    res.json({
      data: await service.save(
        res.locals.identity as Identity,
        aiIntegrationInputSchema.parse(req.body),
      ),
      requestId: res.locals.requestId,
    }),
  );
  routes.delete('/me/ai-integration', async (_req, res) => {
    await service.remove(res.locals.identity as Identity);
    res.json({ data: { disconnected: true }, requestId: res.locals.requestId });
  });
  routes.post('/me/ai-integration/test', async (req, res) => {
    if (req.body && Object.keys(req.body as object).length)
      throw new ApiError(400, 'INVALID_INPUT', 'Connection tests accept no fields.');
    res.json({
      data: await service.probe(res.locals.identity as Identity),
      requestId: res.locals.requestId,
    });
  });
  return routes;
}
