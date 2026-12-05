import { createHash } from 'node:crypto';
import {
  mentorReplySchema,
  type MentorReply,
  type MentorSession,
  type MentorSubmit,
  type MemoryView,
} from '@competencyprep/contracts';
import { ApiError } from '../domain.js';
export const promptVersion = 'mentor-v1';
export const limits = {
  inputBytes: 7936,
  inputTokens: 8192,
  outputTokens: 2048,
  ownerRequests: 10,
  ownerTokens: 100000,
  globalRequests: 1000,
  globalTokens: 10000000,
  leaseMs: 120000,
  maxTurns: 30,
  maxSessions: 50,
} as const;
export const digest = (data: unknown) =>
  createHash('sha256').update(JSON.stringify(data)).digest('hex');
export function guidedReady(view: MemoryView, topicId: string) {
  const topics = view.nodes.filter((n) => n.kind === 'topic');
  const index = topics.findIndex((n) => n.id === topicId);
  return (
    index >= 0 &&
    topics[index]!.progress.prerequisitesMet &&
    topics.slice(0, index).every((n) => ['mastered', 'revision-due'].includes(n.progress.state))
  );
}
export function targetStage(session: MentorSession, action: string) {
  if (session.turns.length >= limits.maxTurns)
    throw new ApiError(
      429,
      'LESSON_TURN_LIMIT',
      'This lesson has reached 30 saved responses. Start another lesson.',
    );
  if (action === 'feedback') {
    if (!session.checkpoint?.result)
      throw new ApiError(
        409,
        'ANSWERS_REQUIRED',
        'Submit the checkpoint before requesting feedback.',
      );
    return 6;
  }
  if (action === 'next') {
    if (session.stage === 5)
      throw new ApiError(
        409,
        'CHECKPOINT_REQUIRED',
        'Submit the checkpoint or start a new topic. Practice never awards mastery.',
      );
    return session.stage + 1;
  }
  if (action === 'reteach') {
    if (!session.checkpoint?.result?.needsPractice)
      throw new ApiError(
        409,
        'RETEACH_UNAVAILABLE',
        'A failed practice checkpoint is required before reteaching.',
      );
    return 1;
  }
  if (session.stage === 0 || session.stage === 5)
    throw new ApiError(
      409,
      'LESSON_STAGE',
      'Start the lesson first. Checkpoint answers stay private until submission.',
    );
  return session.stage;
}
export function validateReply(
  text: string,
  stage: number,
  citationIds: string[],
  previousQuestions: string[] = [],
): MentorReply {
  try {
    const data = mentorReplySchema.parse(JSON.parse(text));
    if (data.citations.some((id) => !citationIds.includes(id))) throw new Error('Unknown citation');
    if (
      stage === 5
        ? !data.questions || !data.practical
        : data.questions !== null || data.practical !== null
    )
      throw new Error('Wrong stage');
    if (data.questions) {
      const normalize = (s: string) =>
        s.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
      const questions = data.questions.map((q) => normalize(q.question)),
        previous = new Set(previousQuestions.map(normalize));
      if (new Set(questions).size !== questions.length || questions.some((q) => previous.has(q)))
        throw new Error('Repeated checkpoint scenario');
    }
    return data;
  } catch {
    throw new ApiError(
      502,
      'INVALID_MENTOR_REPLY',
      'The model returned an invalid lesson. Saved lessons remain available; a new request may use provider quota.',
    );
  }
}
export function gradePractice(
  questions: NonNullable<MentorReply['questions']>,
  input: MentorSubmit,
  at: string,
) {
  if (questions.length !== input.answers.length)
    throw new ApiError(400, 'INVALID_ANSWERS', 'Answer every checkpoint question once.');
  const correct = questions.filter((q, i) => q.answerIndex === input.answers[i]).length;
  return {
    answers: input.answers,
    practicalAnswer: input.practicalAnswer,
    correct,
    total: questions.length,
    needsPractice: correct / questions.length < 0.8,
    feedback: questions.map((q) => ({ answerIndex: q.answerIndex, explanation: q.explanation })),
    submittedAt: at,
  };
}
export function billedTokens(input: number | null, output: number | null, reserved: number) {
  // Missing/invalid/over-limit usage is ambiguous: retain the full conservative charge.
  return input !== null &&
    output !== null &&
    Number.isSafeInteger(input) &&
    Number.isSafeInteger(output) &&
    input >= 0 &&
    input <= limits.inputTokens &&
    output >= 0 &&
    output <= limits.outputTokens &&
    input + output <= reserved
    ? input + output
    : reserved;
}
