import { createHash } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { rescheduleInputSchema } from '@competencyprep/contracts';
import { ApiError, type Identity } from '../domain.js';
import type { RoadmapService } from '../roadmaps/service.js';
import type { CheckpointSessionService } from './checkpoint-session-service.js';
import type { checkpointEvaluationService } from './checkpoint-evaluation.js';
function taskId(sessionId: string, roadmapId: string) {
  const h = createHash('sha256')
    .update(JSON.stringify(['checkpoint-remediation-v1', sessionId, roadmapId]))
    .digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
export function assessmentRemediationService(
  evaluations: ReturnType<typeof checkpointEvaluationService>,
  sessions: CheckpointSessionService,
  roadmaps: RoadmapService,
) {
  return {
    async propose(identity: Identity, idInput: unknown, body: unknown, key: unknown) {
      const id = z.string().uuid().parse(idInput).toLowerCase(),
        operation = z.string().uuid().parse(key),
        request = z
          .object({
            roadmapId: z.string().uuid(),
            expectedRevision: z.number().int().min(1),
            fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          })
          .strict()
          .parse(body),
        result = await evaluations.get(identity.uid, id),
        session = await sessions.get(identity.uid, id);
      if (!result || result.grade.outcome !== 'needs-corrective-practice')
        throw new ApiError(
          409,
          'CORRECTIVE_CHECKPOINT_REQUIRED',
          'A completed checkpoint with unmet requirements is needed for a corrective proposal.',
        );
      const roadmap = await roadmaps.get(identity.uid, request.roadmapId),
        definition = session.definition;
      if (
        roadmap.input.curriculum?.id !== definition.curriculum.id ||
        roadmap.input.curriculum.version !== definition.curriculum.version ||
        !roadmap.tasks.some((t) => t.topicId === definition.topicId)
      )
        throw new ApiError(
          400,
          'REMEDIATION_ROADMAP_MISMATCH',
          'Choose your roadmap for this checkpoint curriculum and topic.',
        );
      const manualId = taskId(id, roadmap.id),
        input = structuredClone(roadmap.input);
      if (!input.customTasks.some((t) => t.id === manualId))
        input.customTasks.push({
          id: manualId,
          title: `Corrective practice: ${definition.topicId}`,
          subject: definition.courseId,
          subtopics: [
            'Review incorrect objective explanations',
            'Rework practical rubric criteria and a boundary case',
            'Retake the approved topic checkpoint',
          ],
          minutes: 30,
          kind: 'revision',
          prerequisiteIds: [],
          earliestDate: request.fromDate,
        });
      input.weakCourseIds = [...new Set([...input.weakCourseIds, definition.courseId])];
      input.strongCourseIds = input.strongCourseIds.filter((c) => c !== definition.courseId);
      const proposal = await roadmaps.propose(
        identity,
        roadmap.id,
        operation,
        rescheduleInputSchema.parse({
          expectedRevision: request.expectedRevision,
          input,
          fromDate: request.fromDate,
          preferredTaskOrder: [`manual-${manualId}`],
          reason: 'assessment',
        }),
      );
      return {
        checkpointSessionId: id,
        policyVersion: 'checkpoint-remediation-v1',
        suggestedPracticeMinutes: 30,
        proposal,
        notice:
          'Corrective practice is proposed from the trusted failed checkpoint. Completed study/history stay intact. Review feasibility and dates, then approve the saved roadmap proposal; no schedule is applied automatically.',
      };
    },
  };
}
export function assessmentRemediationRoutes(
  service: ReturnType<typeof assessmentRemediationService>,
) {
  const r = Router();
  r.post('/checkpoint-sessions/:id/roadmap-proposal', async (req, res) =>
    res.json({
      data: await service.propose(
        res.locals.identity as Identity,
        req.params.id,
        req.body,
        req.header('Idempotency-Key'),
      ),
      requestId: res.locals.requestId,
    }),
  );
  return r;
}
