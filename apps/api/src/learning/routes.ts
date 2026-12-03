import { Router } from 'express';
import {
  curriculumIdSchema,
  curriculumSchema,
  preferencesUpdateSchema,
} from '@competencyprep/contracts';
import type { Identity } from '../domain.js';
import type { PreferencesRepository } from './preferences.js';
import { curriculumVersion, nsctCurriculum } from './curricula.js';
import type { CurriculumCatalogue } from './catalogue.js';

export function learningRoutes(
  preferences: PreferencesRepository,
  catalogue?: CurriculumCatalogue,
) {
  const routes = Router();
  routes.get('/curricula', async (_req, res) =>
    res.json({
      data: catalogue
        ? await catalogue.list()
        : [{ id: nsctCurriculum.id, version: nsctCurriculum.version, title: nsctCurriculum.title }],
      requestId: res.locals.requestId,
    }),
  );
  routes.get('/curricula/:id/versions/:version', async (req, res) =>
    res.json({
      data: await (catalogue ? catalogue.get : curriculumVersion)(
        curriculumIdSchema.parse(req.params.id),
        curriculumIdSchema.parse(req.params.version),
      ),
      requestId: res.locals.requestId,
    }),
  );
  if (catalogue)
    routes.post('/admin/curriculum-versions', async (req, res) => {
      res.status(201).json({
        data: await catalogue.publish(
          res.locals.identity as Identity,
          curriculumSchema.parse(req.body),
          res.locals.requestId as string,
        ),
        requestId: res.locals.requestId,
      });
    });
  routes.get('/me/preferences', async (_req, res) =>
    res.json({
      data: await preferences.get((res.locals.identity as Identity).uid),
      requestId: res.locals.requestId,
    }),
  );
  routes.put('/me/preferences', async (req, res) =>
    res.json({
      data: await preferences.replace(
        (res.locals.identity as Identity).uid,
        preferencesUpdateSchema.parse(req.body),
      ),
      requestId: res.locals.requestId,
    }),
  );
  return routes;
}
