import { Router } from 'express';
import { z } from 'zod';
import {
  mentorCreateSchema,
  mentorGenerateSchema,
  mentorSubmitSchema,
  mentorConsentUpdateSchema,
} from '@competencyprep/contracts';
import type { Identity } from '../domain.js';
import type { MentorService } from './service.js';
const uuid = z.string().uuid(),
  revision = z.object({ expectedRevision: z.number().int().min(0) }).strict();
export function mentorRoutes(service: MentorService) {
  const r = Router();
  r.get('/mentor/sessions', async (_q, res) =>
    res.json({
      data: await service.list((res.locals.identity as Identity).uid),
      requestId: res.locals.requestId,
    }),
  );
  r.get('/mentor/usage', async (_q, res) =>
    res.json({
      data: await service.usage((res.locals.identity as Identity).uid),
      requestId: res.locals.requestId,
    }),
  );
  r.post('/mentor/sessions', async (q, res) =>
    res.status(201).json({
      data: await service.create(
        (res.locals.identity as Identity).uid,
        uuid.parse(q.header('Idempotency-Key')),
        mentorCreateSchema.parse(q.body),
      ),
      requestId: res.locals.requestId,
    }),
  );
  r.get('/mentor/sessions/:id', async (q, res) =>
    res.json({
      data: await service.get((res.locals.identity as Identity).uid, uuid.parse(q.params.id)),
      requestId: res.locals.requestId,
    }),
  );
  r.post('/mentor/sessions/:id/generate', async (q, res) =>
    res.json({
      data: await service.generate(
        res.locals.identity as Identity,
        uuid.parse(q.params.id),
        uuid.parse(q.header('Idempotency-Key')),
        mentorGenerateSchema.parse(q.body),
      ),
      requestId: res.locals.requestId,
    }),
  );
  r.put('/mentor/sessions/:id/consent', async (q, res) => {
    const v = mentorConsentUpdateSchema.parse(q.body);
    res.json({
      data: await service.consent(
        (res.locals.identity as Identity).uid,
        uuid.parse(q.params.id),
        v.expectedRevision,
        v.consent,
      ),
      requestId: res.locals.requestId,
    });
  });
  r.post('/mentor/sessions/:id/checkpoint', async (q, res) =>
    res.json({
      data: await service.submit(
        (res.locals.identity as Identity).uid,
        uuid.parse(q.params.id),
        mentorSubmitSchema.parse(q.body),
      ),
      requestId: res.locals.requestId,
    }),
  );
  r.delete('/mentor/sessions/:id', async (q, res) => {
    await service.remove(
      (res.locals.identity as Identity).uid,
      uuid.parse(q.params.id),
      revision.parse(q.body).expectedRevision,
    );
    res.json({ data: { deleted: true }, requestId: res.locals.requestId });
  });
  r.post('/mentor/sessions/:id/reports', async (q, res) => {
    const v = z
      .object({
        expectedRevision: z.number().int().min(0),
        turnId: uuid,
        reason: z.enum(['incorrect', 'unsafe', 'unclear', 'source']),
        message: z.string().trim().max(500),
      })
      .strict()
      .parse(q.body);
    res.json({
      data: await service.report(
        (res.locals.identity as Identity).uid,
        uuid.parse(q.params.id),
        v.expectedRevision,
        v.turnId,
        v.reason,
        v.message,
      ),
      requestId: res.locals.requestId,
    });
  });
  return r;
}
