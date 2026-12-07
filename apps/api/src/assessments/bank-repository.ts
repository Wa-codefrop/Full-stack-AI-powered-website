import { createHash } from 'node:crypto';
import {
  FieldPath,
  type Firestore,
  type Transaction,
  type DocumentSnapshot,
} from 'firebase-admin/firestore';
import { z } from 'zod';
import {
  assessmentBankMetadataSchema,
  assessmentPublicationMetadataSchema,
  assessmentVersionRefSchema,
  bankPublicationSchema,
  normalizedAssessmentText,
  rubricPublicationSchema,
  type AssessmentPublicationMetadata,
  type AssessmentBankMetadata,
  type BankPublication,
  type RubricPublication,
} from '@competencyprep/contracts';
import { ApiError, type Identity } from '../domain.js';
import { bankQuestionSchema } from './questions.js';
import {
  questionPublicationSchema,
  requireAssessmentPublisher,
  storedPublicQuestionSchema,
  type QuestionPublication,
} from './publication-policy.js';

type Ref = { id: string; version: string };
type Kind = 'question' | 'rubric' | 'bank';
type Publication = QuestionPublication | RubricPublication | BankPublication;
type Metadata = AssessmentPublicationMetadata | AssessmentBankMetadata;
const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const assessmentResourceId = (reference: Ref) => digest([reference.id, reference.version]);
const hashSchema = z.string().regex(/^[a-f0-9]{64}$/);
const rootSchema = z
  .object({
    digest: hashSchema,
    value: z.unknown(),
    review: z
      .object({ reviewerUid: z.string().min(1).max(128), reviewedAt: z.string().datetime() })
      .strict(),
    metadata: assessmentBankMetadataSchema.optional(),
    metadataDigest: hashSchema.optional(),
  })
  .strict();
const keySchema = z
  .object({ digest: hashSchema, key: z.array(z.string()), explanation: z.string() })
  .strict();
const requestSchema = z
  .object({
    actorId: z.string(),
    kind: z.enum(['question', 'rubric', 'bank']),
    resource: assessmentVersionRefSchema,
    digest: hashSchema,
  })
  .strict();
const collection = {
  question: 'questionVersions',
  rubric: 'assessmentRubricVersions',
  bank: 'assessmentBankVersions',
} as const;
const invalid = () =>
  new ApiError(503, 'ASSESSMENT_DATA_INVALID', 'Published assessment data is unavailable.');
