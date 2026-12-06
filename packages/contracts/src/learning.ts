import { z } from 'zod';

export const programmeSchema = z.enum([
  'CS',
  'SE',
  'AI',
  'DS',
  'CY',
  'BI',
  'ISY',
  'MG',
  'IT',
  'CE',
]);
export const civilDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return (
      Number.isFinite(date.getTime()) &&
      date.toISOString().slice(0, 10) === value &&
      value >= '2000-01-01' &&
      value <= '2100-12-31'
    );
  }, 'Use a valid date between 2000 and 2100.');
export const timeZoneSchema = z
  .string()
  .min(1)
  .max(80)
  .refine((zone) => {
    try {
      new Intl.DateTimeFormat('en', { timeZone: zone });
      return true;
    } catch {
      return false;
    }
  }, 'Choose a supported time zone.');
const text = z.string().trim().min(1).max(160);
const uniqueTexts = z
  .array(text)
  .max(40)
  .refine((a) => new Set(a).size === a.length, 'Remove duplicate entries.');
export const studyDaysSchema = z
  .array(z.number().int().min(0).max(6))
  .max(7)
  .refine((a) => new Set(a).size === a.length, 'Choose each day once.');
export const learningPreferencesSchema = z
  .object({
    educationalLevel: text.optional(),
    degree: text.optional(),
    programme: programmeSchema.optional(),
    semester: z.number().int().min(1).max(24).optional(),
    institution: text.optional(),
    objectives: z.string().trim().min(1).max(1000).optional(),
    examination: text.optional(),
    targetDate: civilDateSchema.optional(),
    dailyMinutes: z.number().int().min(0).max(720).optional(),
    studyDays: studyDaysSchema.optional(),
    restDays: studyDaysSchema.optional(),
    language: text.optional(),
    knowledgeLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    strongSubjects: uniqueTexts.optional(),
    weakSubjects: uniqueTexts.optional(),
    targetScorePercent: z.number().min(0).max(100).optional(),
    pace: z.enum(['gentle', 'balanced', 'intensive']).optional(),
    programmingLanguage: text.optional(),
    targetJobRole: text.optional(),
    placementNeeds: z.string().trim().min(1).max(1000).optional(),
    timeZone: timeZoneSchema.optional(),
  })
  .strict()
  .superRefine((p, ctx) => {
    if (p.studyDays?.some((day) => p.restDays?.includes(day)))
      ctx.addIssue({
        code: 'custom',
        message: 'Study days and rest days must differ.',
        path: ['restDays'],
      });
    if (p.strongSubjects?.some((s) => p.weakSubjects?.includes(s)))
      ctx.addIssue({
        code: 'custom',
        message: 'A subject cannot be both strong and weak.',
        path: ['weakSubjects'],
      });
  });
export const preferencesUpdateSchema = z
  .object({
    expectedRevision: z.number().int().min(0),
    preferences: learningPreferencesSchema,
  })
  .strict();
export const diagnosticSummarySchema = z
  .object({
    attemptId: z.string().uuid(),
    recordedAt: z.string().datetime(),
    curriculum: z.object({ id: z.string(), version: z.string() }).strict(),
    bank: z.object({ id: z.string(), version: z.string() }).strict(),
    byCourse: z
      .array(
        z.object({ id: z.string(), percentage: z.number().min(0).max(100).nullable() }).strict(),
      )
      .max(100),
    notice: z.string().max(1000),
  })
  .strict();
export const preferencesStateSchema = z
  .object({
    revision: z.number().int().min(0),
    preferences: learningPreferencesSchema,
    updatedAt: z.string().datetime().nullable(),
    diagnostic: diagnosticSummarySchema.optional(),
  })
  .strict();
export type LearningPreferences = z.infer<typeof learningPreferencesSchema>;
export type PreferencesState = z.infer<typeof preferencesStateSchema>;
export type PreferencesUpdate = z.infer<typeof preferencesUpdateSchema>;

