import { z } from 'zod';
import {
  civilDateSchema,
  curriculumIdSchema,
  programmeSchema,
  studyDaysSchema,
  timeZoneSchema,
} from './learning.js';

const boundedTitle = z.string().trim().min(1).max(160);
const minutes = z.number().int().min(5).max(1440);
const unique = (a: string[]) => new Set(a).size === a.length;
export const roadmapSettingsSchema = z
  .object({
    startDate: civilDateSchema,
    targetDate: civilDateSchema,
    timeZone: timeZoneSchema,
    dailyMinutes: z.number().int().min(0).max(720),
    studyDays: studyDaysSchema,
    restDays: studyDaysSchema,
    restDates: z.array(civilDateSchema).max(730),
    dayBudgets: z
      .array(
        z
          .object({
            day: z.number().int().min(0).max(6),
            minutes: z.number().int().min(0).max(720),
          })
          .strict(),
      )
      .max(7),
    commitments: z
      .array(
        z
          .object({
            id: z.string().uuid(),
            date: civilDateSchema,
            minutes: z.number().int().min(0).max(720),
            title: boundedTitle,
            kind: z.enum(['personal', 'assignment', 'examination']),
          })
          .strict(),
      )
      .max(200),
  })
  .strict()
  .superRefine((s, ctx) => {
    const span =
      (Date.parse(`${s.targetDate}T00:00:00Z`) - Date.parse(`${s.startDate}T00:00:00Z`)) / 86400000;
    if (span < 0 || span > 1095)
      ctx.addIssue({
        code: 'custom',
        message: 'Choose a start before the deadline, within a three-year planning window.',
        path: ['targetDate'],
      });
    if (s.studyDays.some((day) => s.restDays.includes(day)))
      ctx.addIssue({
        code: 'custom',
        message: 'Study days and rest days must differ.',
        path: ['restDays'],
      });
    if (
      new Set(s.dayBudgets.map((v) => v.day)).size !== s.dayBudgets.length ||
      new Set(s.commitments.map((v) => v.id)).size !== s.commitments.length
    )
      ctx.addIssue({ code: 'custom', message: 'Remove duplicate budget days or commitment IDs.' });
  });
export const manualTaskSchema = z
  .object({
    id: z.string().uuid(),
    title: boundedTitle,
    subject: boundedTitle,
    subtopics: z.array(boundedTitle).max(20),
    minutes,
    kind: z.enum(['study', 'revision', 'mock', 'placement', 'assignment', 'milestone', 'prompt']),
    prerequisiteIds: z.array(z.string().uuid()).max(100),
    deadline: civilDateSchema.optional(),
    earliestDate: civilDateSchema.optional(),
  })
  .strict();
export const roadmapCreateSchema = z
  .object({
    title: boundedTitle,
    objective: z.string().trim().min(1).max(1000),
    mode: z.enum(['deterministic', 'manual', 'ai', 'hybrid', 'template']),
    curriculum: z
      .object({ id: curriculumIdSchema, version: curriculumIdSchema })
      .strict()
      .optional(),
    programme: programmeSchema.optional(),
    settings: roadmapSettingsSchema,
    customTasks: z.array(manualTaskSchema).max(200),
    excludedTopicIds: z.array(curriculumIdSchema).max(1000).refine(unique),
    acknowledgeSourceExclusions: z.boolean(),
    priorityCourseIds: z.array(curriculumIdSchema).max(100).refine(unique),
    weakCourseIds: z.array(curriculumIdSchema).max(100).refine(unique),
    strongCourseIds: z.array(curriculumIdSchema).max(100).refine(unique),
    knownPrerequisiteCourseIds: z.array(curriculumIdSchema).max(100).refine(unique),
    reviewedExternalPrerequisites: z.array(z.string().min(1).max(160)).max(50).refine(unique),
    topicMinutes: z.array(z.object({ topicId: curriculumIdSchema, minutes }).strict()).max(1000),
    revisionMinutes: z
      .number()
      .int()
      .min(0)
      .max(1440)
      .refine((n) => n === 0 || n >= 5, 'Use 0 to skip, or reserve at least 5 minutes.'),
    mockMinutes: z
      .number()
      .int()
      .min(0)
      .max(1440)
      .refine((n) => n === 0 || n >= 5, 'Use 0 to skip, or reserve at least 5 minutes.'),
    includePromptPractice: z.boolean(),
    aiConsent: z.boolean(),
  })
  .strict()
  .superRefine((r, ctx) => {
    if (r.mode !== 'manual' && !r.curriculum)
      ctx.addIssue({ code: 'custom', message: 'Select a curriculum for this mode.' });
    if (r.mode === 'manual' && !r.customTasks.length)
      ctx.addIssue({ code: 'custom', message: 'Add at least one manual task.' });
    if (['ai', 'hybrid'].includes(r.mode) && !r.aiConsent)
      ctx.addIssue({ code: 'custom', message: 'AI recommendations require explicit consent.' });
    if (r.excludedTopicIds.length && !r.acknowledgeSourceExclusions)
      ctx.addIssue({
        code: 'custom',
        message: 'Acknowledge the warning before excluding source topics.',
      });
    if (r.weakCourseIds.some((id) => r.strongCourseIds.includes(id)))
      ctx.addIssue({ code: 'custom', message: 'Strong and weak subjects must differ.' });
    if (!unique(r.customTasks.map((t) => t.id)) || !unique(r.topicMinutes.map((t) => t.topicId)))
      ctx.addIssue({ code: 'custom', message: 'Task IDs and topic estimates must be unique.' });
  });
