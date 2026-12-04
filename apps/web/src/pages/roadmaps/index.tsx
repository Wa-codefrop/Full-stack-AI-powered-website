import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import {
  roadmapSchema,
  roadmapProposalSchema,
  type Roadmap,
  type RoadmapProposal,
  type RoadmapEvent,
} from '@competencyprep/contracts';
import { api } from '../../lib/api';
import { useSession } from '../../lib/session';
import { Button } from '../../components/ui/button';
import { useRoadmap, useRoadmaps, localDate } from './hooks';
import { FitReport } from './editor';
import { RoadmapViews, PrintableRoadmap, viewNames, type RoadmapView } from './views';
import { downloadRoadmapImage } from './export';

export function RoadmapsPage() {
  const query = useRoadmaps();
  return (
    <>
      <p className="eyebrow">MAKE STEADY PROGRESS</p>
      <h1>Your roadmaps</h1>
      <p className="page-intro">
        Separate goals, shared intention. Your saved study plans follow you across devices.
      </p>
      <Button asChild>
        <Link to="/roadmaps/new">Create roadmap</Link>
      </Button>
      {query.isPending ? (
        <p role="status">Loading roadmaps…</p>
      ) : query.isError ? (
        <p role="alert">
          Could not load your roadmaps.{' '}
          <Button
            onClick={() => {
              void query.refetch();
            }}
          >
            Try again
          </Button>
        </p>
      ) : query.data.length ? (
        <div className="roadmap-list">
          {query.data.map((r) => (
            <section className="card" key={r.id}>
              <h2>
                <Link to={`/roadmaps/${r.id}`}>{r.title}</Link>
              </h2>
              <p>
                {r.status} · Target {r.targetDate} · {r.timeZone}
              </p>
              <p>
                {r.feasible
                  ? 'Included work fits the saved availability'
                  : `${r.remainingMinutes} estimated minutes need rescheduling`}
              </p>
              <Link className="text-link" to={`/roadmaps/${r.id}`}>
                Open roadmap
              </Link>
            </section>
          ))}
        </div>
      ) : (
        <section className="card">
          <h2>Start with a plan that fits</h2>
          <p>
            Create a curriculum-based plan or build your own subjects and tasks. You can preview it
            before saving.
          </p>
        </section>
      )}
    </>
  );
}
export function RoadmapPage() {
  const { id = '' } = useParams(),
    query = useRoadmap(id),
    { user } = useSession(),
    cache = useQueryClient();
  const [view, setView] = useState<RoadmapView>('Daily checklist'),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [order, setOrder] = useState<string[]>([]),
    [selectedProposal, setSelectedProposal] = useState('');
  const proposals = useQuery({
    queryKey: ['roadmap-proposals', user?.uid, id],
    queryFn: async () =>
      z
        .array(roadmapProposalSchema)
        .parse(await api<RoadmapProposal[]>(`/roadmaps/${id}/proposals`)),
    enabled: !!query.data,
  });
  const history = useQuery({
    queryKey: ['roadmap-history', user?.uid, id],
    queryFn: () => api<RoadmapEvent[]>(`/roadmaps/${id}/history`),
    enabled: !!query.data,
  });
  if (query.isPending) return <p role="status">Loading your roadmap…</p>;
  if (query.isError)
    return (
      <p role="alert">
        Could not load this roadmap. <Link to="/roadmaps">Return to your plans</Link>
      </p>
    );
  const roadmap = query.data;
  const orderedIds = order.length ? order : roadmap.tasks.map((t) => t.id);
  const currentProposal =
    proposals.data?.find((p) => p.id === selectedProposal) ??
    proposals.data?.find((p) => p.state === 'pending' && p.baseRevision === roadmap.revision);
  async function accept(saved: Roadmap) {
    cache.setQueryData(['roadmap', user?.uid, id], saved);
    setOrder([]);
    await Promise.all([
      cache.invalidateQueries({ queryKey: ['roadmaps', user?.uid] }),
      cache.invalidateQueries({ queryKey: ['roadmap-proposals', user?.uid, id] }),
      cache.invalidateQueries({ queryKey: ['roadmap-history', user?.uid, id] }),
    ]);
  }
  async function update(path: string, body: unknown, duplicate = false) {
    setBusy(true);
    setError('');
    try {
      const saved = roadmapSchema.parse(
        await api<Roadmap>(path, {
          method: path.includes('/tasks/') ? 'PATCH' : 'POST',
          headers: duplicate ? { 'Idempotency-Key': crypto.randomUUID() } : {},
          body: JSON.stringify(body),
        }),
      );
      if (duplicate) {
        await cache.invalidateQueries({ queryKey: ['roadmaps', user?.uid] });
        window.location.assign(`/roadmaps/${saved.id}`);
      } else await accept(saved);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update this roadmap.');
    } finally {
      setBusy(false);
    }
  }
  function move(from: string, to: string) {
    if (from === to || !orderedIds.includes(from) || !orderedIds.includes(to)) return;
    const next = orderedIds.filter((id) => id !== from);
    next.splice(next.indexOf(to), 0, from);
    setOrder(next);
  }
  async function proposeOrder() {
    setBusy(true);
    setError('');
    try {
      const start = [roadmap.input.settings.startDate, localDate(roadmap.input.settings.timeZone)]
        .sort()
        .at(-1)!;
      const fromDate =
        start > roadmap.input.settings.targetDate ? roadmap.input.settings.targetDate : start;
      const p = roadmapProposalSchema.parse(
        await api<RoadmapProposal>(`/roadmaps/${id}/proposals`, {
          method: 'POST',
          headers: { 'Idempotency-Key': crypto.randomUUID() },
          body: JSON.stringify({
            expectedRevision: roadmap.revision,
            input: roadmap.input,
            fromDate,
            preferredTaskOrder: orderedIds,
            reason: 'customization',
          }),
        }),
      );
      setSelectedProposal(p.id);
      cache.setQueryData<RoadmapProposal[]>(['roadmap-proposals', user?.uid, id], (saved = []) =>
        [p, ...saved.filter((item) => item.id !== p.id)].slice(0, 10),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not generate a reordered proposal.');
    } finally {
      setBusy(false);
    }
  }
  const countdown = Math.round(
    (Date.parse(`${roadmap.input.settings.targetDate}T00:00:00Z`) -
      Date.parse(`${localDate(roadmap.input.settings.timeZone)}T00:00:00Z`)) /
      86400000,
  );
  return (
    <>
      <div className="roadmap-screen">
        <p className="eyebrow">YOUR STUDY JOURNEY</p>
        <h1>{roadmap.input.title}</h1>
        <p className="page-intro">{roadmap.input.objective}</p>
        <p>
          <span className="badge">{roadmap.status}</span> ·{' '}
          {countdown >= 0
            ? `${countdown} days to your target`
            : `Target date was ${-countdown} days ago`}{' '}
          · {roadmap.input.settings.timeZone}
        </p>
        <p>
          {roadmap.tasks.filter((t) => t.status === 'completed').length} of{' '}
          {roadmap.tasks.filter((t) => t.status !== 'excluded').length} tasks completed
          (self-reported study, not assessed mastery).
        </p>
        <div className="form-actions no-print">
          {roadmap.status !== 'archived' && (
            <>
              <Button asChild variant="outline">
                <Link to={`/roadmaps/${id}/edit`}>Edit and reschedule</Link>
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  void update(`/roadmaps/${id}/actions`, {
                    expectedRevision: roadmap.revision,
                    action: roadmap.status === 'paused' ? 'resume' : 'pause',
                  });
                }}
              >
                {roadmap.status === 'paused' ? 'Resume preparation' : 'Pause preparation'}
              </Button>
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  void update(`/roadmaps/${id}/actions`, {
                    expectedRevision: roadmap.revision,
                    action: 'archive',
                  });
                }}
              >
                Archive roadmap
              </Button>
            </>
          )}
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => {
              void update(
                `/roadmaps/${id}/actions`,
                { expectedRevision: roadmap.revision, action: 'duplicate' },
                true,
              );
            }}
          >
            Duplicate roadmap
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            Print / save PDF
          </Button>
          <Button variant="outline" onClick={() => downloadRoadmapImage(roadmap)}>
            Export SVG image
          </Button>
        </div>
        <p className="field-hint">
          PDF opens your browser's print dialog; choose Save as PDF. The SVG image includes every
          task and date.
        </p>
        {error && (
          <p role="alert" className="notice">
            {error}{' '}
            <Button
              variant="ghost"
              onClick={() => {
                setOrder([]);
                void query.refetch();
                void proposals.refetch();
              }}
            >
              Reload roadmap
            </Button>
          </p>
        )}
        <FitReport result={roadmap.result} />
        {roadmap.aiAdvice && (
          <section className="card">
            <h2>Saved AI priority advice</h2>
            <p>
              {roadmap.aiAdvice.providerId} · {roadmap.aiAdvice.model}
            </p>
            <p>{roadmap.aiAdvice.explanation}</p>
            <p className="field-hint">
              This advice affects course priority only. Dates, prerequisites and source coverage are
              checked by the calendar engine. Rescheduling reuses these saved priorities without a
              new provider request.
            </p>
          </section>
        )}
        {order.length > 0 && (
          <section className="notice">
            <h2>Task order changed locally</h2>
            <p>This order is not yet applied. Prerequisites and deadlines still take precedence.</p>
            <Button
              disabled={busy}
              onClick={() => {
                void proposeOrder();
              }}
            >
              Propose reordered schedule
            </Button>
            <Button variant="ghost" onClick={() => setOrder([])}>
              Discard reordering
            </Button>
          </section>
        )}
        <section className="card roadmap-view">
          <label>
            Roadmap view
            <select value={view} onChange={(e) => setView(e.target.value as RoadmapView)}>
              {viewNames.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <p className="field-hint">
            Use Earlier/Later or drag task cards to request a different order. A proposal requires
            approval before dates change.
          </p>
          <RoadmapViews
            view={view}
            controls={{
              roadmap,
              busy,
              orderedIds,
              onDrop: move,
              onMove: (task, direction) => {
                const i = orderedIds.indexOf(task),
                  to = i + direction;
                if (to >= 0 && to < orderedIds.length) {
                  const next = [...orderedIds];
                  [next[i], next[to]] = [next[to]!, next[i]!];
                  setOrder(next);
                }
              },
              onStatus: (task, status) => {
                return update(`/roadmaps/${id}/tasks/${task}`, {
                  expectedRevision: roadmap.revision,
                  status,
                });
              },
            }}
          />
        </section>
        <section className="card">
          <h2>Saved rescheduling proposals</h2>
          {proposals.isError ? (
            <p role="alert">Could not load saved proposals.</p>
          ) : proposals.data?.length ? (
            <>
              <label>
                Proposal
                <select
                  value={currentProposal?.id ?? ''}
                  onChange={(e) => setSelectedProposal(e.target.value)}
                >
                  <option value="">Select a proposal</option>
                  {proposals.data.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.reason} · {p.state} · based on revision {p.baseRevision}
                    </option>
                  ))}
                </select>
              </label>
              {currentProposal && (
                <>
                  <p>{currentProposal.explanation}</p>
                  <FitReport result={currentProposal.candidate.result} />
                  <details>
                    <summary>Review proposed dates</summary>
                    <ol>
                      {currentProposal.candidate.tasks.map((t) => (
                        <li key={t.id}>
                          {t.title} ·{' '}
                          {t.status === 'completed'
                            ? 'Completed work preserved'
                            : t.allocations.map((a) => `${a.date}: ${a.minutes} min`).join(' · ') ||
                              t.status}
                        </li>
                      ))}
                    </ol>
                  </details>
                  <Button
                    disabled={
                      busy ||
                      currentProposal.state !== 'pending' ||
                      currentProposal.baseRevision !== roadmap.revision ||
                      currentProposal.expiresAt <= new Date().toISOString()
                    }
                    onClick={() => {
                      void update(`/roadmaps/${id}/proposals/${currentProposal.id}/approve`, {
                        expectedRevision: currentProposal.baseRevision,
                      });
                    }}
                  >
                    Approve and apply proposal
                  </Button>
                </>
              )}
            </>
          ) : (
            <p>
              No saved proposals. Edit your plan when availability changes or study falls behind.
            </p>
          )}
        </section>
        <details className="card">
          <summary>Study and scheduling history</summary>
          {history.isError ? (
            <p role="alert">Could not load history.</p>
          ) : (
            <ol>
              {history.data?.map((e) => (
                <li key={e.id}>
                  {e.at} · {e.action}
                  {e.taskId
                    ? ` · ${roadmap.tasks.find((t) => t.id === e.taskId)?.title ?? 'Earlier task'}`
                    : ''}
                </li>
              ))}
            </ol>
          )}
          <p className="field-hint">
            Most recent 100 events shown; older saved history is retained.
          </p>
        </details>
      </div>
      <PrintableRoadmap roadmap={roadmap} />
    </>
  );
}