export const curriculumIdSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/);
const sourceSchema = z
  .object({
    sourceId: text,
    page: z.number().int().min(1).max(10000).nullable(),
    provenance: z.enum([
      'framework-hec',
      'framework-best-practice',
      'framework-unspecified',
      'legacy-supplied-source',
      'administrator',
      'ai-suggested',
    ]),
  })
  .strict()
  .superRefine((s, ctx) => {
    if (s.page === null && !['administrator', 'ai-suggested'].includes(s.provenance))
      ctx.addIssue({
        code: 'custom',
        message: 'A transcribed source requires its page reference.',
      });
  });
const topicSchema = z
  .object({
    id: curriculumIdSchema,
    name: z.string().min(1).max(3000),
    sourceRequired: z.boolean(),
    source: sourceSchema,
    prerequisiteTopicIds: z.array(curriculumIdSchema).max(100),
    difficulty: z.enum(['unspecified', 'introductory', 'intermediate', 'advanced']),
    estimatedMinutes: z.number().int().min(5).max(1440),
    estimateOrigin: z.enum(['application-default', 'administrator', 'ai-suggested']),
    subtopics: z.array(z.string().min(1).max(500)).max(40),
  })
  .strict();
export const curriculumCourseSchema = z
  .object({
    id: curriculumIdSchema,
    name: text,
    section: z.enum(['core', 'domain', 'custom']),
    programme: programmeSchema.nullable(),
    weight: z
      .object({
        numerator: z.number().int().min(0).max(100000000),
        denominator: z.number().int().min(1).max(1000000),
      })
      .strict()
      .refine((w) => w.numerator / w.denominator <= 100, 'Course percentage cannot exceed 100.'),
    source: sourceSchema,
    creditHoursText: text,
    prerequisiteText: z.string().max(1000),
    prerequisiteCourseIds: z.array(curriculumIdSchema).max(40),
    externalPrerequisites: z.array(text).max(20),
    learningOutcomes: z
      .array(
        z
          .object({
            id: text,
            text: z.string().min(1).max(2000),
            taxonomy: z.string().max(100).nullable(),
          })
          .strict(),
      )
      .min(0)
      .max(40),
    outline: z.string().min(1).max(16000),
    topics: z.array(topicSchema).min(1).max(150),
  })
  .strict();
export const curriculumSchema = z
  .object({
    id: curriculumIdSchema,
    version: curriculumIdSchema,
    title: text,
    status: z.literal('published'),
    sourceAuthenticityVerified: z.boolean(),
    sourceSha256: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .nullable(),
    estimateNotice: z.string().min(1).max(1000),
    courses: z.array(curriculumCourseSchema).min(1).max(100),
  })
  .strict()
  .superRefine((c, ctx) => {
    if (
      c.sourceSha256 === null &&
      c.courses.some((s) => !['administrator', 'ai-suggested'].includes(s.source.provenance))
    )
      ctx.addIssue({ code: 'custom', message: 'A transcribed source requires its fingerprint.' });
    const ids = c.courses.map((s) => s.id);
    const topics = c.courses.flatMap((s) => s.topics);
    if (new Set(ids).size !== ids.length || new Set(topics.map((t) => t.id)).size !== topics.length)
      ctx.addIssue({ code: 'custom', message: 'Course and topic IDs must be unique.' });
    const graph = new Map(c.courses.map((s) => [s.id, s.prerequisiteCourseIds]));
    const topicGraph = new Map(topics.map((s) => [s.id, s.prerequisiteTopicIds]));
    for (const g of [graph, topicGraph]) {
      const done = new Set<string>(),
        visiting = new Set<string>();
      function visit(id: string): boolean {
        if (visiting.has(id) || !g.has(id)) return false;
        if (done.has(id)) return true;
        visiting.add(id);
        if (!g.get(id)!.every(visit)) return false;
        visiting.delete(id);
        done.add(id);
        return true;
      }
      if (![...g.keys()].every(visit))
        ctx.addIssue({
          code: 'custom',
          message: 'Prerequisites must exist and form an acyclic graph.',
        });
    }
  });
export type Curriculum = z.infer<typeof curriculumSchema>;
export type CurriculumCourse = z.infer<typeof curriculumCourseSchema>;
