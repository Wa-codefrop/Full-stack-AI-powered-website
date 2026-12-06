import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  learningPreferencesSchema,
  preferencesStateSchema,
  type PreferencesState,
} from '@competencyprep/contracts';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { Button } from '../components/ui/button';

export const weekdays = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
export function usePreferences() {
  const { user } = useSession();
  return useQuery({
    queryKey: ['learning-preferences', user?.uid],
    // Editing must retain the loaded revision until explicit save/reload; a background
    // tab-focus refresh must not remount the form and discard unsaved answers.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async () =>
      preferencesStateSchema.parse(await api<PreferencesState>('/me/preferences')),
    enabled: !!user,
  });
}
const fields = [
  ['educationalLevel', 'Educational level', 'text'],
  ['degree', 'Degree or academic programme', 'text'],
  ['semester', 'Current semester', 'number'],
  ['institution', 'University or institution', 'text'],
  ['examination', 'Selected examination', 'text'],
  ['targetDate', 'Target examination date', 'date'],
  ['language', 'Learning language', 'text'],
  ['targetScorePercent', 'Personal target score (%)', 'number'],
  ['programmingLanguage', 'Preferred programming language', 'text'],
  ['targetJobRole', 'Target job role', 'text'],
] as const;
const programmes = {
  CS: 'Computer Science',
  SE: 'Software Engineering',
  AI: 'Artificial Intelligence',
  DS: 'Data Science',
  CY: 'Cyber Security',
  BI: 'Bioinformatics',
  ISY: 'Information Systems',
  MG: 'Multimedia & Gaming',
  IT: 'Information Technology',
  CE: 'Computer Engineering',
};
function PreferencesForm({ state, onSaved }: { state: PreferencesState; onSaved: () => void }) {
  const { user } = useSession();
  const cache = useQueryClient();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const p = state.preferences;
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values: Record<string, unknown> = {};
    for (const [name, value] of form.entries()) {
      if (typeof value !== 'string' || !value.trim() || name.endsWith('Days')) continue;
      values[name] = ['semester', 'targetScorePercent', 'dailyMinutes'].includes(name)
        ? Number(value)
        : value.trim();
    }
    for (const name of ['studyDays', 'restDays']) values[name] = form.getAll(name).map(Number);
    for (const name of ['strongSubjects', 'weakSubjects']) {
      const raw = form.get(name);
      values[name] =
        typeof raw === 'string'
          ? raw
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [];
    }
    const parsed = learningPreferencesSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check your answers.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const saved = preferencesStateSchema.parse(
        await api<PreferencesState>('/me/preferences', {
          method: 'PUT',
          body: JSON.stringify({ expectedRevision: state.revision, preferences: parsed.data }),
        }),
      );
      cache.setQueryData(['learning-preferences', user?.uid], saved);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your preferences could not be saved.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={(e) => {
        void save(e);
      }}
      className="card preferences-form"
    >
      <h2>Your goals and availability</h2>
      {state.diagnostic && (
        <section>
          <h3>Latest objective diagnostic</h3>
          <p>{state.diagnostic.notice}</p>
          <ul>
            {state.diagnostic.byCourse.map((c) => (
              <li key={c.id}>
                {c.id}: {c.percentage ?? 'Pending'}%
              </li>
            ))}
          </ul>
          <Link to={`/assessments/practice/${state.diagnostic.attemptId}`}>
            Review diagnostic paper
          </Link>
        </section>
      )}
      <p>
        Every answer is optional. Leave a field blank to remove its saved answer.{' '}
        <Link to="/account">Edit your name in Account & security.</Link>
      </p>
      <div className="preferences-grid">
        {fields.map(([name, label, type]) => (
          <label key={name}>
            {label}
            <input
              name={name}
              type={type}
              defaultValue={p[name] ?? ''}
              maxLength={160}
              min={type === 'number' ? (name === 'semester' ? 1 : 0) : undefined}
              max={type === 'number' ? (name === 'semester' ? 24 : 100) : undefined}
              step={name === 'targetScorePercent' ? 'any' : undefined}
            />
          </label>
        ))}
        <label>
          NSCT programme
          <select name="programme" defaultValue={p.programme ?? ''}>
            <option value="">Not selected</option>
            {Object.entries(programmes).map(([code, label]) => (
              <option key={code} value={code}>
                {label} ({code})
              </option>
            ))}
          </select>
        </label>
        <label>
          Available study minutes per day
          <input
            name="dailyMinutes"
            type="number"
            min="0"
            max="720"
            step="1"
            defaultValue={p.dailyMinutes ?? ''}
          />
          <span className="field-hint">
            For example, 90 minutes = 1½ hours. You can change this later.
          </span>
        </label>
        <label>
          Current knowledge level
          <select name="knowledgeLevel" defaultValue={p.knowledgeLevel ?? ''}>
            <option value="">Not answered</option>
            {['beginner', 'intermediate', 'advanced'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Preferred pace
          <select name="pace" defaultValue={p.pace ?? ''}>
            <option value="">Not answered</option>
            {['gentle', 'balanced', 'intensive'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Time zone
          <input
            name="timeZone"
            defaultValue={p.timeZone ?? ''}
            maxLength={80}
            placeholder="Asia/Karachi"
          />
          <span className="field-hint">Use an IANA time zone, such as Asia/Karachi.</span>
        </label>
        <label>
          Strong subjects
          <input
            name="strongSubjects"
            defaultValue={p.strongSubjects?.join(', ') ?? ''}
            maxLength={2000}
          />
          <span className="field-hint">Separate subject names with commas.</span>
        </label>
        <label>
          Weak subjects
          <input
            name="weakSubjects"
            defaultValue={p.weakSubjects?.join(', ') ?? ''}
            maxLength={2000}
          />
          <span className="field-hint">Use different subjects from your strengths.</span>
        </label>
      </div>
      <label>
        Learning objectives
        <textarea name="objectives" maxLength={1000} rows={3} defaultValue={p.objectives ?? ''} />
      </label>
      <label>
        Placement preparation requirements
        <textarea
          name="placementNeeds"
          maxLength={1000}
          rows={3}
          defaultValue={p.placementNeeds ?? ''}
        />
      </label>
      {(['studyDays', 'restDays'] as const).map((name) => (
        <fieldset key={name}>
          <legend>{name === 'studyDays' ? 'Preferred study days' : 'Preferred rest days'}</legend>
          <div className="weekday-options">
            {weekdays.map((day, i) => (
              <label key={day}>
                <input
                  name={name}
                  type="checkbox"
                  value={i}
                  defaultChecked={p[name]?.includes(i) ?? false}
                />
                {day}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <p className="field-hint">
        Your target score is a personal goal. The supplied framework does not define an overall NSCT
        pass score.
      </p>
      {error && (
        <p role="alert" className="notice">
          {error}{' '}
          <Button
            variant="ghost"
            type="button"
            onClick={() => {
              void cache.invalidateQueries({ queryKey: ['learning-preferences', user?.uid] });
            }}
          >
            Reload saved preferences
          </Button>
        </p>
      )}
      <div className="form-actions">
        <Button disabled={busy}>{busy ? 'Saving…' : 'Save preferences'}</Button>
        <Button asChild variant="ghost">
          <Link to="/">Skip for now</Link>
        </Button>
      </div>
    </form>
  );
}
export function LearningPreferencesPage() {
  const query = usePreferences();
  const [saved, setSaved] = useState(false);
  return (
    <>
      <p className="eyebrow">MAKE ROOM FOR LEARNING</p>
      <h1>Learning preferences</h1>
      <p className="page-intro">
        Tell us what you want to achieve, at your own pace. Update these answers whenever life
        changes.
      </p>
      {saved && <p role="status">Your learning preferences have been saved.</p>}
      {query.isPending ? (
        <p role="status">Loading your preferences…</p>
      ) : query.isError ? (
        <p role="alert">
          Could not load your preferences.{' '}
          <Button
            onClick={() => {
              void query.refetch();
            }}
          >
            Try again
          </Button>
        </p>
      ) : (
        <PreferencesForm
          key={query.data.revision}
          state={query.data}
          onSaved={() => setSaved(true)}
        />
      )}
      <section className="card pattern-section">
        <h2>Optional knowledge diagnostic</h2>
        <p>
          Diagnostics will be available with the assessment module. For now, you can describe your
          knowledge level and subjects above.
        </p>
      </section>
    </>
  );
}
