import { AvailabilityFields } from './availability-fields';
import { SourceFields } from './source-fields';
import { ManualFields } from './manual-fields';
import { useRef, useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  roadmapCreateSchema,
  roadmapProposalSchema,
  roadmapSchema,
  type LearningPreferences,
  type RoadmapCreate,
  type Roadmap,
  type RoadmapProposal,
  type RoadmapSettings,
  type ScheduleResult,
  type RoadmapTask,
  type Curriculum,
} from '@competencyprep/contracts';
import { useSession } from '../../lib/session';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import { usePreferences } from '../learning-preferences';
import { useCatalogue, usePlannerCurriculum, useRoadmap, localDate, shiftDate } from './hooks';

export function newPlan(p: LearningPreferences, curriculum?: Curriculum): RoadmapCreate {
  const zone = p.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const start = localDate(zone);
  const relevant =
    curriculum?.courses.filter((c) => !c.programme || c.programme === (p.programme ?? 'CS')) ?? [];
  const subjectMatches = (name: 'weakSubjects' | 'strongSubjects') =>
    relevant
      .filter((c) => p[name]?.some((v) => [c.name.toLowerCase(), c.id].includes(v.toLowerCase())))
      .map((c) => c.id);
  return {
    title: 'My study roadmap',
    objective:
      p.objectives ??
      (p.examination ? `Prepare for ${p.examination}` : 'Prepare for my computing examination'),
    mode: 'deterministic',
    curriculum: { id: 'nsct-2027', version: 'curriculum-v1' },
    programme: p.programme ?? 'CS',
    settings: {
      startDate: start,
      targetDate: p.targetDate && p.targetDate >= start ? p.targetDate : shiftDate(start, 52),
      timeZone: zone,
      dailyMinutes:
        p.dailyMinutes ?? (p.pace === 'gentle' ? 45 : p.pace === 'intensive' ? 120 : 90),
      studyDays: (p.studyDays ?? [1, 2, 3, 4, 5, 6]).filter((d) => !p.restDays?.includes(d)),
      restDays: p.restDays ?? [],
      restDates: [],
      dayBudgets: [],
      commitments: [],
    },
    customTasks:
      p.placementNeeds || p.targetJobRole
        ? [
            {
              id: crypto.randomUUID(),
              title: 'Placement preparation',
              subject: p.targetJobRole ?? 'Placement',
              minutes: 30,
              kind: 'placement',
              prerequisiteIds: [],
              subtopics: p.placementNeeds?.match(/[\s\S]{1,160}/g) ?? [],
            },
          ]
        : [],
    excludedTopicIds: [],
    acknowledgeSourceExclusions: false,
    priorityCourseIds: [],
    weakCourseIds: subjectMatches('weakSubjects'),
    strongCourseIds: subjectMatches('strongSubjects'),
    knownPrerequisiteCourseIds: [],
    reviewedExternalPrerequisites: [],
    topicMinutes:
      p.knowledgeLevel && p.knowledgeLevel !== 'intermediate'
        ? relevant.flatMap((c) =>
            c.topics.map((t) => ({
              topicId: t.id,
              minutes: Math.ceil(
                t.estimatedMinutes * (p.knowledgeLevel === 'beginner' ? 1.25 : 0.8),
              ),
            })),
          )
        : [],
    revisionMinutes: 120,
    mockMinutes: 150,
    includePromptPractice: true,
    aiConsent: false,
  };
}
export function FitReport({ result }: { result: ScheduleResult }) {
  return (
    <section
      className={`card fit-report ${result.feasible ? '' : 'notice'}`}
      aria-label="Schedule feasibility"
    >
      <h2>
        {result.feasible ? 'Included work fits your availability' : 'Some work could not fit'}
      </h2>
      <p>
        {result.requiredMinutes} estimated minutes of remaining work · {result.availableMinutes}{' '}
        minutes available · {result.scheduledMinutes} scheduled ·{' '}
        <strong>{result.remainingMinutes} unscheduled</strong>.
      </p>
      {result.warnings.map((w) => (
        <p key={w}>{w}</p>
      ))}
      {result.alternatives.length > 0 && (
        <ul>
          {result.alternatives.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
      <p className="field-hint">
        A fitted schedule is a study plan, not a prediction of mastery or an official pass result.
        Estimates can be adjusted after review.
      </p>
    </section>
  );
}
type Props = { initial: RoadmapCreate; existing?: Roadmap };
export function RoadmapEditor({ initial, existing }: Props) {
  const [input, setInput] = useState(() => structuredClone(initial));
  const [fromDate, setFromDate] = useState(() =>
    existing
      ? [existing.input.settings.startDate, localDate(existing.input.settings.timeZone)]
          .sort()
          .at(-1)!
      : initial.settings.startDate,
  );
  const [reason, setReason] = useState<'availability' | 'missed' | 'assessment' | 'customization'>(
    'availability',
  );
  const [preferredOrder, setPreferredOrder] = useState<string[]>([]);
  const [preview, setPreview] = useState<{ tasks: RoadmapTask[]; result: ScheduleResult } | null>(
    null,
  );
  const [proposal, setProposal] = useState<RoadmapProposal | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const key = useRef({ body: '', id: '' }),
    form = useRef<HTMLFormElement>(null);
  const catalogue = useCatalogue(),
    source = usePlannerCurriculum(input.curriculum);
  const navigate = useNavigate(),
    cache = useQueryClient(),
    { user } = useSession();
  const courses =
    source.data?.courses.filter((c) => !c.programme || c.programme === input.programme) ?? [];
  const external = [...new Set(courses.flatMap((c) => c.externalPrerequisites))];
  function field<K extends keyof RoadmapCreate>(name: K, value: RoadmapCreate[K]) {
    setProposal(null);
    setPreview(null);
    setInput((p) => ({ ...p, [name]: value }));
  }
  function setting<K extends keyof RoadmapSettings>(name: K, value: RoadmapSettings[K]) {
    field('settings', { ...input.settings, [name]: value });
  }
  function toggle(
    name:
      | 'priorityCourseIds'
      | 'weakCourseIds'
      | 'strongCourseIds'
      | 'knownPrerequisiteCourseIds'
      | 'excludedTopicIds'
      | 'reviewedExternalPrerequisites',
    id: string,
    checked: boolean,
  ) {
    field(name, checked ? [...input[name], id] : input[name].filter((v) => v !== id));
  }
  function selectSource(value: string) {
    const selected = value ? (JSON.parse(value) as { id: string; version: string }) : undefined;
    setInput((p) => ({
      ...p,
      curriculum: selected,
      mode: selected ? (p.mode === 'manual' ? 'deterministic' : p.mode) : 'manual',
      excludedTopicIds: [],
      acknowledgeSourceExclusions: false,
      priorityCourseIds: [],
      weakCourseIds: [],
      strongCourseIds: [],
      knownPrerequisiteCourseIds: [],
      reviewedExternalPrerequisites: [],
      topicMinutes: [],
    }));
    setPreview(null);
    setProposal(null);
  }
  async function submit(save: boolean) {
    if (!form.current?.reportValidity()) return;
    const normalized = {
      ...input,
      settings: {
        ...input.settings,
        restDates: input.settings.restDates.map((s) => s.trim()).filter(Boolean),
      },
      customTasks: input.customTasks.map((t) => ({
        ...t,
        subtopics: t.subtopics.map((s) => s.trim()).filter(Boolean),
      })),
    };
    const parsed = roadmapCreateSchema.safeParse(normalized);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Review the plan fields.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const body = JSON.stringify(
        existing
          ? {
              expectedRevision: existing.revision,
              input: parsed.data,
              fromDate,
              preferredTaskOrder: preferredOrder,
              reason,
            }
          : parsed.data,
      );
      if (key.current.body !== body) key.current = { body, id: crypto.randomUUID() };
      if (existing) {
        const candidate = roadmapProposalSchema.parse(
          await api<RoadmapProposal>(`/roadmaps/${existing.id}/proposals`, {
            method: 'POST',
            headers: { 'Idempotency-Key': key.current.id },
            body,
          }),
        );
        await cache.invalidateQueries({ queryKey: ['roadmap-proposals', user?.uid, existing.id] });
        if (!mounted.current) return;
        setProposal(candidate);
        setPreview({ tasks: candidate.candidate.tasks, result: candidate.candidate.result });
      } else if (save) {
        const saved = roadmapSchema.parse(
          await api<Roadmap>('/roadmaps', {
            method: 'POST',
            headers: { 'Idempotency-Key': key.current.id },
            body,
          }),
        );
        if (!mounted.current) return;
        await cache.invalidateQueries({ queryKey: ['roadmaps', user?.uid] });
        if (!mounted.current) return;
        cache.setQueryData(['roadmap', user?.uid, saved.id], saved);
        void navigate(`/roadmaps/${saved.id}`);
      } else
        setPreview(
          await api<{ tasks: RoadmapTask[]; result: ScheduleResult }>('/roadmaps/preview', {
            method: 'POST',
            body,
          }),
        );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The plan could not be processed.');
    } finally {
      setBusy(false);
    }
  }
  async function approve() {
    if (!proposal || !existing) return;
    setBusy(true);
    setError('');
    try {
      const saved = roadmapSchema.parse(
        await api<Roadmap>(`/roadmaps/${existing.id}/proposals/${proposal.id}/approve`, {
          method: 'POST',
          body: JSON.stringify({ expectedRevision: proposal.baseRevision }),
        }),
      );
      if (!mounted.current) return;
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['roadmaps', user?.uid] }),
        cache.invalidateQueries({ queryKey: ['roadmap-proposals', user?.uid, saved.id] }),
        cache.invalidateQueries({ queryKey: ['roadmap-history', user?.uid, saved.id] }),
      ]);
      if (!mounted.current) return;
      cache.setQueryData(['roadmap', user?.uid, saved.id], saved);
      void navigate(`/roadmaps/${saved.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The proposal could not be approved.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <form
        ref={form}
        className="planner-form"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(true);
        }}
      >
        <fieldset disabled={busy} className="planner-controls" aria-label="Roadmap details">
          <section className="card preferences-grid">
            <label>
              Roadmap title
              <input
                value={input.title}
                onChange={(e) => field('title', e.target.value)}
                required
                maxLength={160}
              />
            </label>
            <label>
              Creation mode
              <select
                value={input.mode}
                disabled={!!existing}
                onChange={(e) => {
                  const mode = e.target.value as RoadmapCreate['mode'];
                  field('mode', mode);
                  if (mode === 'template')
                    selectSource(
                      JSON.stringify({
                        id: 'hec-nsct-legacy',
                        version: 'annex-a-source-review-v1',
                      }),
                    );
                }}
              >
                <option value="deterministic">Personalized deterministic plan</option>
                <option value="manual">Manual plan</option>
                <option value="ai">AI-assisted course priorities</option>
                <option value="hybrid">Hybrid: AI priorities and manual customization</option>
                <option value="template">Historical 53-day template</option>
              </select>
            </label>
            <label className="wide-field">
              Learning objective
              <textarea
                required
                maxLength={1000}
                rows={2}
                value={input.objective}
                onChange={(e) => field('objective', e.target.value)}
              />
            </label>
            <label>
              Curriculum
              <select
                disabled={!!existing || input.mode === 'template'}
                value={input.curriculum ? JSON.stringify(input.curriculum) : ''}
                onChange={(e) => selectSource(e.target.value)}
              >
                <option value="">My own subjects and tasks</option>
                {catalogue.data?.map((c) => (
                  <option
                    key={`${c.id}/${c.version}`}
                    value={JSON.stringify({ id: c.id, version: c.version })}
                  >
                    {c.title} · {c.version}
                  </option>
                ))}
              </select>
            </label>
            {source.data?.courses.some((c) => c.programme) && (
              <label>
                Planning programme
                <select
                  disabled={!!existing}
                  value={input.programme ?? ''}
                  onChange={(e) => {
                    field('programme', e.target.value as RoadmapCreate['programme']);
                    field('excludedTopicIds', []);
                    field('priorityCourseIds', []);
                    field('weakCourseIds', []);
                    field('strongCourseIds', []);
                    field('knownPrerequisiteCourseIds', []);
                    field('topicMinutes', []);
                    field('reviewedExternalPrerequisites', []);
                  }}
                >
                  {['CS', 'SE', 'AI', 'DS', 'CY', 'BI', 'ISY', 'MG', 'IT', 'CE'].map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
                <span className="field-hint">
                  For study planning; this does not register or verify your programme with the
                  examination authority.
                </span>
              </label>
            )}
            {source.data && <p className="field-hint wide-field">{source.data.estimateNotice}</p>}
            {input.mode === 'template' && (
              <p className="notice wide-field">
                Historical allocation: 9/5/5/5/5/5/5/5/3/3 subject days plus three days for
                revision, mocks and placement. Other date ranges scale these windows. This is not
                the current NSCT 2027 pattern.
              </p>
            )}
          </section>
          {['ai', 'hybrid'].includes(input.mode) && (
            <section className="card">
              <h2>AI priority advice</h2>
              <p>
                A saved model connection and verified email are required. The model suggests course
                order; the calendar engine checks every source topic, prerequisite, date and budget.
              </p>
              {existing ? (
                <p>
                  Rescheduling reuses the saved AI priorities and makes no new provider request.
                  Create a new roadmap for fresh model advice.
                </p>
              ) : (
                <>
                  <label className="check-option">
                    <input
                      type="checkbox"
                      checked={input.aiConsent}
                      onChange={(e) => field('aiConsent', e.target.checked)}
                    />
                    I allow my selected AI provider to process the first 500 characters of my
                    objective, programme, course names and strength/priority choices for this
                    roadmap.
                  </label>
                  <p className="field-hint">
                    No account name, email, institution, files or conversations are sent. Preview is
                    deterministic and makes no model request. Saving requests advice: at most five
                    requests per UTC day, 30 seconds apart. Provider charges may apply.
                  </p>
                  {!user?.emailVerified && (
                    <p className="notice">
                      Verify your email in Account & security before saving an AI-assisted roadmap.
                    </p>
                  )}
                </>
              )}
            </section>
          )}
          <AvailabilityFields input={input} field={field} setting={setting} />
          <section className="card">
            <h2>Revision and practice reservations</h2>
            <div className="preferences-grid">
              <label>
                Revision minutes
                <input
                  type="number"
                  min={0}
                  max={1440}
                  value={input.revisionMinutes}
                  onChange={(e) => field('revisionMinutes', Number(e.target.value))}
                />
              </label>
              <label>
                Mock practice minutes
                <input
                  type="number"
                  min={0}
                  max={1440}
                  value={input.mockMinutes}
                  onChange={(e) => field('mockMinutes', Number(e.target.value))}
                />
              </label>
            </div>
            <label className="check-option">
              <input
                type="checkbox"
                checked={input.includePromptPractice}
                onChange={(e) => field('includePromptPractice', e.target.checked)}
              />
              Include a 30-minute Part B prompt-writing practice session for the current NSCT
              curriculum
            </label>
            <p className="field-hint">
              These reserve study time. A mock task here does not create an exam attempt or award a
              score.
            </p>
          </section>
          <SourceFields
            input={input}
            field={field}
            courses={courses}
            external={external}
            toggle={toggle}
          />
          <ManualFields input={input} field={field} />
          {existing && (
            <section className="card">
              <h2>Rescheduling proposal</h2>
              <p>
                Completed work and prior history are preserved. Changes are applied only when you
                approve a proposal.
              </p>
              <div className="preferences-grid">
                <label>
                  Schedule remaining work from
                  <input
                    type="date"
                    required
                    value={fromDate}
                    onChange={(e) => {
                      setFromDate(e.target.value);
                      setProposal(null);
                      setPreview(null);
                    }}
                  />
                </label>
                <label>
                  Reason
                  <select
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value as typeof reason);
                      setProposal(null);
                      setPreview(null);
                    }}
                  >
                    {['availability', 'missed', 'assessment', 'customization'].map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Preferred task order
                <select
                  multiple
                  value={preferredOrder}
                  onChange={(e) => {
                    setPreferredOrder([...e.target.selectedOptions].map((o) => o.value));
                    setProposal(null);
                    setPreview(null);
                  }}
                >
                  {existing.tasks
                    .filter((t) => t.status !== 'completed')
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                </select>
              </label>
              <p className="field-hint">
                Prerequisites and deadlines still apply. Drag-and-drop and keyboard reordering are
                available on the roadmap's task view.
              </p>
            </section>
          )}
          {error && (
            <p role="alert" className="notice">
              {error}
            </p>
          )}
          {error && !existing && ['ai', 'hybrid'].includes(input.mode) && (
            <Button
              type="button"
              variant="outline"
              disabled={busy || !user?.emailVerified}
              onClick={() => {
                key.current = { body: '', id: '' };
                void submit(true);
              }}
            >
              Retry as a new AI request
            </Button>
          )}
          {source.isError && (
            <p role="alert">
              Could not load the selected curriculum. Choose another or try again later.
            </p>
          )}
          <div className="form-actions">
            <Button
              type="button"
              variant="outline"
              disabled={busy || (!!input.curriculum && !source.data)}
              onClick={() => {
                void submit(false);
              }}
            >
              {busy ? 'Working…' : existing ? 'Generate proposal' : 'Preview schedule'}
            </Button>
            {!existing && (
              <Button
                disabled={
                  busy ||
                  (!!input.curriculum && !source.data) ||
                  (['ai', 'hybrid'].includes(input.mode) && !user?.emailVerified)
                }
              >
                Save roadmap
              </Button>
            )}
            <Button variant="ghost" asChild>
              <Link to={existing ? `/roadmaps/${existing.id}` : '/roadmaps'}>Cancel</Link>
            </Button>
          </div>
        </fieldset>
      </form>
      {preview && (
        <>
          <FitReport result={preview.result} />
          <section className="card">
            <h2>{proposal ? 'Proposed task dates' : 'Schedule preview'}</h2>
            {proposal && <p>{proposal.explanation}</p>}
            <ol className="preview-tasks">
              {preview.tasks.map((t) => (
                <li key={t.id}>
                  <strong>{t.title}</strong> ·{' '}
                  {t.status === 'excluded'
                    ? 'Excluded'
                    : t.allocations.length
                      ? t.allocations.map((a) => `${a.date}: ${a.minutes} min`).join(' · ')
                      : t.status === 'completed'
                        ? 'Completed; history preserved'
                        : 'Unscheduled'}
                </li>
              ))}
            </ol>
            {proposal && (
              <Button
                disabled={busy}
                onClick={() => {
                  void approve();
                }}
              >
                Approve and apply proposal
              </Button>
            )}
          </section>
        </>
      )}
    </>
  );
}
export function NewRoadmapPage() {
  const preferences = usePreferences();
  const curriculum = usePlannerCurriculum({ id: 'nsct-2027', version: 'curriculum-v1' });
  return (
    <>
      <p className="eyebrow">A PLAN THAT FITS YOUR LIFE</p>
      <h1>Create a roadmap</h1>
      <p className="page-intro">
        Choose your goals and availability. Review the schedule before saving it.
      </p>
      {preferences.isPending || curriculum.isPending ? (
        <p role="status">Loading your preferences…</p>
      ) : preferences.isError || curriculum.isError ? (
        <p role="alert">Could not load your preferences. Try again from Learning preferences.</p>
      ) : (
        <RoadmapEditor initial={newPlan(preferences.data.preferences, curriculum.data)} />
      )}
    </>
  );
}
export function EditRoadmapPage() {
  const { id = '' } = useParams();
  const query = useRoadmap(id);
  return (
    <>
      <h1>Edit and reschedule</h1>
      {query.isPending || query.isFetching ? (
        <p role="status">Loading your roadmap…</p>
      ) : query.isError ? (
        <p role="alert">Could not load this roadmap.</p>
      ) : (
        <RoadmapEditor key={query.data.revision} initial={query.data.input} existing={query.data} />
      )}
    </>
  );
}