function stored<T>(parse: () => T): T {
  try {
    return parse();
  } catch {
    throw invalid();
  }
}
function same(a: unknown, b: unknown) {
  return digest(a) === digest(b);
}
function root(doc: DocumentSnapshot, reference: Ref) {
  if (!doc.exists) throw new ApiError(404, 'NOT_FOUND', 'Published assessment version not found.');
  return stored(() => {
    const row = rootSchema.parse(doc.data());
    if (doc.id !== assessmentResourceId(reference)) throw invalid();
    return row;
  });
}
export function assessmentBankRepository(db: Firestore, now = () => new Date()) {
  const ref = (kind: Kind, reference: Ref) =>
    db.collection(collection[kind]).doc(assessmentResourceId(reference));
  function metadata(
    reference: Ref,
    curriculum: { id: string; version: string },
    publishedAt: string,
  ) {
    return assessmentPublicationMetadataSchema.parse({ ...reference, curriculum, publishedAt });
  }
  async function readQuestion(tx: Transaction, reference: Ref) {
    const [doc, secret] = await tx.getAll(
      ref('question', reference),
      db.collection('answerKeys').doc(assessmentResourceId(reference)),
    );
    const row = root(doc!, reference);
    const result = stored(() => {
      const value = storedPublicQuestionSchema.parse(row.value);
      if (value.question.id !== reference.id || value.question.version !== reference.version)
        throw invalid();
      let publication: QuestionPublication;
      if ('rubric' in value.question) {
        if (secret!.exists) throw invalid();
        publication = questionPublicationSchema.parse({ ...value, reviewed: true });
      } else {
        const key = keySchema.parse(secret!.data());
        if (key.digest !== row.digest) throw invalid();
        publication = questionPublicationSchema.parse({
          ...value,
          key: key.key,
          explanation: key.explanation,
          reviewed: true,
        });
        bankQuestionSchema.parse({
          question: value.question,
          key: key.key,
          explanation: key.explanation,
          review: { status: 'published', ...row.review },
        });
      }
      if (digest(publication) !== row.digest) throw invalid();
      return {
        row,
        value: publication,
        metadata: metadata(reference, value.curriculum, row.review.reviewedAt),
      };
    });
    if ('rubric' in result.value.question) {
      try {
        const rubric = (await readRubric(tx, result.value.question.rubric)).value;
        if (
          !same(rubric.curriculum, result.value.curriculum) ||
          rubric.courseId !== result.value.question.courseId ||
          rubric.topicId !== result.value.question.topicId ||
          rubric.rubric.kind !== result.value.question.kind
        )
          throw invalid();
      } catch {
        throw invalid();
      }
    }
    return result;
  }
  async function readRubric(tx: Transaction, reference: Ref) {
    const row = root(await tx.get(ref('rubric', reference)), reference);
    return stored(() => {
      const value = rubricPublicationSchema.parse(row.value);
      if (
        value.rubric.id !== reference.id ||
        value.rubric.version !== reference.version ||
        digest(value) !== row.digest
      )
        throw invalid();
      return { row, value, metadata: metadata(reference, value.curriculum, row.review.reviewedAt) };
    });
  }
  function readBank(doc: DocumentSnapshot, reference: Ref) {
    const row = root(doc, reference);
    return stored(() => {
      const value = bankPublicationSchema.parse(row.value),
        result = assessmentBankMetadataSchema.parse(row.metadata);
      if (
        value.id !== reference.id ||
        value.version !== reference.version ||
        digest(value) !== row.digest ||
        result.id !== value.id ||
        result.version !== value.version ||
        result.title !== value.title ||
        !same(result.curriculum, value.curriculum) ||
        result.questionCount !== value.questions.length ||
        result.publishedAt !== row.review.reviewedAt ||
        row.metadataDigest !== digest(result)
      )
        throw invalid();
      return { row, value, metadata: result };
    });
  }
  async function publish(
    kind: Kind,
    identity: Identity,
    value: Publication,
    reference: Ref,
    requestId: string,
    key: string,
  ) {
    requireAssessmentPublisher(identity);
    z.string().uuid().parse(key);
    z.string().uuid().parse(requestId);
    const hash = digest(value),
      document = ref(kind, reference);
    const binding = db.collection('assessmentPublicationRequests').doc(digest([identity.uid, key]));
    const audit = db.collection('auditEvents').doc();
    return db.runTransaction(async (tx) => {
      const [existing, previous] = await tx.getAll(document, binding);
      if (previous!.exists) {
        const prior = stored(() => requestSchema.parse(previous!.data()));
        if (
          prior.actorId !== identity.uid ||
          prior.kind !== kind ||
          !same(prior.resource, reference) ||
          prior.digest !== hash
        )
          throw new ApiError(
            409,
            'IDEMPOTENCY_CONFLICT',
            'This publication key was used for another request.',
          );
        if (!existing!.exists) throw invalid();
      }
      const request = { actorId: identity.uid, kind, resource: reference, digest: hash };
      if (existing!.exists) {
        const result =
          kind === 'question'
            ? await readQuestion(tx, reference)
            : kind === 'rubric'
              ? await readRubric(tx, reference)
              : readBank(existing!, reference);
        if (result.row.digest !== hash)
          throw new ApiError(
            409,
            'VERSION_EXISTS',
            'Published versions are immutable. Choose a new version.',
          );
        if (!previous!.exists) tx.create(binding, request);
        return { created: false, publication: result.metadata };
      }
      const reviewedAt = now().toISOString(),
        review = { reviewerUid: identity.uid, reviewedAt };
      let publicValue: unknown = value;
      let result: Metadata = metadata(reference, value.curriculum, reviewedAt);
      let claim: { path: string; questionId: string } | undefined;
      if (kind === 'question') {
        const question = value as QuestionPublication;
        if ((await tx.get(db.collection('answerKeys').doc(assessmentResourceId(reference)))).exists)
          throw invalid();
        publicValue = { curriculum: question.curriculum, question: question.question };
        const path = digest([
          question.curriculum.id,
          question.curriculum.version,
          normalizedAssessmentText(question.question.prompt),
        ]);
        const duplicate = await tx.get(db.collection('assessmentPromptClaims').doc(path));
        if (duplicate.exists && duplicate.data()!.questionId !== question.question.id)
          throw new ApiError(
            409,
            'DUPLICATE_QUESTION',
            'A normalized matching question already exists in this curriculum version.',
          );
        claim = { path, questionId: question.question.id };
        if ('rubric' in question.question) {
          const rubric = (await readRubric(tx, question.question.rubric)).value;
          if (
            !same(rubric.curriculum, question.curriculum) ||
            rubric.courseId !== question.question.courseId ||
            rubric.topicId !== question.question.topicId ||
            rubric.rubric.kind !== question.question.kind
          )
            throw new ApiError(
              400,
              'ASSESSMENT_RUBRIC_MISMATCH',
              'The rubric must match this question and curriculum version.',
            );
        }
      }
      if (kind === 'bank') {
        const bank = value as BankPublication,
          questions = [];
        for (const item of bank.questions) questions.push((await readQuestion(tx, item)).value);
        if (questions.some((item) => !same(item.curriculum, bank.curriculum)))
          throw new ApiError(
            400,
            'ASSESSMENT_SOURCE_MISMATCH',
            'All bank questions must belong to its curriculum version.',
          );
        if (
          new Set(questions.map((item) => normalizedAssessmentText(item.question.prompt))).size !==
          questions.length
        )
          throw new ApiError(
            409,
            'DUPLICATE_QUESTION',
            'A bank cannot contain duplicate normalized prompts.',
          );
        const objectiveCount = questions.filter((item) => 'key' in item).length;
        result = assessmentBankMetadataSchema.parse({
          ...result,
          title: bank.title,
          questionCount: questions.length,
          objectiveCount,
          subjectiveCount: questions.length - objectiveCount,
        });
      }
      tx.create(document, {
        digest: hash,
        value: publicValue,
        review,
        ...(kind === 'bank' ? { metadata: result, metadataDigest: digest(result) } : {}),
      });
      if (kind === 'question' && 'key' in value)
        tx.create(db.collection('answerKeys').doc(assessmentResourceId(reference)), {
          digest: hash,
          key: value.key,
          explanation: value.explanation,
        });
      if (claim)
        tx.set(db.collection('assessmentPromptClaims').doc(claim.path), {
          questionId: claim.questionId,
        });
      tx.create(binding, request);
      tx.create(audit, {
        actorId: identity.uid,
        action: `assessment.${kind}.publish`,
        requestId,
        resourceId: reference.id,
        version: reference.version,
        createdAt: reviewedAt,
        outcome: 'success',
      });
      return { created: true, publication: result };
    });
  }
  return {
    publishQuestion(
      identity: Identity,
      value: QuestionPublication,
      requestId: string,
      key: string,
    ) {
      requireAssessmentPublisher(identity);
      const parsed = questionPublicationSchema.parse(value);
      return publish(
        'question',
        identity,
        parsed,
        { id: parsed.question.id, version: parsed.question.version },
        requestId,
        key,
      );
    },
    publishRubric(identity: Identity, value: RubricPublication, requestId: string, key: string) {
      requireAssessmentPublisher(identity);
      const parsed = rubricPublicationSchema.parse(value);
      return publish(
        'rubric',
        identity,
        parsed,
        { id: parsed.rubric.id, version: parsed.rubric.version },
        requestId,
        key,
      );
    },
    publishBank(identity: Identity, value: BankPublication, requestId: string, key: string) {
      requireAssessmentPublisher(identity);
      const parsed = bankPublicationSchema.parse(value);
      return publish(
        'bank',
        identity,
        parsed,
        { id: parsed.id, version: parsed.version },
        requestId,
        key,
      );
    },
    async getMetadata(kind: 'question' | 'rubric', reference: Ref) {
      return db.runTransaction(
        async (tx) =>
          (kind === 'question'
            ? await readQuestion(tx, reference)
            : await readRubric(tx, reference)
          ).metadata,
      );
    },
    async getBank(reference: Ref) {
      return readBank(await ref('bank', reference).get(), reference).metadata;
    },
    // Backend issuance only. No route serializes this private content snapshot.
    async loadForAttempt(reference: Ref) {
      return db.runTransaction(async (tx) => {
        const bank = readBank(await tx.get(ref('bank', reference)), reference);
        const entries = [];
        const rubrics = new Map<string, RubricPublication>();
        for (const question of bank.value.questions) {
          const entry = await readQuestion(tx, question);
          if (!same(entry.value.curriculum, bank.value.curriculum)) throw invalid();
          entries.push({ publication: entry.value, review: entry.row.review });
          if ('rubric' in entry.value.question) {
            const reference = entry.value.question.rubric;
            if (!rubrics.has(assessmentResourceId(reference)))
              rubrics.set(assessmentResourceId(reference), (await readRubric(tx, reference)).value);
          }
        }
        return { bank: bank.value, entries, rubrics: [...rubrics.values()] };
      });
    },
    async listBanks(limit: number, cursor?: string) {
      let query = db
        .collection(collection.bank)
        .orderBy(FieldPath.documentId())
        .limit(limit + 1);
      if (cursor) query = query.startAfter(cursor);
      const snapshots = (await query.get()).docs,
        page = snapshots.slice(0, limit);
      return {
        items: page.map((doc) => {
          const reference = stored(() =>
            assessmentVersionRefSchema.parse({
              id: doc.data().metadata?.id,
              version: doc.data().metadata?.version,
            }),
          );
          return readBank(doc, reference).metadata;
        }),
        nextCursor: snapshots.length > limit ? page.at(-1)!.id : null,
      };
    },
  };
}
export type AssessmentBankRepository = ReturnType<typeof assessmentBankRepository>;
