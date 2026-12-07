import { Router } from 'express';
import type { Identity } from '../domain.js';
import type { AssessmentBankService } from './bank-service.js';

export function assessmentBankRoutes(service: AssessmentBankService) {
  const routes = Router();
  for (const kind of ['question', 'rubric', 'bank'] as const) {
    routes.post(`/admin/assessment/${kind}-versions`, async (req, res) => {
      const publish =
        kind === 'question'
          ? service.publishQuestion
          : kind === 'rubric'
            ? service.publishRubric
            : service.publishBank;
      const result = await publish(
        res.locals.identity as Identity,
        req.body,
        res.locals.requestId as string,
        req.header('Idempotency-Key') ?? '',
      );
      res
        .status(result.created ? 201 : 200)
        .json({ data: result.publication, requestId: res.locals.requestId });
    });
  }
  for (const kind of ['question', 'rubric'] as const)
    routes.get(`/admin/assessment/${kind}-versions/:id/:version`, async (req, res) =>
      res.json({
        data: await service.getPublication(
          res.locals.identity as Identity,
          kind,
          req.params.id,
          req.params.version,
        ),
        requestId: res.locals.requestId,
      }),
    );
  routes.get('/assessment-banks', async (req, res) =>
    res.json({ data: await service.listBanks(req.query), requestId: res.locals.requestId }),
  );
  routes.get('/assessment-banks/:id/versions/:version', async (req, res) =>
    res.json({
      data: await service.getBank(req.params.id, req.params.version),
      requestId: res.locals.requestId,
    }),
  );
  return routes;
}
