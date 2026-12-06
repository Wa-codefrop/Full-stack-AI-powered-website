import { z } from 'zod';
import {
  civilDateSchema,
  curriculumIdSchema,
  programmeSchema,
  timeZoneSchema,
} from './learning.js';

export const memoryCreateSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    curriculum: z.object({ id: curriculumIdSchema, version: curriculumIdSchema }).strict(),
    programme: programmeSchema.nullable(),
    timeZone: timeZoneSchema,
  })
  .strict();
export type MemoryCreate = z.infer<typeof memoryCreateSchema>;
export const memoryMapSchema = memoryCreateSchema
  .extend({
    id: z.string().uuid(),
    revision: z.number().int().min(0).default(0),
    createdAt: z.string().datetime(),
  })
  .strict();
export type MemoryMap = z.infer<typeof memoryMapSchema>;
export const personalMemorySchema = z
  .object({
    confidence: z.number().int().min(0).max(5).nullable(),
    currentlyLearning: z.boolean(),
    notes: z.string().max(8000),
    mistakes: z.array(z.string().trim().min(1).max(200)).max(20),
    subtopics: z.array(z.string().trim().min(1).max(160)).max(20),
    relatedTopicIds: z.array(curriculumIdSchema).max(20),
    dependencyTopicIds: z.array(curriculumIdSchema).max(20),
    studySessions: z
      .array(
        z
          .object({
            id: z.string().uuid(),
            studiedOn: civilDateSchema,
            minutes: z.number().int().min(1).max(720),
            kind: z.enum(['study', 'revision']),
          })
          .strict(),
      )
      .max(200),
  })
  .strict()
  .superRefine((p, ctx) => {
    for (const values of [
      p.relatedTopicIds,
      p.dependencyTopicIds,
      p.subtopics,
      p.studySessions.map((s) => s.id),
    ])
      if (new Set(values).size !== values.length)
        ctx.addIssue({ code: 'custom', message: 'Personal memory entries must be unique.' });
  });
export type PersonalMemory = z.infer<typeof personalMemorySchema>;
export const personalMemoryUpdateSchema = z
  .object({
    expectedRevision: z.number().int().min(0),
    personal: personalMemorySchema,
  })
  .strict();
export const evidenceInputSchema = z
  .object({
    sourceId: z.string().uuid(),
    kind: z.enum(['objective', 'practical', 'revision']),
    score: z.number().min(0).max(100),
    misconceptions: z.array(z.string().trim().min(1).max(200)).max(10),
    mistakes: z.array(z.string().trim().min(1).max(200)).max(10),
    gradingPolicyVersion: curriculumIdSchema,
    // Trusted assessment services may record a failed stricter threshold/criterion gate.
    // Omitted on older evidence; no student-facing API accepts graded evidence.
    gateSatisfied: z.boolean().optional(),
  })
  .strict();
export const memoryEvidenceSchema = evidenceInputSchema
  .extend({ recordedAt: z.string().datetime() })
  .strict();
export type MemoryEvidence = z.infer<typeof memoryEvidenceSchema>;
export type EvidenceInput = z.infer<typeof evidenceInputSchema>;
export const memoryRecommendationInputSchema = z
  .object({
    sourceId: z.string().uuid(),
    text: z.string().trim().min(1).max(1200),
    providerId: z.string().min(1).max(100),
    model: z.string().min(1).max(200),
  })
  .strict();
export const memoryRecommendationSchema = memoryRecommendationInputSchema
  .extend({ recordedAt: z.string().datetime() })
  .strict();
export type MemoryRecommendationInput = z.infer<typeof memoryRecommendationInputSchema>;
export const masteryPolicySchema = z
  .object({
    version: curriculumIdSchema,
    weights: z
      .object({
        objective: z.number().int().min(1).max(98),
        practical: z.number().int().min(1).max(98),
        revision: z.number().int().min(1).max(98),
      })
      .strict(),
    masteryThreshold: z.number().min(60).max(100),
    componentThreshold: z.number().min(50).max(100),
    weakThreshold: z.number().min(0).max(59),
    consistencyWindow: z.number().int().min(2).max(20),
    consistencyThreshold: z.number().min(0.5).max(1),
    repeatedMisconceptionLimit: z.number().int().min(2).max(10),
    revisionDays: z.number().int().min(1).max(365),
    retentionHalfLifeDays: z.number().int().min(1).max(365),
  })
  .strict()
  .superRefine((p, ctx) => {
    if (
      Object.values(p.weights).reduce((a, b) => a + b, 0) !== 100 ||
      p.weakThreshold >= p.componentThreshold
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Weights must total 100 and weak threshold must be below component threshold.',
      });
  });
export type MasteryPolicy = z.infer<typeof masteryPolicySchema>;
export const memoryStateSchema = z
  .object({
    revision: z.number().int().min(0),
    personal: personalMemorySchema,
    evidence: z.array(memoryEvidenceSchema).max(50),
    attempts: z.number().int().min(0),
    recommendations: z.array(memoryRecommendationSchema).max(10),
  })
  .strict();
export type MemoryState = z.infer<typeof memoryStateSchema>;
export const knowledgeStates = [
  'not-started',
  'learning',
  'needs-practice',
  'mastered',
  'weak',
  'revision-due',
] as const;
export type KnowledgeState = (typeof knowledgeStates)[number];
export interface MemoryProgress {
  state: KnowledgeState;
  score: number | null;
  retentionEstimate: number | null;
  confidence: number | null;
  attempts: number;
  studyMinutes: number;
  lastStudiedOn: string | null;
  lastSuccessfulAt: string | null;
  nextRevisionOn: string | null;
  revisionDue: boolean;
  consistency: number | null;
  misconceptions: string[];
  prerequisitesMet: boolean;
  explanation: string;
  nextAction: string;
  componentScores: Record<MemoryEvidence['kind'], number | null>;
}
export interface MemoryNode {
  id: string;
  name: string;
  description: string;
  kind: 'subject' | 'topic' | 'subtopic';
  courseId: string;
  topicId: string | null;
  parentId: string | null;
  origin: 'curriculum' | 'personal';
  progress: MemoryProgress;
}
export interface MemoryEdge {
  id: string;
  source: string;
  target: string;
  kind: 'contains' | 'prerequisite' | 'related' | 'learning-path' | 'mastery-prerequisite';
  origin: 'curriculum' | 'application' | 'personal';
  explanation: string;
}
export interface MemoryView {
  map: MemoryMap;
  nodes: MemoryNode[];
  edges: MemoryEdge[];
  policy: { approved: boolean; policy: MasteryPolicy };
  generatedAt: string;
  evidenceWindow: number;
}
export interface MemoryTopicDetail {
  node: MemoryNode;
  state: MemoryState;
  prerequisites: MemoryNode[];
  related: MemoryNode[];
  exercises: string[];
  aiRecommendations: string[];
}
export interface MemoryHistoryEvent {
  id: string;
  at: string;
  action: string;
  topicId?: string;
}
