import { ownerTransport, type AiAccess } from '../ai/access.js';
import type {
  AiProvider,
  MentorCreate,
  MentorGenerate,
  MentorSession,
  MentorSubmit,
  MentorConsent,
} from '@competencyprep/contracts';
import type { Identity } from '../domain.js';
import { ApiError } from '../domain.js';
import type { IntegrationRepository, CredentialVault, ProviderTransport } from '../ai/types.js';
import type { MemoryService } from '../memory/service.js';
import type { PreferencesRepository } from '../learning/preferences.js';
import type { RoadmapService } from '../roadmaps/service.js';
import type { MentorRepository } from './repository.js';
import {
  digest,
  gradePractice,
  limits,
  promptVersion,
  targetStage,
  validateReply,
  guidedReady,
} from './policy.js';
import { mentorContext } from './context.js';
export function mentorService(deps: {
  repository: MentorRepository;
  memory: MemoryService;
  preferences: PreferencesRepository;
  roadmaps: RoadmapService;
  credentials: IntegrationRepository;
  providers: AiProvider[];
  vault?: CredentialVault;
  transport: ProviderTransport;
  access?: AiAccess;
  enabled?: boolean;
  now?: () => Date;
}) {
  const { repository, now = () => new Date() } = deps;
  const contextChanged = (
    a: Awaited<ReturnType<MentorRepository['fences']>>,
    b: typeof a,
    s: MentorSession,
  ) =>
    (s.consent.memory && a.memory !== b.memory) ||
    (s.consent.preferences && a.preferences !== b.preferences) ||
    a.roadmap !== b.roadmap;
  async function get(uid: string, id: string) {
    const r = await repository.get(uid, id);
    if (r.fence) {
      const current = await repository.fences(uid, r.value);
      if (contextChanged(r.fence, current, r.value))
        return repository.invalidate(uid, id, r.value.revision);
    }
    return r.value;
  }
  return {
    list: repository.list.bind(repository),
    usage: repository.usage.bind(repository),
    get,
    async create(uid: string, id: string, input: MentorCreate) {
      const view = await deps.memory.get(uid, input.mapId),
        node = view.nodes.find((n) => n.kind === 'topic' && n.id === input.topicId);
      if (!node)
        throw new ApiError(404, 'NOT_FOUND', 'Choose a curriculum topic in your memory map.');
      if (input.mode === 'guided' && !guidedReady(view, input.topicId))
        throw new ApiError(
          423,
          'PREREQUISITES_REQUIRED',
          'Guided learning requires prerequisite mastery. Flexible mode remains available without granting mastery.',
        );
      if (input.roadmapId) {
        const r = await deps.roadmaps.get(uid, input.roadmapId);
        if (
          r.input.curriculum?.id !== view.map.curriculum.id ||
          r.input.curriculum?.version !== view.map.curriculum.version
        )
          throw new ApiError(
            400,
            'ROADMAP_VERSION_MISMATCH',
            'Choose a roadmap from the same curriculum version.',
          );
      }
      const value: MentorSession = {
        ...input,
        id,
        title: node.name,
        revision: 0,
        consentEpoch: 0,
        createdAt: now().toISOString(),
        stage: 0,
        turns: [],
        summary: '',
        checkpoint: null,
        practiceHistory: [],
        contextKey: null,
        contextNotice: null,
        deleted: false,
      };
      return repository.create(uid, {
        value,
        hash: digest(input),
        fence: null,
        keys: null,
        reports: [],
      });
    },
    async consent(uid: string, id: string, revision: number, consent: MentorConsent) {
      return repository.change(uid, id, revision, (r) => ({
        ...r,
        fence: null,
        keys: null,
        reports: [],
        value: {
          ...r.value,
          consent,
          consentEpoch: r.value.consentEpoch + 1,
          turns: [],
          summary: '',
          stage: 0,
          checkpoint: null,
          practiceHistory: [],
          contextKey: null,
          contextNotice:
            'Consent changed. Earlier derived conversation and response caches were cleared.',
        },
      }));
    },
    remove: repository.remove.bind(repository),
    async generate(identity: Identity, id: string, requestId: string, input: MentorGenerate) {
      if (!identity.emailVerified)
        throw new ApiError(
          403,
          'EMAIL_UNVERIFIED',
          'Verify your email before requesting mentor responses.',
        );
      if (deps.enabled === false || !deps.vault)
        throw new ApiError(
          503,
          'MENTOR_UNAVAILABLE',
          'Mentor generation is disabled. Saved lessons and learning memory remain available.',
        );
      const s = await get(identity.uid, id);
      if (!s.consent.external)
        throw new ApiError(
          403,
          'AI_CONSENT_REQUIRED',
          'Review and enable external mentor consent before generation.',
        );
      const connection = await deps.credentials.read(identity.uid),
        provider = deps.providers.find((p) => p.id === connection?.providerId);
      if (!connection || !provider || provider.baseUrl !== connection.baseUrl)
        throw new ApiError(
          409,
          'AI_NOT_CONFIGURED',
          'Save a current AI connection before requesting a lesson.',
        );
      const fence = await repository.fences(identity.uid, s);
      if (fence.configuration !== connection.configurationId)
        throw new ApiError(
          409,
          'AI_CONFIGURATION_CHANGED',
          'Your connection changed. Reload and try again.',
        );
      // Build a stage from the submitted base revision for safe completed-request replay.
      // reserve() checks idempotency before revision and never repeats provider egress.
      const prior = await repository.completed(identity.uid, id, requestId, input, fence);
      if (prior) return prior;
      const stage = targetStage(s, input.action),
        context = await mentorContext(deps, identity.uid, s, input, stage);
      const hash = digest({ input, promptVersion });
      const reserved = limits.inputTokens + limits.outputTokens;
      const admission = await repository.reserve(
        identity.uid,
        id,
        requestId,
        input.expectedRevision,
        hash,
        fence,
        reserved,
      );
      if (admission.cached) return admission.value;
      try {
        let key: string;
        try {
          key = deps.vault.open(
            identity.uid,
            `${provider.id}|${provider.baseUrl}`,
            connection.credential,
          );
        } catch {
          throw new ApiError(
            503,
            'AI_CREDENTIAL_UNAVAILABLE',
            'Save your provider credential again.',
          );
        }
        const response = await ownerTransport(deps.access, identity.uid, deps.transport)(
          provider,
          key,
          connection.model,
          context.prompt,
          {
            maxOutputTokens: limits.outputTokens,
            timeoutMs: 45000,
          },
        );
        const reply = validateReply(
          response.text,
          stage,
          context.citationIds,
          s.practiceHistory.flatMap((p) => p.questions.map((q) => q.question)),
        );
        return await repository.finish(
          identity.uid,
          id,
          requestId,
          input.expectedRevision,
          fence,
          reply,
          {
            id: requestId,
            stage,
            action: input.action,
            at: now().toISOString(),
            providerId: provider.id,
            model: connection.model,
            title: stage === 5 ? 'Checkpoint' : reply.title,
            markdown:
              stage === 5
                ? 'Complete the scenario questions and practical response below. Answers remain hidden until submission.'
                : reply.markdown,
            uncertainty:
              stage === 5
                ? 'AI-generated formative practice. This is not an official assessment.'
                : reply.uncertainty,
            citations: reply.citations,
            diagram: stage === 5 ? null : reply.diagram,
          },
          response.inputTokens,
          response.outputTokens,
        );
      } catch (error) {
        await repository.fail(identity.uid, requestId);
        if (error instanceof ApiError) throw error;
        throw new ApiError(
          502,
          'MENTOR_PROVIDER_UNAVAILABLE',
          'The mentor request failed. Saved lessons remain available. A new request may use additional provider quota.',
        );
      }
    },
    async submit(uid: string, id: string, input: MentorSubmit) {
      await get(uid, id);
      return repository.change(uid, id, input.expectedRevision, (r) => {
        if (r.value.stage !== 5 || !r.value.checkpoint || !r.keys)
          throw new ApiError(
            409,
            'CHECKPOINT_UNAVAILABLE',
            'Reach the checkpoint before submitting answers.',
          );
        if (r.value.checkpoint.result) {
          const previous = r.value.checkpoint.result;
          if (
            digest([previous.answers, previous.practicalAnswer]) ===
            digest([input.answers, input.practicalAnswer])
          )
            return r;
          throw new ApiError(
            409,
            'CHECKPOINT_SUBMITTED',
            'Checkpoint responses are immutable. Reteach after failed practice or start a new lesson.',
          );
        }
        return {
          ...r,
          value: {
            ...r.value,
            checkpoint: {
              ...r.value.checkpoint,
              result: gradePractice(r.keys, input, now().toISOString()),
            },
          },
        };
      });
    },
    async report(
      uid: string,
      id: string,
      revision: number,
      turnId: string,
      reason: string,
      message: string,
    ) {
      return repository.change(uid, id, revision, (r) => {
        if (!r.value.turns.some((t) => t.id === turnId))
          throw new ApiError(404, 'NOT_FOUND', 'Saved response not found.');
        if (r.reports.length >= 20)
          throw new ApiError(429, 'REPORT_LIMIT', 'This lesson has reached its report limit.');
        return {
          ...r,
          reports: [...r.reports, { turnId, reason, message, at: now().toISOString() }],
          value: {
            ...r.value,
            contextNotice: 'Your report was saved privately. No staff review has been recorded.',
          },
        };
      });
    },
  };
}
export type MentorService = ReturnType<typeof mentorService>;
