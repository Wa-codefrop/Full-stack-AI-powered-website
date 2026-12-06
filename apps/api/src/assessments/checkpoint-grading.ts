import { createHash } from 'node:crypto';
import { z } from 'zod';
import {
  assessmentRubricSchema,
  checkpointAnswersSchema,
  checkpointDefinitionSchema,
  checkpointEvaluationsSchema,
  curriculumSchema,
  normalizedAssessmentText,
  practicalEvaluationSchema,
  subjectiveQuestionSchema,
  type AssessmentRubric,
  type CheckpointDefinition,
  type CheckpointOutcome,
} from '@competencyprep/contracts';
import { ApiError, type Identity } from '../domain.js';
import type { AssessmentBankRepository } from './bank-repository.js';
import { bankQuestionSchema, gradeObjective, type BankQuestion } from './questions.js';
import { requireCheckpointPublisher } from './checkpoint-policy.js';

type Ref = { id: string; version: string };
type Snapshot = Awaited<ReturnType<AssessmentBankRepository['loadForAttempt']>>;
type Practical = { question: z.infer<typeof subjectiveQuestionSchema>; rubric: AssessmentRubric };
export type CheckpointMaterial = {
  definition: CheckpointDefinition;
  objective: BankQuestion[];
  practical: Practical[];
};
const same = (a: Ref, b: Ref) => a.id === b.id && a.version === b.version;
export const checkpointResponseDigest = (text: string) =>
  createHash('sha256').update(text, 'utf16le').digest('hex');
const invalid = () =>
  new ApiError(422, 'CHECKPOINT_MATERIAL_INVALID', 'Checkpoint questions or rubrics do not match.');
export function validateCheckpointMaterial(input: unknown): CheckpointMaterial {
  const parsed = z
    .object({
      definition: checkpointDefinitionSchema,
      objective: z.array(bankQuestionSchema).min(1).max(50),
      practical: z
        .array(
          z.object({ question: subjectiveQuestionSchema, rubric: assessmentRubricSchema }).strict(),
        )
        .min(1)
        .max(10),
    })
    .strict()
    .parse(input);
  const { definition, objective, practical } = parsed;
  const all = [...objective, ...practical].map((entry) => entry.question);
  if (
    objective.length !== definition.objectiveQuestions.length ||
    practical.length !== definition.practicalQuestions.length ||
    new Set(all.map((q) => q.id)).size !== all.length ||
    new Set(all.map((q) => normalizedAssessmentText(q.prompt))).size !== all.length ||
    all.some((q) => q.courseId !== definition.courseId || q.topicId !== definition.topicId) ||
    objective.some(
      (entry) =>
        entry.review.status !== 'published' ||
        entry.question.maxMarks !== 1 ||
        !definition.objectiveQuestions.some((ref) => same(ref, entry.question)),
    ) ||
    practical.some(
      ({ question, rubric }) =>
        !['practical', 'programming', 'interview'].includes(question.kind) ||
        !definition.practicalQuestions.some((ref) => same(ref, question)) ||
        !same(question.rubric, rubric) ||
        question.kind !== rubric.kind,
    )
  )
    throw invalid();
  return { definition, objective, practical };
}

// Validates an administrator's proposed immutable definition against reviewed source material.
// Persistence, approval audit and student issuance are separate integration work.
export function prepareCheckpoint(
  identity: Identity,
  input: unknown,
  source: unknown,
  snapshot: Snapshot,
): CheckpointMaterial {
  requireCheckpointPublisher(identity);
  return loadCheckpointMaterial(input, source, snapshot);
}
// Internal source validation; callers obtain definitions from the approved repository.
export function loadCheckpointMaterial(
  input: unknown,
  source: unknown,
  snapshot: Snapshot,
): CheckpointMaterial {
  const definition = checkpointDefinitionSchema.parse(input),
    curriculum = curriculumSchema.safeParse(source);
  if (
    !curriculum.success ||
    !same(curriculum.data, definition.curriculum) ||
    !same(snapshot.bank, definition.bank) ||
    !same(snapshot.bank.curriculum, definition.curriculum) ||
    !curriculum.data.courses.some(
      (course) =>
        course.id === definition.courseId && course.topics.some((t) => t.id === definition.topicId),
    )
  )
    throw invalid();
  function entry(ref: Ref) {
    const found = snapshot.entries.find(({ publication }) => same(publication.question, ref));
    if (
      !found ||
      !same(found.publication.curriculum, definition.curriculum) ||
      !snapshot.bank.questions.some((question) => same(question, ref))
    )
      throw invalid();
    return found;
  }
  const objective = definition.objectiveQuestions.map((ref) => {
    const { publication, review } = entry(ref);
    if (!('key' in publication)) throw invalid();
    return bankQuestionSchema.parse({
      question: publication.question,
      key: publication.key,
      explanation: publication.explanation,
      review: { status: 'published', ...review },
    });
  });
  const practical = definition.practicalQuestions.map((ref) => {
    const { publication } = entry(ref);
    if (!('rubric' in publication.question)) throw invalid();
    const question = publication.question;
    const found = snapshot.rubrics.find((r) => same(r.rubric, question.rubric));
    if (
      !found ||
      !same(found.curriculum, definition.curriculum) ||
      found.courseId !== question.courseId ||
      found.topicId !== question.topicId
    )
      throw invalid();
    return { question, rubric: found.rubric };
  });
  return validateCheckpointMaterial({ definition, objective, practical });
}

