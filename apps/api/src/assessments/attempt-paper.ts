import {
  assessmentQuestionSchema,
  type AttemptCreate,
  type AttemptState,
  type AssessmentQuestion,
} from '@competencyprep/contracts';
import { ApiError } from '../domain.js';
import { nsctCurriculum } from '../learning/curricula.js';
import type { AssessmentBankRepository } from './bank-repository.js';
import { assembleNsctPaper } from './assembler.js';
import { bankQuestionSchema, type BankQuestion } from './questions.js';
import { attemptDigest } from './attempt-policy.js';

type Snapshot = Awaited<ReturnType<AssessmentBankRepository['loadForAttempt']>>;
type Paper = Omit<
  AttemptState,
  | 'id'
  | 'startedAt'
  | 'deadlineAt'
  | 'status'
  | 'submittedAt'
  | 'submissionReason'
  | 'revision'
  | 'answers'
  | 'flaggedQuestionIds'
>;
export type PreparedAttempt = { paper: Paper; keys: BankQuestion[]; seed: string };
const ordered = <T>(items: T[], seed: string, id: (item: T) => string) =>
  [...items].sort((a, b) =>
    attemptDigest([seed, id(a)]).localeCompare(attemptDigest([seed, id(b)])),
  );

export function prepareAttemptPaper(
  input: AttemptCreate,
  snapshot: Snapshot,
  seed: string,
): PreparedAttempt {
  const objective = snapshot.entries.flatMap(({ publication, review }) =>
    'key' in publication
      ? [
          bankQuestionSchema.parse({
            question: publication.question,
            key: publication.key,
            explanation: publication.explanation,
            review: { status: 'published', ...review },
          }),
        ]
      : [],
  );
  let questions: AssessmentQuestion[],
    blueprint: AttemptState['blueprint'] = null;
  if (input.mode === 'nsct-part-a-practice') {
    if (
      snapshot.bank.curriculum.id !== nsctCurriculum.id ||
      snapshot.bank.curriculum.version !== nsctCurriculum.version
    )
      throw new ApiError(
        400,
        'NSCT_SOURCE_REQUIRED',
        'NSCT Part A practice requires the active NSCT curriculum version.',
      );
    let assembled: ReturnType<typeof assembleNsctPaper>;
    try {
      assembled = assembleNsctPaper(
        { programme: input.programme, questionCount: input.questionCount },
        objective,
        seed,
      );
    } catch {
      throw new ApiError(
        422,
        'ASSESSMENT_COVERAGE_INSUFFICIENT',
        'The bank cannot satisfy this complete NSCT Part A practice blueprint.',
      );
    }
    questions = assembled.publicPaper.questions;
    const b = assembled.publicPaper.blueprint;
    blueprint = {
      profileId: b.profileId,
      profileVersion: b.profileVersion,
      roundingPolicy: b.policyVersion,
      officialRoundingRule: false,
      courses: b.courses.map(({ id, count }) => ({ id, count })),
      jointCognitiveGa: b.jointCognitiveGa.map(({ level, ga, count }) => ({ level, ga, count })),
      partBIncluded: false,
    };
  } else {
    if (snapshot.entries.length < input.questionCount)
      throw new ApiError(
        422,
        'ASSESSMENT_BANK_TOO_SMALL',
        'The reviewed bank has fewer questions than requested.',
      );
    questions = ordered(
      snapshot.entries,
      seed,
      (e) => `${e.publication.question.id}:${e.publication.question.version}`,
    )
      .slice(0, input.questionCount)
      .map(({ publication }) => {
        const question = assessmentQuestionSchema.parse(publication.question);
        if ('options' in question)
          question.options = ordered(
            question.options,
            seed,
            (option) => `${question.id}:${option.id}`,
          );
        return question;
      });
  }
  const keys = questions.flatMap((q) => {
    const key = objective.find((entry) => entry.question.id === q.id);
    return key ? [bankQuestionSchema.parse({ ...key, question: q })] : [];
  });
  const rubrics = snapshot.rubrics
    .filter((r) =>
      questions.some(
        (q) =>
          'rubric' in q && q.rubric.id === r.rubric.id && q.rubric.version === r.rubric.version,
      ),
    )
    .map((r) => r.rubric);
  return {
    seed,
    keys,
    paper: {
      bank: input.bank,
      curriculum: snapshot.bank.curriculum,
      title: snapshot.bank.title,
      mode: input.mode,
      programme: input.mode === 'nsct-part-a-practice' ? input.programme : null,
      blueprint,
      policyVersion: 'objective-practice-v1',
      practiceOnly: true,
      masteryEligible: false,
      durationSeconds: input.mode === 'practice' ? input.durationMinutes * 60 : 7200,
      wrongAnswerPenaltyBps: input.mode === 'practice' ? input.wrongAnswerPenaltyBps : 0,
      questions,
      rubrics,
    },
  };
}
