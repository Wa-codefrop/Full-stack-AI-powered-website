import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  MemoryNode,
  MemoryState,
  MemoryTopicDetail,
  MemoryView,
  MemoryEvidence,
  PersonalMemory,
} from '@competencyprep/contracts';
import { api } from '../../lib/api';
import { useSession } from '../../lib/session';
import { Button } from '../../components/ui/button';
import { localDate } from '../roadmaps/hooks';

export function TopicDetails({
  map,
  node,
  onClose,
}: {
  map: MemoryView;
  node: MemoryNode;
  onClose: () => void;
}) {
  const { user } = useSession();
  const [notice, setNotice] = useState('');
  const query = useQuery({
    queryKey: ['memory-detail', user?.uid, map.map.id, node.topicId],
    queryFn: () => api<MemoryTopicDetail>(`/memory-maps/${map.map.id}/topics/${node.topicId}`),
    staleTime: Infinity,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    enabled: !!node.topicId,
  });
  if (!node.topicId)
    return (
      <section className="card memory-details">
        <Button variant="outline" onClick={onClose}>
          Close details
        </Button>
        <h2>{node.name}</h2>
        <Link to="/assessments">Take a reviewed assessment</Link>
        <p>{node.progress.explanation}</p>
        <p>
          {node.progress.studyMinutes} self-reported study minutes · {node.progress.attempts} scored
          attempts
        </p>
        <details>
          <summary>Source subject description</summary>
          <p className="preserve-lines">{node.description}</p>
        </details>
      </section>
    );
  if (query.isPending || query.isFetching) return <p role="status">Loading topic memory…</p>;
  if (query.isError) return <p role="alert">Could not load this topic memory.</p>;
  return (
    <>
      {notice && <p role="status">{notice}</p>}
      <MemoryDetailEditor
        key={`${node.topicId}-${query.data.state.revision}`}
        detail={query.data}
        map={map}
        onClose={onClose}
        onSaved={setNotice}
      />
    </>
  );
}
function MemoryDetailEditor({
  detail,
  map,
  onClose,
  onSaved,
}: {
  onSaved: (message: string) => void;
  detail: MemoryTopicDetail;
  map: MemoryView;
  onClose: () => void;
}) {
  const { user } = useSession(),
    cache = useQueryClient();
  const [personal, setPersonal] = useState<PersonalMemory>(structuredClone(detail.state.personal));
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [sessionMinutes, setSessionMinutes] = useState(30),
    [sessionDate, setSessionDate] = useState(localDate(map.map.timeZone)),
    [sessionKind, setSessionKind] = useState<'study' | 'revision'>('study');
  const [allEvidence, setAllEvidence] = useState<MemoryEvidence[]>([]),
    [evidenceCursor, setEvidenceCursor] = useState<string | null | undefined>(undefined),
    [evidenceError, setEvidenceError] = useState('');
  async function browseEvidence() {
    setEvidenceError('');
    try {
      const page = await api<{ evidence: MemoryEvidence[]; nextCursor: string | null }>(
        `/memory-maps/${map.map.id}/topics/${detail.node.id}/evidence${evidenceCursor ? '?cursor=' + encodeURIComponent(evidenceCursor) : ''}`,
      );
      setAllEvidence((v) => [...v, ...page.evidence]);
      setEvidenceCursor(page.nextCursor);
    } catch {
      setEvidenceError('Could not load assessed evidence.');
    }
  }
  const node = detail.node,
    p = node.progress;
  const change = <K extends keyof PersonalMemory>(key: K, value: PersonalMemory[K]) =>
    setPersonal((s) => ({ ...s, [key]: value }));
  async function save(clear = false) {
    setBusy(true);
    setError('');
    onSaved('');
    try {
      const state = await api<MemoryState>(
        `/memory-maps/${map.map.id}/topics/${node.id}/personal`,
        {
          method: clear ? 'DELETE' : 'PUT',
          body: JSON.stringify(
            clear
              ? { expectedRevision: detail.state.revision }
              : { expectedRevision: detail.state.revision, personal },
          ),
        },
      );
      onSaved(
        clear
          ? 'Optional personal memory deleted; assessed evidence is retained.'
          : 'Your personal memory has been saved.',
      );
      cache.setQueryData(['memory-detail', user?.uid, map.map.id, node.id], { ...detail, state });
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['memory-map', user?.uid, map.map.id] }),
        cache.invalidateQueries({ queryKey: ['memory-detail', user?.uid, map.map.id, node.id] }),
        cache.invalidateQueries({ queryKey: ['memory-history', user?.uid, map.map.id] }),
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save personal memory.');
    } finally {
      setBusy(false);
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    void save();
  }
  return (
    <section className="card memory-details" aria-label="Topic memory details">
      <div className="memory-heading">
        <div>
          <p className="eyebrow">TOPIC MEMORY</p>
          <h2>{node.name}</h2>
        </div>
        <Button variant="outline" onClick={onClose}>
          Close details
        </Button>
      </div>
      <p>{node.description}</p>
      <p>
        <strong>{p.state.replaceAll('-', ' ')}</strong> · Mastery:{' '}
        {p.score === null ? 'Insufficient evidence' : `${p.score}%`}
      </p>
      <p>{p.explanation}</p>
      <dl className="memory-facts">
        <div>
          <dt>Confidence (self-reported)</dt>
          <dd>{p.confidence === null ? 'Not provided' : `${p.confidence}/5`}</dd>
        </div>
        <div>
          <dt>Scored attempts</dt>
          <dd>{p.attempts}</dd>
        </div>
        <div>
          <dt>Study time (self-reported)</dt>
          <dd>{p.studyMinutes} minutes</dd>
        </div>
        <div>
          <dt>Last studied</dt>
          <dd>{p.lastStudiedOn ?? 'No study recorded'}</dd>
        </div>
        <div>
          <dt>Estimated retention</dt>
          <dd>
            {p.retentionEstimate === null
              ? 'Unavailable'
              : `${p.retentionEstimate}% (estimate, not measured knowledge)`}
          </dd>
        </div>
        <div>
          <dt>Next recommended revision</dt>
          <dd>{p.nextRevisionOn ?? 'Awaiting successful assessed evidence'}</dd>
        </div>
        <div>
          <dt>Assessment consistency</dt>
          <dd>
            {p.consistency === null
              ? 'No scored evidence'
              : `${Math.round(p.consistency * 100)}% of recent results meet the component threshold`}
          </dd>
        </div>
      </dl>
      <h3>Recommended next action</h3>
      <p>{p.nextAction}</p>
      <Link to="/assessments">Take a reviewed checkpoint or revision paper</Link>
      <h3>Prerequisites</h3>
      {detail.prerequisites.length ? (
        <ul>
          {detail.prerequisites.map((n) => (
            <li key={n.id}>
              {n.name} · {n.progress.state.replaceAll('-', ' ')}
            </li>
          ))}
        </ul>
      ) : (
        <p>
          No in-map prerequisite recorded. Check the source course description for external
          prerequisites.
        </p>
      )}
      {!p.prerequisitesMet && (
        <p className="memory-warning">
          Prerequisite evidence is incomplete. Flexible study does not mark those prerequisites
          mastered.
        </p>
      )}
      <h3>Related concepts</h3>
      {detail.related.length ? (
        <ul>
          {detail.related.map((n) => (
            <li key={n.id}>{n.name}</li>
          ))}
        </ul>
      ) : (
        <p>No personal related-concept links.</p>
      )}
      <h3>Assessment evidence</h3>
      <p>
        Showing the most recent {map.evidenceWindow} receipts at most; the full immutable history is
        retained. Objective/practical/scored revision results are distinct.
      </p>
      {detail.state.evidence.length ? (
        <ul>
          {detail.state.evidence.map((e) => (
            <li key={e.sourceId}>
              {e.kind}: {e.score}% · {e.recordedAt} · grading policy {e.gradingPolicyVersion}
              {e.mistakes.length > 0 ? ` · Mistakes: ${e.mistakes.join('; ')}` : ''}
            </li>
          ))}
        </ul>
      ) : (
        <p>No quiz, practical or scored revision results yet. Assessments are not available yet.</p>
      )}
      {(evidenceCursor === undefined || evidenceCursor !== null) && (
        <Button
          variant="outline"
          onClick={() => {
            void browseEvidence();
          }}
        >
          {evidenceCursor === undefined
            ? 'Browse all scored evidence'
            : 'Load earlier scored evidence'}
        </Button>
      )}
      {allEvidence.length > 0 && (
        <ul aria-label="Scored evidence archive">
          {allEvidence.map((e) => (
            <li key={e.sourceId}>
              {e.kind}: {e.score}% · {e.recordedAt} · policy {e.gradingPolicyVersion}
            </li>
          ))}
        </ul>
      )}
      {evidenceError && <p role="alert">{evidenceError}</p>}
      <h3>Identified misconceptions</h3>
      {p.misconceptions.length ? (
        <ul>
          {p.misconceptions.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      ) : (
        <p>No misconceptions identified from assessed evidence.</p>
      )}
      <h3>Suggested study exercises</h3>
      <ul>
        {detail.exercises.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
      <p className="field-hint">
        Application study suggestions, not official exam questions or graded tasks.
      </p>
      <h3>AI recommendations</h3>
      {detail.aiRecommendations.length ? (
        <>
          <p>Latest ten suggestions at most; AI advice is not assessed evidence.</p>
          <ul>
            {detail.aiRecommendations.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </>
      ) : (
        <p>
          No topic mentor recommendations yet. <Link to="/mentor">Open your AI mentor</Link> to
          create a consented lesson. No AI request occurs on this page.
        </p>
      )}
      <form onSubmit={submit}>
        <fieldset disabled={busy}>
          <legend>Optional personal memory</legend>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={personal.currentlyLearning}
              onChange={(e) => change('currentlyLearning', e.target.checked)}
            />
            I am currently studying this topic
          </label>
          <label>
            My confidence
            <select
              value={personal.confidence ?? ''}
              onChange={(e) =>
                change('confidence', e.target.value === '' ? null : Number(e.target.value))
              }
            >
              <option value="">Prefer not to say</option>
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </select>
          </label>
          <label>
            My learning notes
            <textarea
              rows={4}
              maxLength={8000}
              value={personal.notes}
              onChange={(e) => change('notes', e.target.value)}
            />
          </label>
          <label>
            My mistakes (one per line)
            <textarea
              rows={3}
              value={personal.mistakes.join('\n')}
              onChange={(e) => change('mistakes', e.target.value.split('\n').filter(Boolean))}
            />
          </label>
          <label>
            Personal subtopics (one per line)
            <textarea
              rows={3}
              value={personal.subtopics.join('\n')}
              onChange={(e) => change('subtopics', e.target.value.split('\n').filter(Boolean))}
            />
          </label>
          <label>
            Related concepts
            <select
              multiple
              value={personal.relatedTopicIds}
              onChange={(e) =>
                change(
                  'relatedTopicIds',
                  Array.from(e.target.selectedOptions, (o) => o.value),
                )
              }
            >
              {map.nodes
                .filter((n) => n.kind === 'topic' && n.id !== node.id)
                .map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Personal learning prerequisites
            <select
              multiple
              value={personal.dependencyTopicIds}
              onChange={(e) =>
                change(
                  'dependencyTopicIds',
                  Array.from(e.target.selectedOptions, (o) => o.value),
                )
              }
            >
              {map.nodes
                .filter((n) => n.kind === 'topic' && n.id !== node.id)
                .map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
            </select>
          </label>
          <p className="field-hint">
            Use Ctrl/Command to select more than one related concept. Personal prerequisites must
            not create a cycle.
          </p>
          <h3>Self-reported study and revision</h3>
          <div className="form-grid">
            <label>
              Study date
              <input
                type="date"
                value={sessionDate}
                max={localDate(map.map.timeZone)}
                onChange={(e) => setSessionDate(e.target.value)}
              />
            </label>
            <label>
              Study minutes
              <input
                type="number"
                min="1"
                max="720"
                value={sessionMinutes}
                onChange={(e) => setSessionMinutes(Number(e.target.value))}
              />
            </label>
            <label>
              Session type
              <select
                value={sessionKind}
                onChange={(e) => setSessionKind(e.target.value as typeof sessionKind)}
              >
                <option value="study">Study</option>
                <option value="revision">Revision</option>
              </select>
            </label>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              change('studySessions', [
                ...personal.studySessions,
                {
                  id: crypto.randomUUID(),
                  studiedOn: sessionDate,
                  minutes: sessionMinutes,
                  kind: sessionKind,
                },
              ])
            }
          >
            Add self-reported session
          </Button>
          <ul>
            {personal.studySessions.map((s) => (
              <li key={s.id}>
                {s.studiedOn} · {s.minutes} minutes · {s.kind}{' '}
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    change(
                      'studySessions',
                      personal.studySessions.filter((x) => x.id !== s.id),
                    )
                  }
                  aria-label={`Remove ${s.kind} session on ${s.studiedOn}`}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
          <p className="field-hint">
            Correct a session by removing and re-adding it before saving. Up to 200 optional
            sessions per topic. These records never create assessed mastery.
          </p>
          <div className="form-actions">
            <Button disabled={busy}>{busy ? 'Saving…' : 'Save personal memory'}</Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                void save(true);
              }}
            >
              Delete optional personal memory
            </Button>
          </div>
        </fieldset>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
