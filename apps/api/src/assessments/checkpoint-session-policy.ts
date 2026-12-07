import { checkpointSubmissionSchema, type CheckpointSessionState } from '@competencyprep/contracts';
import { attemptDigest } from './attempt-policy.js';
import {
  gradeCheckpoint,
  validateCheckpointMaterial,
  type CheckpointMaterial,
} from './checkpoint-grading.js';

export type CheckpointSessionPaper = Omit<
  CheckpointSessionState,
  | 'id'
  | 'startedAt'
  | 'deadlineAt'
  | 'status'
  | 'revision'
  | 'submittedAt'
  | 'submissionReason'
  | 'answers'
  | 'flaggedQuestionIds'
>;
export type PreparedCheckpointSession = {
  paper: CheckpointSessionPaper;
  material: CheckpointMaterial;
  seed: string;
};
const ordered = <T>(values: T[], seed: string, id: (v: T) => string) =>
  [...values].sort((a, b) =>
    attemptDigest([seed, id(a)]).localeCompare(attemptDigest([seed, id(b)])),
  );
export function prepareCheckpointSession(
  materialInput: CheckpointMaterial,
  memoryMapId: string,
  approvedAt: string,
  seed: string,
): PreparedCheckpointSession {
  const material = validateCheckpointMaterial(materialInput);
  for (const entry of material.objective)
    entry.question.options = ordered(
      entry.question.options,
      seed,
      (o) => `${entry.question.id}:${o.id}`,
    );
  const questions = ordered(
    [...material.objective, ...material.practical].map((e) => e.question),
    seed,
    (q) => q.id,
  );
  const rubrics = [
    ...new Map(
      material.practical.map((p) => [`${p.rubric.id}:${p.rubric.version}`, p.rubric]),
    ).values(),
  ];
  return {
    material,
    seed,
    paper: {
      memoryMapId,
      definition: material.definition,
      approvedAt,
      mode: 'checkpoint',
      policyVersion: 'checkpoint-v1',
      questions,
      rubrics,
      durationSeconds: material.definition.durationMinutes * 60,
    },
  };
}
export function gradeCheckpointSubmission(
  state: CheckpointSessionState,
  material: CheckpointMaterial,
) {
  const grade = gradeCheckpoint(material, state.answers, []);
  return checkpointSubmissionSchema.parse({
    gradingVersion: 'checkpoint-v1',
    submittedAt: state.submittedAt,
    elapsedSeconds: Math.max(
      0,
      Math.floor((Date.parse(state.submittedAt!) - Date.parse(state.startedAt)) / 1000),
    ),
    objective: grade.objective,
    outcome: grade.outcome,
    pendingPracticalCount: grade.pendingPracticalCount,
    evaluationStatus: 'not-evaluated',
    masteryAwarded: false,
    questions: grade.questions.map((q) => {
      const key = material.objective.find((k) => k.question.id === q.questionId)!;
      return { ...q, correctOptionIds: key.key, explanation: key.explanation };
    }),
  });
}
