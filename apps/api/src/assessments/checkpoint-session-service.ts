import { Buffer } from 'node:buffer';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import {
  checkpointSessionCreateSchema,
  checkpointSessionSaveSchema,
  checkpointSessionSubmitSchema,
} from '@competencyprep/contracts';
import { ApiError, type Identity } from '../domain.js';
import type { MemoryService } from '../memory/service.js';
import type { CurriculumCatalogue } from '../learning/catalogue.js';
import type { AssessmentBankRepository } from './bank-repository.js';
import type { CheckpointRepository } from './checkpoint-repository.js';
import type { CheckpointSessionRepository } from './checkpoint-session-repository.js';
import { attemptDigest, canonicalAttemptPatch } from './attempt-policy.js';
import { loadCheckpointMaterial } from './checkpoint-grading.js';
import { prepareCheckpointSession } from './checkpoint-session-policy.js';
const uuid = (input: unknown) => z.string().uuid().parse(input).toLowerCase();
export function checkpointSessionService(
  repository: CheckpointSessionRepository,
  definitions: CheckpointRepository,
  banks: AssessmentBankRepository,
  catalogue: CurriculumCatalogue,
  memory: Pick<MemoryService, 'get'>,
) {
  return {
    async create(identity: Identity, body: unknown, key: unknown) {
      if (!identity.emailVerified)
        throw new ApiError(
          403,
          'EMAIL_UNVERIFIED',
          'Verify your email before starting a checkpoint.',
        );
      const input = checkpointSessionCreateSchema.parse(body),
        id = uuid(key),
        hash = attemptDigest(input);
      const previous = await repository.existing(identity.uid, id, hash);
      if (previous) return { created: false, session: previous };
      const active = await repository.active(identity.uid);
      if (active?.status === 'active' && active.id === id) {
        const replay = await repository.existing(identity.uid, id, hash);
        if (replay) return { created: false, session: replay };
      }
      if (active?.status === 'active')
        throw new ApiError(
          409,
          'ACTIVE_CHECKPOINT',
          'Resume or submit your active checkpoint first.',
        );
      const { definition, publication } = await definitions.get(input.checkpoint),
        view = await memory.get(identity.uid, input.memoryMapId);
      const node = view.nodes.find(
        (n) =>
          n.kind === 'topic' &&
          n.origin === 'curriculum' &&
          n.id === definition.topicId &&
          n.courseId === definition.courseId,
      );
      if (
        view.map.curriculum.id !== definition.curriculum.id ||
        view.map.curriculum.version !== definition.curriculum.version ||
        !node
      )
        throw new ApiError(
          400,
          'CHECKPOINT_MAP_MISMATCH',
          'This checkpoint must belong to the selected memory map and curriculum version.',
        );
      if (!node.progress.prerequisitesMet)
        throw new ApiError(
          409,
          'CHECKPOINT_PREREQUISITES',
          'Complete the approved prerequisite mastery criteria before taking this checkpoint.',
        );
      const source = await catalogue.get(definition.curriculum.id, definition.curriculum.version),
        snapshot = await banks.loadForAttempt(definition.bank),
        material = loadCheckpointMaterial(definition, source, snapshot),
        prepared = prepareCheckpointSession(
          material,
          input.memoryMapId,
          publication.approvedAt,
          randomBytes(32).toString('hex'),
        );
      return repository.create(identity.uid, id, hash, prepared);
    },
    get(uid: string, id: unknown) {
      return repository.get(uid, uuid(id));
    },
    async change(uid: string, id: unknown, action: 'save' | 'submit', body: unknown, key: unknown) {
      const input = canonicalAttemptPatch(
          (action === 'save' ? checkpointSessionSaveSchema : checkpointSessionSubmitSchema).parse(
            body,
          ),
        ),
        result = await repository.change(uid, uuid(id), action, input, uuid(key));
      if (result.closed)
        throw new ApiError(
          409,
          'CHECKPOINT_SUBMITTED',
          'This checkpoint is already submitted. Late changes were not saved.',
        );
      return result.session;
    },
    async list(uid: string, query: unknown) {
      const input = z
        .object({
          limit: z.coerce.number().int().min(1).max(20).default(10),
          cursor: z
            .string()
            .max(1000)
            .regex(/^[A-Za-z0-9_-]+$/)
            .optional(),
        })
        .strict()
        .parse(query);
      let after: string | undefined;
      if (input.cursor) {
        try {
          const cursor = z
            .object({ uid: z.string().min(1).max(128), id: z.string().uuid() })
            .strict()
            .parse(JSON.parse(Buffer.from(input.cursor, 'base64url').toString('utf8')));
          if (cursor.uid !== uid) throw new Error('Wrong owner');
          after = cursor.id;
        } catch {
          throw new ApiError(
            400,
            'INVALID_CURSOR',
            'Use a checkpoint cursor from your own history.',
          );
        }
      }
      const result = await repository.list(uid, input.limit, after);
      return {
        items: result.items,
        nextCursor: result.nextId
          ? Buffer.from(JSON.stringify({ uid, id: result.nextId })).toString('base64url')
          : null,
      };
    },
  };
}
export type CheckpointSessionService = ReturnType<typeof checkpointSessionService>;