export const roadmapTaskSchema = z
  .object({
    id: z.string().min(1).max(100),
    title: z.string().min(1).max(3000),
    subject: boundedTitle,
    courseId: curriculumIdSchema,
    topicId: curriculumIdSchema.nullable(),
    sourceRequired: z.boolean(),
    origin: z.enum(['source', 'manual', 'application']),
    subtopics: z.array(z.string().min(1).max(500)).max(40),
    kind: manualTaskSchema.shape.kind,
    minutes: z.number().int().min(5).max(3240),
    prerequisiteIds: z.array(z.string().min(1).max(100)).max(200),
    prerequisiteCourseIds: z.array(curriculumIdSchema).max(100),
    windowStart: civilDateSchema,
    deadline: civilDateSchema,
    priority: z.number().min(0).max(100000),
    status: z.enum(['todo', 'in-progress', 'completed', 'excluded']),
    completedAt: z.string().datetime().nullable(),
    allocations: z
      .array(
        z
          .object({
            date: civilDateSchema,
            minutes: z.number().int().min(1).max(720),
            sequence: z.number().int().min(0),
          })
          .strict(),
      )
      .max(1096),
  })
  .strict();
export const scheduleResultSchema = z
  .object({
    feasible: z.boolean(),
    requiredMinutes: z.number().int().min(0),
    availableMinutes: z.number().int().min(0),
    scheduledMinutes: z.number().int().min(0),
    remainingMinutes: z.number().int().min(0),
    unscheduled: z
      .array(
        z
          .object({
            taskId: z.string(),
            minutes: z.number().int().min(0),
            reason: z.enum(['capacity', 'prerequisite', 'deadline']),
          })
          .strict(),
      )
      .max(2000),
    warnings: z.array(z.string().max(1000)).max(100),
    alternatives: z.array(z.string().max(500)).max(10),
  })
  .strict();
export const roadmapSchema = z
  .object({
    id: z.string().uuid(),
    revision: z.number().int().min(1),
    input: roadmapCreateSchema,
    status: z.enum(['active', 'paused', 'archived']),
    tasks: z.array(roadmapTaskSchema).max(2000),
    result: scheduleResultSchema,
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    aiAdvice: z
      .object({
        courseOrder: z.array(curriculumIdSchema).max(100),
        explanation: z.string().max(1000),
        providerId: z.string().max(100),
        model: z.string().max(200),
      })
      .strict()
      .nullable(),
  })
  .strict();
export const roadmapTaskUpdateSchema = z
  .object({
    expectedRevision: z.number().int().min(1),
    status: z.enum(['todo', 'in-progress', 'completed']),
  })
  .strict();
export const roadmapActionSchema = z
  .object({
    expectedRevision: z.number().int().min(1),
    action: z.enum(['pause', 'resume', 'archive', 'duplicate']),
  })
  .strict();
export const rescheduleInputSchema = z
  .object({
    expectedRevision: z.number().int().min(1),
    input: roadmapCreateSchema,
    fromDate: civilDateSchema,
    preferredTaskOrder: z.array(z.string().min(1).max(100)).max(2000).refine(unique),
    reason: z.enum(['availability', 'missed', 'assessment', 'customization']),
  })
  .strict();
export type RoadmapCreate = z.infer<typeof roadmapCreateSchema>;
export type RoadmapSettings = z.infer<typeof roadmapSettingsSchema>;
export type RoadmapTask = z.infer<typeof roadmapTaskSchema>;
export type Roadmap = z.infer<typeof roadmapSchema>;
export type ScheduleResult = z.infer<typeof scheduleResultSchema>;
export type RescheduleInput = z.infer<typeof rescheduleInputSchema>;
export const roadmapProposalSchema = z
  .object({
    id: z.string().uuid(),
    roadmapId: z.string().uuid(),
    baseRevision: z.number().int().min(1),
    state: z.enum(['pending', 'applied']),
    expiresAt: z.string().datetime(),
    reason: rescheduleInputSchema.shape.reason,
    fromDate: civilDateSchema,
    explanation: z.string().min(1).max(1000),
    candidate: roadmapSchema,
  })
  .strict();
export type RoadmapProposal = z.infer<typeof roadmapProposalSchema>;
export type RoadmapSummary = {
  id: string;
  title: string;
  status: Roadmap['status'];
  revision: number;
  targetDate: string;
  timeZone: string;
  feasible: boolean;
  remainingMinutes: number;
};
export type RoadmapEvent = {
  id: string;
  action: string;
  at: string;
  taskId?: string;
  proposalId?: string;
};