export function gradePractical(
  rubricInput: unknown,
  responseInput: unknown,
  input: unknown,
  minimum = 80,
) {
  const rubric = assessmentRubricSchema.parse(rubricInput),
    response = z.string().max(6000).parse(responseInput),
    evaluation = practicalEvaluationSchema.parse(input),
    threshold = z.number().int().min(1).max(100).parse(minimum);
  if (
    evaluation.ratings.length !== rubric.criteria.length ||
    evaluation.ratings.some((r) => !rubric.criteria.some((c) => c.id === r.criterionId)) ||
    evaluation.ratings.some(
      (r) =>
        (r.level > 0 && (!response.trim() || !r.evidence.length)) ||
        r.evidence.some(
          (e) =>
            e.end <= e.start ||
            e.end > response.length ||
            !e.quote.trim() ||
            response.slice(e.start, e.end) !== e.quote,
        ),
    )
  )
    throw new ApiError(
      422,
      'CHECKPOINT_EVALUATION_INVALID',
      'Rubric evidence does not match the response.',
    );
  const criteria = rubric.criteria.map((criterion) => {
    const rating = evaluation.ratings.find((r) => r.criterionId === criterion.id)!;
    return {
      criterionId: criterion.id,
      level: rating.level,
      minimumLevel: criterion.minimumLevel,
      passed: rating.level >= criterion.minimumLevel,
    };
  });
  // Integer numerator / 4: every criterion has levels 0..4 and integer weights totaling 100.
  const weightedLevelUnits = rubric.criteria.reduce(
    (sum, c) => sum + c.weight * evaluation.ratings.find((r) => r.criterionId === c.id)!.level,
    0,
  );
  return {
    rubric: { id: rubric.id, version: rubric.version },
    evaluationId: evaluation.evaluationId,
    assistance: evaluation.assistance,
    gradingVersion: 'rubric-levels-v1' as const,
    weightedLevelUnits,
    percentage: weightedLevelUnits / 4,
    criteria,
    meetsMinimumPercentage: weightedLevelUnits >= threshold * 4,
    passed: weightedLevelUnits >= threshold * 4 && criteria.every((c) => c.passed),
  };
}

// Pure backend calculation only. No route accepts client grades or writes memory from this result.
export function gradeCheckpoint(
  material: CheckpointMaterial,
  answersInput: unknown,
  evaluationsInput: unknown,
) {
  const { definition, objective, practical } = validateCheckpointMaterial(material),
    answers = checkpointAnswersSchema.parse(answersInput),
    evaluations = checkpointEvaluationsSchema.parse(evaluationsInput);
  for (const answer of answers) {
    const q = [...objective, ...practical].find(
      (entry) => entry.question.id === answer.questionId,
    )?.question;
    if (!q || 'options' in q !== 'selectedOptionIds' in answer)
      throw new ApiError(400, 'CHECKPOINT_ANSWER_INVALID', 'Use only issued checkpoint responses.');
  }
  for (const entry of evaluations)
    if (!practical.some((p) => same(p.question, entry.question) && same(p.rubric, entry.rubric)))
      throw new ApiError(
        422,
        'CHECKPOINT_EVALUATION_INVALID',
        'Evaluation version does not match.',
      );
  const questions = objective.map((entry) => {
    const answer = answers.find((a) => a.questionId === entry.question.id);
    const selectedOptionIds =
      answer && 'selectedOptionIds' in answer ? answer.selectedOptionIds : [];
    return { questionId: entry.question.id, ...gradeObjective(entry, { selectedOptionIds }) };
  });
  const earnedUnits = questions.reduce((sum, q) => sum + q.earnedUnits, 0),
    possibleUnits = questions.reduce((sum, q) => sum + q.possibleUnits, 0),
    objectivePassed = earnedUnits * 100 >= possibleUnits * definition.minimumObjectivePercentage;
  const practicalResults = practical.map(({ question, rubric }) => {
    const entry = evaluations.find((e) => same(e.question, question)),
      answer = answers.find((a) => a.questionId === question.id),
      text = answer && 'text' in answer ? answer.text : '';
    const responseDigest = checkpointResponseDigest(text);
    if (entry && entry.responseDigest !== responseDigest)
      throw new ApiError(
        422,
        'CHECKPOINT_EVALUATION_INVALID',
        'Evaluation response does not match.',
      );
    return {
      questionId: question.id,
      responseDigest,
      grade: entry
        ? gradePractical(rubric, text, entry.evaluation, definition.minimumPracticalPercentage)
        : null,
    };
  });
  const pendingPracticalCount = practicalResults.filter((p) => !p.grade).length,
    failed = !objectivePassed || practicalResults.some((p) => p.grade && !p.grade.passed),
    outcome: CheckpointOutcome = failed
      ? 'needs-corrective-practice'
      : pendingPracticalCount
        ? 'pending-practical-review'
        : 'passed';
  return {
    definition: { id: definition.id, version: definition.version },
    gradingVersion: 'checkpoint-v1' as const,
    objective: {
      earnedUnits,
      possibleUnits,
      percentage: Math.round((earnedUnits * 10000) / possibleUnits) / 100,
      correct: questions.filter((q) => q.outcome === 'correct').length,
      incorrect: questions.filter((q) => q.outcome === 'incorrect').length,
      unanswered: questions.filter((q) => q.outcome === 'unanswered').length,
      passed: objectivePassed,
    },
    practical: practicalResults,
    pendingPracticalCount,
    outcome,
    // M03 additionally requires approved policy, revision evidence and consistency.
    masteryAwarded: false as const,
    questions,
  };
}
