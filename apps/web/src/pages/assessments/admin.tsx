import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { api } from '../../lib/api';
const actions = [
  ['question-versions', 'Review and publish a question'],
  ['rubric-versions', 'Approve a practical rubric'],
  ['bank-versions', 'Publish a bank manifest'],
  ['checkpoint-versions', 'Approve a topic checkpoint'],
  ['prompt-tasks', 'Publish a reviewed prompt task'],
  ['question-drafts', 'Generate unreviewed question proposals'],
  ['human-checkpoint', 'Submit human practical review'],
  ['human-prompt', 'Moderate a prompt evaluation'],
] as const;
export function AssessmentAdminPage() {
  const [action, setAction] = useState<string>('question-versions'),
    [body, setBody] = useState(''),
    [id, setId] = useState(''),
    [ownerUid, setOwnerUid] = useState(''),
    [busy, setBusy] = useState(false),
    [output, setOutput] = useState(''),
    [error, setError] = useState(''),
    [request, setRequest] = useState(() => crypto.randomUUID());
  async function send() {
    setBusy(true);
    setError('');
    try {
      const path =
        action === 'prompt-tasks'
          ? '/admin/prompt-tasks'
          : action === 'human-checkpoint'
            ? `/admin/checkpoint-sessions/${id}/review`
            : action === 'human-prompt'
              ? `/admin/prompt-attempts/${id}/moderation`
              : `/admin/assessment/${action}`;
      const value = await api(path, {
        method: 'POST',
        headers: { 'Idempotency-Key': request },
        body: JSON.stringify(JSON.parse(body)),
      });
      setOutput(JSON.stringify(value, null, 2));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The publication could not be completed.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Link to="/assessments">All assessments</Link>
      <h1>Assessment publishing and review</h1>
      <p className="page-intro">
        Publish reviewed versions and adjudicate submitted work. These operations require verified
        publisher, curriculum or assessor permissions. Human assessors cannot grade their own work.
      </p>
      <section className="card">
        <h2>Versioned content</h2>
        <p>
          Questions and rubrics must belong to the exact curriculum, course and topic. Publish
          rubric and question versions before referencing them in a bank; approve checkpoints
          against that bank. Draft generation creates unreviewed proposals and never publishes them.
          Review and edit every proposal before publishing it.
        </p>
        <p>
          Prompt tasks require a reviewed descriptor for each C1–C5 indicator. Keep
          scenario-specific wording accurate. Label authored and AI-assisted practice; do not
          describe practice questions as official papers.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <label>
            Publishing or review action
            <select
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setRequest(crypto.randomUUID());
                setOutput('');
              }}
            >
              {actions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {action.startsWith('human-') && (
            <label>
              Submitted attempt ID
              <input value={id} onChange={(e) => setId(e.target.value)} required />
            </label>
          )}
          {action.startsWith('human-') && (
            <>
              <label>
                Owner UID for assigned review
                <input value={ownerUid} onChange={(e) => setOwnerUid(e.target.value)} />
              </label>
              <Button
                type="button"
                variant="outline"
                disabled={!id || !ownerUid || busy}
                onClick={() => {
                  setBusy(true);
                  setError('');
                  void api(
                    `/admin/${action === 'human-checkpoint' ? 'checkpoint-sessions' : 'prompt-attempts'}/${id}/review-material?ownerUid=${encodeURIComponent(ownerUid)}`,
                  )
                    .then((v) => setOutput(JSON.stringify(v, null, 2)))
                    .catch((e) =>
                      setError(
                        e instanceof Error ? e.message : 'Assigned work could not be loaded.',
                      ),
                    )
                    .finally(() => setBusy(false));
                }}
              >
                Load submitted work for human review
              </Button>
            </>
          )}
          <label>
            Reviewed publication or evaluation JSON
            <textarea
              rows={18}
              required
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                setRequest(crypto.randomUUID());
              }}
              spellCheck={false}
            />
          </label>
          <p>
            Set reviewed to true only after content review. Human review includes the owner UID,
            exact question/rubric versions and response digests. Objective scores and memory mastery
            cannot be set here. The API validates these records and computes grades.
          </p>
          <Button disabled={busy}>{busy ? 'Submitting…' : 'Submit selected action'}</Button>
        </form>
        {error && <p role="alert">{error}</p>}
        {output && (
          <>
            <h3>Saved result or unreviewed proposals</h3>
            <pre className="assessment-json" tabIndex={0}>
              {output}
            </pre>
          </>
        )}
      </section>
      <ModerationQueue />
      <ReportQueue />
    </>
  );
}
type Report = {
  id: string;
  status: string;
  revision: number;
  input: { questionId: string; description: string; category: string };
};
function ReportQueue() {
  const [reports, setReports] = useState<Report[]>([]),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function load() {
    setBusy(true);
    try {
      setReports(await api<Report[]>('/admin/assessment/reports'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Reports could not be loaded.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card">
      <h2>Question reports</h2>
      <Button disabled={busy} onClick={() => void load()}>
        Load publisher review queue
      </Button>
      {error && <p role="alert">{error}</p>}
      {reports.map((r) => (
        <form
          className="card"
          key={`${r.id}:${r.revision}`}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setBusy(true);
            void api(`/admin/assessment/reports/${r.id}`, {
              method: 'PUT',
              body: JSON.stringify({
                expectedRevision: r.revision,
                status: f.get('status'),
                note: f.get('note'),
              }),
            })
              .then(load)
              .catch((e) => setError(e instanceof Error ? e.message : 'Report review failed.'))
              .finally(() => setBusy(false));
          }}
        >
          <h3>
            {r.input.questionId} · {r.status}
          </h3>
          <p>
            {r.input.category}: {r.input.description}
          </p>
          <label>
            Disposition
            <select name="status">
              <option value="reviewed">Reviewed</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </label>
          <label>
            Resolution note
            <textarea name="note" minLength={10} maxLength={2000} required />
          </label>
          <p>
            Review never rewrites an issued paper or its grade. Publish a corrected question version
            for future attempts.
          </p>
          <Button disabled={busy}>Save report review</Button>
        </form>
      ))}
    </section>
  );
}

function ModerationQueue() {
  const [queue, setQueue] = useState<
      { id: string; ownerUid: string; attemptId: string; flags?: string[] }[]
    >([]),
    [error, setError] = useState('');
  return (
    <section className="card">
      <h2>Required prompt moderation</h2>
      <p>
        Flagged, borderline and sampled writing remains pending until a separate authorized assessor
        records a human decision. Load its submitted work above before adjudication.
      </p>
      <Button
        onClick={() => {
          void api<typeof queue>('/admin/prompt-moderation-queue')
            .then(setQueue)
            .catch((e) =>
              setError(e instanceof Error ? e.message : 'Moderation queue could not be loaded.'),
            );
        }}
      >
        Load required human moderation
      </Button>
      {error && <p role="alert">{error}</p>}
      <ul>
        {queue.map((q) => (
          <li key={q.id}>
            Attempt {q.attemptId} · owner {q.ownerUid} · {q.flags?.join(', ')}
          </li>
        ))}
      </ul>
    </section>
  );
}
