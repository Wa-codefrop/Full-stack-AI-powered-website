import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { PromptState } from '@competencyprep/contracts';
import { Button } from '../../components/ui/button';
import { useOwned, post, ErrorNotice, ExamTimer, EvaluationPanel } from './shared';
export function PromptPhaseStart({ partA }: { partA: string }) {
  const tasks = useOwned<{ id: string; version: string; title: string }[]>('/prompt-tasks'),
    [error, setError] = useState<unknown>(),
    [busy, setBusy] = useState(false),
    navigate = useNavigate();
  return (
    <section className="card">
      <h2>Continue this mock to Part B</h2>
      <p>
        Part B is scored separately. The full mock ends 150 minutes after Part A began. Starting the
        writing phase blocks AI features until submission or its server deadline.
      </p>
      <ErrorNotice error={error} />
      {tasks.data?.length ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const [id, version] = String(new FormData(e.currentTarget).get('task')).split('/');
            setBusy(true);
            void post<{ id: string }>('/prompt-attempts', {
              task: { id, version },
              partAAttemptId: partA,
            })
              .then((r) => navigate(`/assessments/prompt/${r.id}`))
              .catch(setError)
              .finally(() => setBusy(false));
          }}
        >
          <label>
            Part B task
            <select name="task">
              {tasks.data.map((t) => (
                <option key={`${t.id}/${t.version}`} value={`${t.id}/${t.version}`}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>
          <Button disabled={busy}>Start Part B writing</Button>
        </form>
      ) : (
        <p>An assessment publisher must publish a reviewed prompt task first.</p>
      )}
    </section>
  );
}

export function PromptAttemptPage() {
  const { id = '' } = useParams(),
    query = useOwned<PromptState & { serverTime: string }>(`/prompt-attempts/${id}`);
  if (!query.data)
    return (
      <>
        <h1>Prompt writing</h1>
        <ErrorNotice error={query.error} />
        <p role="status">Loading writing phase…</p>
      </>
    );
  return (
    <>
      <Link to="/assessments">All assessments</Link>
      <h1>{query.data.task.title}</h1>
      <PromptEditor
        key={`${id}:${query.data.revision}`}
        state={query.data}
        refresh={async () => {
          await query.refetch();
        }}
      />
      {query.data.status === 'submitted' && <EvaluationPanel kind="prompt" id={id} />}
    </>
  );
}

function PromptEditor({
  state,
  refresh,
}: {
  state: PromptState & { serverTime: string };
  refresh: () => Promise<void>;
}) {
  const [text, setText] = useState(state.text),
    [dirty, setDirty] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(),
    callback = useRef<((action: 'save' | 'submit') => Promise<void>) | undefined>(undefined),
    autoAttempted = useRef<string | null>(null);
  async function change(action: 'save' | 'submit') {
    setBusy(true);
    try {
      await post(
        `/prompt-attempts/${state.id}/${action === 'save' ? 'responses' : 'submit'}`,
        { expectedRevision: state.revision, text },
        action === 'save' ? 'PUT' : 'POST',
      );
      await refresh();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  callback.current = change;
  useEffect(() => {
    if (!dirty || busy || autoAttempted.current === text) return;
    const timer = setTimeout(() => {
      autoAttempted.current = text;
      void callback.current?.('save');
    }, 1200);
    return () => clearTimeout(timer);
  }, [dirty, text, busy]);
  return (
    <section className="card">
      <ErrorNotice error={error} />
      <h2>Scenario</h2>
      <p className="exam-text">{state.task.scenario}</p>
      <h2>Your task</h2>
      <p className="exam-text">{state.task.instructions}</p>
      <p>
        Rubric: {state.task.rubric.id}/{state.rubricVersion}. Part B is marked separately out of
        100. The expected 300–600 English words are guidance; length earns no marks.
      </p>
      {state.status === 'writing' ? (
        <>
          <ExamTimer deadline={state.deadlineAt} serverTime={state.serverTime} onExpire={refresh} />
          <p>
            Do not use AI or internet assistance while writing. This browser does not certify a
            locked examination environment. Responses autosave after a pause; only server-accepted
            text is included at the deadline.
          </p>
          <label>
            Your prompt
            <textarea
              rows={18}
              maxLength={12000}
              value={text}
              disabled={busy}
              onChange={(e) => {
                setDirty(true);
                setText(e.target.value);
              }}
            />
          </label>
          <p>{text.trim() ? text.trim().split(/\s+/u).length : 0} words</p>
          <p role="status">{busy ? 'Saving…' : dirty ? 'Unsaved changes' : 'Saved on server'}</p>
          <div className="form-actions">
            <Button disabled={busy} onClick={() => void change('save')}>
              Save prompt
            </Button>
            <Button disabled={busy} onClick={() => void change('submit')}>
              Submit prompt
            </Button>
          </div>
        </>
      ) : (
        <>
          <h2>Submitted prompt</h2>
          <p className="exam-text">{state.text || 'Blank response'}</p>
          <p>
            Submitted {state.submittedAt} · {state.submissionReason}
          </p>
        </>
      )}
    </section>
  );
}
