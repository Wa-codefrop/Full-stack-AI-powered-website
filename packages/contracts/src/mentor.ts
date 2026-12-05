import { z } from 'zod';
import { curriculumIdSchema } from './learning.js';

export const mentorModes = ['guided', 'flexible', 'revision', 'examination', 'interview'] as const;
export const mentorStages = [
  'Everyday explanation',
  'Technical breakdown',
  'Examination radar',
  'Interview angle',
  'Checkpoint',
] as const;
export const mentorActions = [
  'next',
  'simpler',
  'technical',
  'analogy',
  'example',
  'application',
  'diagram',
  'code',
  'steps',
  'language',
  'practice',
  'interview',
  'examination',
  'correction',
  'reteach',
  'feedback',
] as const;
export const mentorConsentSchema = z
  .object({
    external: z.boolean(),
    preferences: z.boolean(),
    memory: z.boolean(),
    notes: z.boolean(),
    conversation: z.boolean(),
  })
  .strict();
export const mentorCreateSchema = z
  .object({
    mapId: z.string().uuid(),
    topicId: curriculumIdSchema,
    mode: z.enum(mentorModes),
    language: z.enum(['English', 'Urdu', 'Arabic', 'Spanish', 'French']),
    objective: z.string().trim().max(500),
    roadmapId: z.string().uuid().nullable(),
    consent: mentorConsentSchema,
  })
  .strict()
  .refine((x) => !x.consent.notes || x.consent.memory, 'Notes require learning-memory consent.');
export const mentorGenerateSchema = z
  .object({
    expectedRevision: z.number().int().min(0),
    action: z.enum(mentorActions),
    message: z.string().trim().max(500).default(''),
    targetLanguage: z.enum(['English', 'Urdu', 'Arabic', 'Spanish', 'French']).optional(),
  })
  .strict();
export const mentorSubmitSchema = z
  .object({
    expectedRevision: z.number().int().min(0),
    answers: z.array(z.number().int().min(0).max(3)).min(3).max(5),
    practicalAnswer: z.string().trim().min(1).max(4000),
  })
  .strict();
export const mentorConsentUpdateSchema = z
  .object({ expectedRevision: z.number().int().min(0), consent: mentorConsentSchema })
  .strict()
  .refine((x) => !x.consent.notes || x.consent.memory, 'Notes require learning-memory consent.');
const text = z.string().trim().min(1).max(1200);
const questionSchema = z
  .object({
    question: text,
    options: z
      .array(z.string().trim().min(1).max(300))
      .length(4)
      .refine((a) => new Set(a).size === 4),
    answerIndex: z.number().int().min(0).max(3),
    explanation: text,
  })
  .strict();
export const mentorDiagramSchema = z
  .object({
    nodes: z
      .array(
        z
          .object({
            id: z.string().regex(/^[a-zA-Z0-9_-]{1,24}$/),
            label: z.string().trim().min(1).max(80),
          })
          .strict(),
      )
      .max(10),
    edges: z
      .array(
        z
          .object({ from: z.string().max(24), to: z.string().max(24), label: z.string().max(80) })
          .strict(),
      )
      .max(20),
  })
  .strict()
  .superRefine((d, c) => {
    const ids = new Set(d.nodes.map((n) => n.id));
    if (ids.size !== d.nodes.length || d.edges.some((e) => !ids.has(e.from) || !ids.has(e.to)))
      c.addIssue({ code: 'custom', message: 'Diagram references must be valid and unique.' });
  });
export const mentorReplySchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    markdown: z.string().trim().min(1).max(7000),
    summary: z.string().trim().min(1).max(800),
    uncertainty: z.string().max(600),
    citations: z.array(z.string().min(1).max(120)).max(8),
    diagram: mentorDiagramSchema.nullable(),
    questions: z.array(questionSchema).min(3).max(5).nullable(),
    practical: text.nullable(),
  })
  .strict();
export type MentorCreate = z.infer<typeof mentorCreateSchema>;
export type MentorConsent = z.infer<typeof mentorConsentSchema>;
export type MentorGenerate = z.infer<typeof mentorGenerateSchema>;
export type MentorReply = z.infer<typeof mentorReplySchema>;
export type MentorSubmit = z.infer<typeof mentorSubmitSchema>;
export type MentorTurn = {
  id: string;
  stage: number;
  action: MentorGenerate['action'];
  at: string;
  providerId: string;
  model: string;
  title: string;
  markdown: string;
  uncertainty: string;
  citations: string[];
  diagram: MentorReply['diagram'];
};
export type MentorCheckpoint = {
  questions: { question: string; options: string[] }[];
  practical: string;
  result: null | {
    answers: number[];
    practicalAnswer: string;
    correct: number;
    total: number;
    needsPractice: boolean;
    feedback: { answerIndex: number; explanation: string }[];
    submittedAt: string;
  };
};
export type MentorSession = MentorCreate & {
  id: string;
  title: string;
  revision: number;
  consentEpoch: number;
  createdAt: string;
  stage: number;
  turns: MentorTurn[];
  summary: string;
  checkpoint: MentorCheckpoint | null;
  practiceHistory: MentorCheckpoint[];
  contextKey: string | null;
  contextNotice: string | null;
  deleted: boolean;
};
export type MentorUsage = {
  day: string;
  requests: number;
  chargedTokens: number;
  activeUntil: number;
  limitRequests: number;
  limitTokens: number;
};
export type MentorSessionSummary = Pick<
  MentorSession,
  'id' | 'title' | 'mode' | 'stage' | 'revision' | 'createdAt'
>;
