import { lazy, Suspense, useState, useEffect, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  MemoryMap,
  MemoryView,
  MemoryNode,
  MemoryHistoryEvent,
  KnowledgeState,
} from '@competencyprep/contracts';
import { programmeSchema } from '@competencyprep/contracts';
import { api } from '../../lib/api';
import { useSession } from '../../lib/session';
import { Button } from '../../components/ui/button';
import { useCatalogue } from '../roadmaps/hooks';
import { usePreferences } from '../learning-preferences';
import { TopicDetails } from './details';
import { exportMemory } from './export';

const MemoryGraph = lazy(() => import('./graph'));
export const stateLabels: Record<KnowledgeState, string> = {
  'not-started': '○ Not started',
  learning: '◉ Currently learning',
  'needs-practice': '△ Needs practice',
  mastered: '✓ Mastered',
  weak: '! Weak area',
  'revision-due': '↻ Revision due',
};
export function MemoryMapsPage() {
  const cache = useQueryClient();
  const { user } = useSession(),
    navigate = useNavigate(),
    catalogue = useCatalogue(),
    preferences = usePreferences();
  const maps = useQuery({
    queryKey: ['memory-maps', user?.uid],
    queryFn: () => api<MemoryMap[]>('/memory-maps'),
  });
  const [title, setTitle] = useState('My learning memory'),
    [curriculum, setCurriculum] = useState('nsct-2027/curriculum-v1'),
    [programme, setProgramme] = useState('CS'),
    [zone, setZone] = useState('Asia/Karachi'),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function create(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const [id, version] = curriculum.split('/');
      const result = await api<MemoryMap>('/memory-maps', {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({
          title,
          curriculum: { id, version },
          programme: programme || null,
          timeZone: zone,
        }),
      });
      cache.setQueryData<MemoryMap[]>(['memory-maps', user?.uid], (previous = []) =>
        [result, ...previous.filter((m) => m.id !== result.id)].slice(0, 20),
      );
      void navigate(`/memory-maps/${result.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create memory map.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <p className="eyebrow">YOUR LEARNING JOURNEY</p>
        <h1>Learning memory</h1>
        <p>
          See what your evidence supports, what needs practice, and where to go next. Study
          completion, confidence, mastery and estimated retention are different.
        </p>
      </div>
      {maps.isPending ? (
        <p role="status">Loading your memory maps…</p>
      ) : maps.isError ? (
        <p role="alert">Could not load your memory maps.</p>
      ) : (
        <div className="memory-map-list">
          {maps.data.map((m) => (
            <Link className="card" key={m.id} to={`/memory-maps/${m.id}`}>
              <h2>{m.title}</h2>
              <p>
                {m.curriculum.id} · {m.curriculum.version} · {m.programme ?? 'Generic'}
              </p>
            </Link>
          ))}
        </div>
      )}
      <section className="card">
        <h2>Create a versioned memory map</h2>
        <p>
          Each map keeps its curriculum version. Creating another version preserves earlier
          evidence; scores are never silently copied between versions.
        </p>
        <form
          onSubmit={(e) => {
            void create(e);
          }}
        >
          <fieldset disabled={busy || catalogue.isPending}>
            <legend>Memory map settings</legend>
            <div className="form-grid">
              <label>
                Map title
                <input
                  maxLength={160}
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label>
                Memory curriculum
                <select value={curriculum} onChange={(e) => setCurriculum(e.target.value)}>
                  {catalogue.data?.map((c) => (
                    <option key={`${c.id}/${c.version}`} value={`${c.id}/${c.version}`}>
                      {c.title} · {c.version}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Memory programme
                <select value={programme} onChange={(e) => setProgramme(e.target.value)}>
                  <option value="">Generic / not programme-specific</option>
                  {programmeSchema.options.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Memory time zone
                <input required value={zone} onChange={(e) => setZone(e.target.value)} />
              </label>
            </div>
            <div className="form-actions">
              <Button>{busy ? 'Creating…' : 'Create memory map'}</Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setProgramme(preferences.data?.preferences.programme ?? 'CS');
                  setZone(preferences.data?.preferences.timeZone ?? 'Asia/Karachi');
                }}
              >
                Use my saved programme and zone
              </Button>
            </div>
          </fieldset>
        </form>
        {error && <p role="alert">{error}</p>}
        {catalogue.isError && (
          <p role="alert">Curriculum catalogue is unavailable. Reload before creating a map.</p>
        )}
      </section>
    </>
  );
}
export function MemoryMapPage() {
  const cache = useQueryClient();
  const { id = '' } = useParams(),
    { user } = useSession();
  const query = useQuery({
    queryKey: ['memory-map', user?.uid, id],
    queryFn: () => api<MemoryView>(`/memory-maps/${id}`),
    staleTime: Infinity,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const history = useQuery({
    queryKey: ['memory-history', user?.uid, id],
    queryFn: () =>
      api<{ events: MemoryHistoryEvent[]; nextCursor: string | null }>(
        `/memory-maps/${id}/history`,
      ),
    enabled: !!query.data,
  });
  const [subject, setSubject] = useState(''),
    [search, setSearch] = useState(''),
    [filter, setFilter] = useState('all'),
    [mode, setMode] = useState<'graph' | 'list'>('graph');
  const [expanded, setExpanded] = useState<string[]>([]),
    [selected, setSelected] = useState<string>(
      () => new URLSearchParams(window.location.search).get('topic') ?? '',
    ),
    [older, setOlder] = useState<MemoryHistoryEvent[]>([]),
    [cursor, setCursor] = useState<string | null | undefined>(undefined),
    [historyError, setHistoryError] = useState('');
  useEffect(() => {
    if (selected) document.getElementById('memory-detail-panel')?.focus();
  }, [selected, query.data?.map.id]);
  if (query.isPending) return <p role="status">Loading your knowledge graph…</p>;
  if (query.isError)
    return (
      <p role="alert">
        Could not load this memory map. <Link to="/memory-maps">Return to learning memory</Link>
      </p>
    );
  const map = query.data,
    subjects = map.nodes.filter((n) => n.kind === 'subject'),
    topics = map.nodes.filter((n) => n.kind === 'topic');
  const matches = (n: MemoryNode) =>
    (!subject || n.courseId === subject) &&
    (!search || n.name.toLocaleLowerCase().includes(search.toLocaleLowerCase())) &&
    (filter === 'all' ||
      (filter === 'revision' ? n.progress.revisionDue : n.progress.state === filter));
  const matchingTopics = topics.filter(matches),
    hasFilter = !!search || filter !== 'all';
  const visibleIds = new Set(
    matchingTopics.filter((n) => hasFilter || expanded.includes(n.courseId)).map((n) => n.id),
  );
  const visible = map.nodes.filter((n) =>
    n.kind === 'subject'
      ? (!subject || n.courseId === subject) &&
        (!hasFilter || matchingTopics.some((t) => t.courseId === n.courseId))
      : n.kind === 'topic'
        ? visibleIds.has(n.id)
        : n.parentId !== null && visibleIds.has(n.parentId),
  );
  const node = map.nodes.find((n) => n.id === selected);
  function toggle(courseId: string) {
    setExpanded((v) => (v.includes(courseId) ? v.filter((s) => s !== courseId) : [...v, courseId]));
  }
  function select(n: MemoryNode) {
    setSelected(n.id);
    if (n.kind === 'subject') toggle(n.courseId);
  }
  async function moreHistory() {
    const next = cursor === undefined ? history.data?.nextCursor : cursor;
    if (!next) return;
    setHistoryError('');
    try {
      const page = await api<{ events: MemoryHistoryEvent[]; nextCursor: string | null }>(
        `/memory-maps/${id}/history?cursor=${encodeURIComponent(next)}`,
      );
      setOlder((v) => [...v, ...page.events]);
      setCursor(page.nextCursor);
    } catch {
      setHistoryError('Could not load earlier history.');
    }
  }
  return (
    <>
      <div className="page-heading">
        <p className="eyebrow">KNOWLEDGE, WITH EVIDENCE</p>
        <h1>{map.map.title}</h1>
        <p>
          {map.map.curriculum.id} · {map.map.curriculum.version} ·{' '}
          {map.map.programme ?? 'Generic curriculum'} · {map.map.timeZone}
        </p>
        <Link to="/memory-maps">All memory maps</Link>
      </div>
      <MapTitle key={`${map.map.id}-${map.map.revision}`} map={map.map} />
      <section className="card memory-policy">
        <h2>Your evidence, explained</h2>
        <p>
          Mastery uses objective {map.policy.policy.weights.objective}%, practical{' '}
          {map.policy.policy.weights.practical}% and scored revision{' '}
          {map.policy.policy.weights.revision}%. All three components are required. Study time and
          confidence are self-reported; estimated retention is not measured knowledge.
        </p>
        <p>
          {map.policy.approved
            ? `Approved policy ${map.policy.policy.version}. Each component must meet ${map.policy.policy.componentThreshold}%; mastery threshold ${map.policy.policy.masteryThreshold}%. Repeated misconceptions and inconsistent assessments can cap mastery.`
            : 'Policy approval is pending. A curriculum administrator must approve a version before mastery can be awarded.'}
        </p>
        <p>
          Assessed evidence is supplied by the assessment engine when available. This memory page
          never accepts a score or generates a quiz result.
        </p>
        <div className="memory-legend" aria-label="Knowledge states">
          {Object.entries(stateLabels).map(([state, label]) => (
            <span key={state} className={`memory-state memory-${state}`}>
              {label}
            </span>
          ))}
        </div>
      </section>
      <section className="card">
        <div className="memory-heading">
          <h2>Explore your memory map</h2>
          <div className="form-actions">
            <Button
              variant="outline"
              onClick={() => {
                void cache.invalidateQueries({ queryKey: ['memory-map', user?.uid, id] });
                void cache.invalidateQueries({ queryKey: ['memory-detail', user?.uid, id] });
              }}
            >
              Refresh evidence
            </Button>
            <Button variant="outline" onClick={() => exportMemory(map, 'json')}>
              Export memory JSON
            </Button>
            <Button variant="outline" onClick={() => exportMemory(map, 'svg')}>
              Export memory SVG
            </Button>
          </div>
        </div>
        <p className="field-hint">
          Exports include every source topic and progress snapshot, plus personal subtopics and
          confidence. Notes and session lists stay in topic details. Keep personal exports private.
        </p>
        <div className="form-grid">
          <label>
            Filter memory subject
            <select value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="">All subjects</option>
              {subjects.map((n) => (
                <option key={n.id} value={n.courseId}>
                  {n.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Search memory topics
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          <label>
            Filter knowledge state
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All states</option>
              {Object.entries(stateLabels).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
              <option value="revision">Any revision due</option>
            </select>
          </label>
          <label>
            Memory view
            <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
              <option value="graph">Interactive graph</option>
              <option value="list">Accessible list</option>
            </select>
          </label>
        </div>
        <p>
          Pan to explore, zoom for detail, or use Fit memory map to see the whole graph.{' '}
          {matchingTopics.length} matching source topics of {topics.length}. Groups expand to show
          topics and subtopics. Search shows matching topics even in collapsed groups. Dashed
          learning-path links are application suggestions; source and personal prerequisites are
          labelled separately.
        </p>
        <div className="memory-subject-controls">
          {subjects
            .filter((n) => !subject || n.courseId === subject)
            .map((n) => (
              <Button
                key={n.id}
                variant="outline"
                aria-expanded={expanded.includes(n.courseId)}
                onClick={() => toggle(n.courseId)}
              >
                {expanded.includes(n.courseId) ? 'Collapse' : 'Expand'} {n.name}
              </Button>
            ))}
        </div>
        {mode === 'graph' && (
          <Suspense fallback={<p role="status">Loading interactive graph…</p>}>
            <MemoryGraph nodes={visible} edges={map.edges} onSelect={select} />
          </Suspense>
        )}
        <section aria-label="Accessible memory list">
          <h3>{mode === 'graph' ? 'Accessible graph alternative' : 'Learning topics'}</h3>
          {visible.length ? (
            <ul className="memory-accessible-list">
              {visible.map((n) => (
                <li key={n.id}>
                  <Button
                    variant="outline"
                    onClick={() => select(n)}
                    aria-label={`Open ${n.kind}: ${n.name}`}
                  >
                    <span>{n.name}</span>
                    <span className={`memory-state memory-${n.progress.state}`}>
                      {stateLabels[n.progress.state]}
                    </span>
                  </Button>
                  {n.kind === 'subtopic' && (
                    <span className="field-hint">Parent topic evidence; {n.origin} subtopic.</span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p>No matching topics. Change your filters.</p>
          )}
        </section>
      </section>
      {node && (
        <div id="memory-detail-panel" tabIndex={-1}>
          <TopicDetails key={node.id} map={map} node={node} onClose={() => setSelected('')} />
        </div>
      )}
      <section className="card">
        <h2>Recommended learning path</h2>
        <p>
          These suggestions use prerequisites and current evidence. They do not unlock or award
          mastery.
        </p>
        <ol>
          {[...topics]
            .filter((n) => n.progress.state !== 'mastered')
            .sort(
              (a, b) =>
                Number(b.progress.prerequisitesMet) - Number(a.progress.prerequisitesMet) ||
                Number(b.progress.state === 'weak' || b.progress.revisionDue) -
                  Number(a.progress.state === 'weak' || a.progress.revisionDue),
            )
            .slice(0, 5)
            .map((n) => (
              <li key={n.id}>
                <Button variant="ghost" onClick={() => setSelected(n.id)}>
                  {n.name}
                </Button>
                <p>{n.progress.nextAction}</p>
              </li>
            ))}
        </ol>
      </section>
      <section className="card">
        <h2>Learning timeline</h2>
        {history.isError ? (
          <p role="alert">Could not load learning history.</p>
        ) : history.isPending ? (
          <p role="status">Loading learning history…</p>
        ) : (
          <>
            <ol>
              {[...new Map([...history.data.events, ...older].map((e) => [e.id, e])).values()].map(
                (e) => (
                  <li key={e.id}>
                    {e.at} · {e.action}
                    {e.topicId
                      ? ` · ${topics.find((n) => n.id === e.topicId)?.name ?? e.topicId}`
                      : ''}
                  </li>
                ),
              )}
            </ol>
            {(cursor === undefined ? history.data.nextCursor : cursor) && (
              <Button
                variant="outline"
                onClick={() => {
                  void moreHistory();
                }}
              >
                Load earlier history
              </Button>
            )}
          </>
        )}
        {historyError && <p role="alert">{historyError}</p>}
        <p className="field-hint">
          Timeline metadata retains actions without storing old copies of deleted optional notes.
          Immutable scored evidence is retained separately.
        </p>
      </section>
    </>
  );
}

function MapTitle({ map }: { map: MemoryMap }) {
  const { user } = useSession(),
    cache = useQueryClient();
  const [title, setTitle] = useState(map.title),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api<MemoryMap>(`/memory-maps/${map.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ expectedRevision: map.revision, title }),
      });
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['memory-map', user?.uid, map.id] }),
        cache.invalidateQueries({ queryKey: ['memory-maps', user?.uid] }),
        cache.invalidateQueries({ queryKey: ['memory-history', user?.uid, map.id] }),
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not rename memory map.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="card">
      <summary>Edit the personal map title</summary>
      <form
        onSubmit={(e) => {
          void save(e);
        }}
      >
        <label>
          Personal map title
          <input
            value={title}
            maxLength={160}
            required
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <div className="form-actions">
          <Button disabled={busy}>{busy ? 'Saving…' : 'Save map title'}</Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => setTitle('My learning memory')}
          >
            Use a nonpersonal title
          </Button>
        </div>
        {error && <p role="alert">{error}</p>}
      </form>
    </details>
  );
}
