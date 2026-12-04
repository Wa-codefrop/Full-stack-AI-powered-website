import { randomUUID } from 'node:crypto';
import type {
  Curriculum,
  Roadmap,
  RoadmapCreate,
  RoadmapProposal,
  RescheduleInput,
  RoadmapTask,
} from '@competencyprep/contracts';
import { ApiError, type Identity } from '../domain.js';
import type { CurriculumCatalogue } from '../learning/catalogue.js';
import { compileTasks } from './compiler.js';
import { scheduleTasks } from './scheduler.js';
import { requestHash, type RoadmapRepository } from './repository.js';

export interface RoadmapRecommendations {
  (
    identity: Identity,
    input: RoadmapCreate,
    curriculum: Curriculum,
    requestId: string,
  ): Promise<NonNullable<Roadmap['aiAdvice']>>;
}
export function roadmapService(
  repository: RoadmapRepository,
  catalogue: CurriculumCatalogue,
  recommend?: RoadmapRecommendations,
  now = () => new Date(),
) {
  const source = (input: RoadmapCreate) =>
    input.curriculum
      ? catalogue.get(input.curriculum.id, input.curriculum.version)
      : Promise.resolve(undefined);
  function active(roadmap: Roadmap) {
    if (roadmap.status !== 'active')
      throw new ApiError(
        409,
        'ROADMAP_INACTIVE',
        'Resume this roadmap before changing study work. Archived plans are read-only.',
      );
  }
  function applyAdvice(tasks: RoadmapTask[], advice: Roadmap['aiAdvice']) {
    if (!advice) return;
    const selected = new Set(tasks.map((t) => t.courseId));
    if (
      new Set(advice.courseOrder).size !== advice.courseOrder.length ||
      advice.courseOrder.some((id) => !selected.has(id))
    )
      throw new ApiError(
        502,
        'INVALID_AI_ADVICE',
        'The AI recommendation referenced unavailable courses. Try again or use deterministic planning.',
      );
    for (const t of tasks) {
      const rank = advice.courseOrder.indexOf(t.courseId);
      if (rank >= 0) t.priority += (advice.courseOrder.length - rank) * 100;
    }
  }
  async function generate(
    identity: Identity,
    input: RoadmapCreate,
    useAi: boolean,
    requestId?: string,
  ) {
    const curriculum = await source(input);
    const compiled = compileTasks(input, curriculum);
    let aiAdvice: Roadmap['aiAdvice'] = null;
    if (useAi && ['ai', 'hybrid'].includes(input.mode)) {
      if (!identity.emailVerified)
        throw new ApiError(
          403,
          'EMAIL_UNVERIFIED',
          'Verify your email before requesting AI roadmap advice.',
        );
      if (!input.aiConsent || !recommend || !curriculum)
        throw new ApiError(
          409,
          'AI_NOT_CONFIGURED',
          'Connect a supported AI model or choose deterministic/manual planning.',
        );
      aiAdvice = await recommend(identity, input, curriculum, requestId!);
    }
    applyAdvice(compiled, aiAdvice);
    return { compiled, aiAdvice };
  }
  return {
    list: (uid: string) => repository.list(uid),
    get: (uid: string, id: string) => repository.get(uid, id),
    proposals: (uid: string, id: string) => repository.proposals(uid, id),
    history: (uid: string, id: string) => repository.history(uid, id),
    async preview(identity: Identity, input: RoadmapCreate) {
      // Preview is deterministic; requesting a saved AI/hybrid plan triggers its separate consented provider call.
      const { compiled } = await generate(identity, input, false);
      return scheduleTasks(compiled, input.settings, {
        knownCourses: input.knownPrerequisiteCourseIds,
      });
    },
    async create(identity: Identity, input: RoadmapCreate, id: string) {
      // An idempotent retry must not make another paid call. Only a genuinely absent owner-scoped ID proceeds.
      const hash = requestHash(input);
      const previous = await repository.created(identity.uid, id, hash);
      if (previous) return previous;
      const { compiled, aiAdvice } = await generate(identity, input, true, id);
      const at = now().toISOString();
      return repository.create(
        identity.uid,
        {
          id,
          revision: 1,
          input,
          status: 'active',
          ...scheduleTasks(compiled, input.settings, {
            knownCourses: input.knownPrerequisiteCourseIds,
          }),
          createdAt: at,
          updatedAt: at,
          aiAdvice,
        },
        hash,
      );
    },
    async updateTask(
      uid: string,
      id: string,
      taskId: string,
      revision: number,
      status: 'todo' | 'in-progress' | 'completed',
    ) {
      return repository.change(
        uid,
        id,
        revision,
        (current) => {
          active(current);
          const task = current.tasks.find((t) => t.id === taskId);
          if (!task) throw new ApiError(404, 'NOT_FOUND', 'Study task not found.');
          if (task.status === 'excluded' || task.status === 'completed')
            throw new ApiError(
              409,
              'TASK_IMMUTABLE',
              'Excluded or completed work stays in its history. Reschedule remaining work instead.',
            );
          const known = new Set(current.input.knownPrerequisiteCourseIds);
          if (
            status === 'completed' &&
            (task.prerequisiteIds.some(
              (p) => !current.tasks.some((t) => t.id === p && t.status === 'completed'),
            ) ||
              task.prerequisiteCourseIds.some(
                (c) =>
                  !known.has(c) &&
                  current.tasks.some((t) => t.courseId === c && t.status !== 'completed'),
              ))
          )
            throw new ApiError(
              409,
              'PREREQUISITE_INCOMPLETE',
              'Complete prerequisite study work first, or review your self-reported prior knowledge in a rescheduling proposal.',
            );
          task.status = status;
          task.completedAt = status === 'completed' ? now().toISOString() : null;
          const pending = current.tasks.filter(
            (t) => !['completed', 'excluded'].includes(t.status),
          );
          current.result.requiredMinutes = pending.reduce((sum, t) => sum + t.minutes, 0);
          current.result.scheduledMinutes = pending
            .flatMap((t) => t.allocations)
            .reduce((sum, a) => sum + a.minutes, 0);
          current.result.unscheduled = current.result.unscheduled.filter((u) =>
            pending.some((t) => t.id === u.taskId),
          );
          current.result.remainingMinutes = current.result.unscheduled.reduce(
            (sum, u) => sum + u.minutes,
            0,
          );
          current.result.feasible = current.result.unscheduled.length === 0;
          return current;
        },
        { action: `task.${status}`, taskId },
      );
    },
    async action(
      uid: string,
      id: string,
      revision: number,
      action: 'pause' | 'resume' | 'archive' | 'duplicate',
      newId: string = randomUUID(),
    ) {
      if (action === 'duplicate') {
        const duplicateHash = requestHash({ duplicate: id, revision });
        const previous = await repository.created(uid, newId, duplicateHash);
        if (previous) return previous;
        const current = await repository.get(uid, id);
        if (current.revision !== revision)
          throw new ApiError(
            409,
            'REVISION_CONFLICT',
            'Reload this roadmap before duplicating it.',
          );
        const tasks = current.tasks.map((t) => ({
          ...t,
          status: t.status === 'excluded' ? ('excluded' as const) : ('todo' as const),
          completedAt: null,
          allocations: [],
        }));
        const input = { ...current.input, title: `Copy: ${current.input.title}`.slice(0, 160) };
        const at = now().toISOString();
        return repository.create(
          uid,
          {
            ...current,
            id: newId,
            revision: 1,
            input,
            status: 'active',
            ...scheduleTasks(tasks, input.settings, {
              knownCourses: input.knownPrerequisiteCourseIds,
            }),
            createdAt: at,
            updatedAt: at,
          },
          duplicateHash,
        );
      }
      return repository.change(
        uid,
        id,
        revision,
        (current) => {
          if (current.status === 'archived')
            throw new ApiError(
              409,
              'ROADMAP_INACTIVE',
              'Archived plans are read-only. Duplicate the plan to study again.',
            );
          return {
            ...current,
            status: action === 'archive' ? 'archived' : action === 'pause' ? 'paused' : 'active',
          };
        },
        { action },
      );
    },
    async propose(
      identity: Identity,
      id: string,
      proposalId: string,
      request: RescheduleInput,
    ): Promise<RoadmapProposal> {
      const { compiled } = await generate(identity, request.input, false);
      return repository.propose(
        identity.uid,
        id,
        proposalId,
        request.expectedRevision,
        requestHash(request),
        (current) => {
          if (current.status === 'archived')
            throw new ApiError(409, 'ROADMAP_INACTIVE', 'Archived plans are read-only.');
          if (
            JSON.stringify(current.input.curriculum) !== JSON.stringify(request.input.curriculum) ||
            current.input.programme !== request.input.programme
          )
            throw new ApiError(
              400,
              'CURRICULUM_FIXED',
              'Create a separate roadmap to change the published curriculum version or programme.',
            );
          if (
            request.fromDate < request.input.settings.startDate ||
            request.fromDate > request.input.settings.targetDate
          )
            throw new ApiError(
              400,
              'INVALID_RESCHEDULE_DATE',
              'The remaining-work date must be within the new planning window.',
            );
          const completed = current.tasks.filter((t) => t.status === 'completed');
          const remainingCompiled = structuredClone(compiled);
          const advice = ['ai', 'hybrid'].includes(request.input.mode) ? current.aiAdvice : null;
          applyAdvice(remainingCompiled, advice);
          const completedIds = new Set(completed.map((t) => t.id));
          const tasks = [
            ...completed,
            ...remainingCompiled
              .filter((t) => !completedIds.has(t.id))
              .map((t) => ({
                ...t,
                status:
                  current.tasks.find((p) => p.id === t.id)?.status === 'in-progress' &&
                  t.status !== 'excluded'
                    ? ('in-progress' as const)
                    : t.status,
              })),
          ];
          const scheduled = scheduleTasks(tasks, request.input.settings, {
            fromDate: request.fromDate,
            preferredTaskOrder: request.preferredTaskOrder,
            knownCourses: request.input.knownPrerequisiteCourseIds,
          });
          const at = now();
          return {
            id: proposalId,
            roadmapId: id,
            baseRevision: current.revision,
            state: 'pending',
            expiresAt: new Date(at.getTime() + 86400000).toISOString(),
            reason: request.reason,
            fromDate: request.fromDate,
            explanation: `Completed work (${completed.length} tasks) and history stay unchanged. Remaining work is recalculated from ${request.fromDate}. ${scheduled.result.remainingMinutes} minutes remain unscheduled. Review the changed settings and task dates before approving.`,
            candidate: {
              ...current,
              revision: current.revision + 1,
              input: request.input,
              aiAdvice: advice,
              ...scheduled,
              updatedAt: at.toISOString(),
            },
          };
        },
      );
    },
    approve: (uid: string, id: string, proposalId: string, revision: number) =>
      repository.approve(uid, id, proposalId, revision),
  };
}
export type RoadmapService = ReturnType<typeof roadmapService>;
