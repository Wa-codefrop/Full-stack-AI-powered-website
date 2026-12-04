import { useState } from 'react';
import type { Roadmap, RoadmapTask } from '@competencyprep/contracts';
import { Button } from '../../components/ui/button';
import { localDate } from './hooks';

export const viewNames = [
  'Daily checklist',
  'Calendar',
  'Timeline',
  'Kanban',
  'Subjects',
  'Milestones',
  'Graph',
] as const;
export type RoadmapView = (typeof viewNames)[number];
export type TaskControls = {
  roadmap: Roadmap;
  busy: boolean;
  orderedIds: string[];
  onStatus: (id: string, status: 'todo' | 'in-progress' | 'completed') => Promise<void>;
  onMove: (id: string, direction: -1 | 1) => void;
  onDrop: (from: string, to: string) => void;
};
function TaskCard({ task, controls }: { task: RoadmapTask; controls: TaskControls }) {
  const { roadmap, busy, onStatus, onMove, onDrop } = controls;
  const [pendingCompletion, setPendingCompletion] = useState(false);
  const mutable = roadmap.status === 'active' && !['completed', 'excluded'].includes(task.status);
  const prerequisiteNames = [
    ...task.prerequisiteIds.map((id) => roadmap.tasks.find((t) => t.id === id)?.title ?? id),
    ...task.prerequisiteCourseIds.map(
      (id) => roadmap.tasks.find((t) => t.courseId === id)?.subject ?? id,
    ),
  ];
  return (
    <article
      className={`study-task task-${task.status}`}
      draggable={mutable}
      onDragStart={(e) => e.dataTransfer.setData('text/plain', task.id)}
      onDragOver={(e) => {
        if (mutable) e.preventDefault();
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (mutable) onDrop(e.dataTransfer.getData('text/plain'), task.id);
      }}
    >
      <h3>{task.title}</h3>
      <p className="task-meta">
        {task.subject} · {task.kind} · {task.minutes} estimated minutes
      </p>
      <p>
        <span className="badge">{task.status}</span>
        {task.sourceRequired ? ' · Source topic' : ''}
      </p>
      {task.subtopics.length > 0 && (
        <ul>
          {task.subtopics.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      )}
      <p className="field-hint">
        {task.allocations.length
          ? task.allocations.map((a) => `${a.date}: ${a.minutes} min`).join(' · ')
          : task.status === 'excluded'
            ? 'Excluded from source coverage'
            : 'No scheduled allocation'}{' '}
        · Deadline {task.deadline}
      </p>
      {prerequisiteNames.length > 0 && (
        <details>
          <summary>Prerequisites</summary>
          <ul>
            {prerequisiteNames.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </details>
      )}
      <label className="check-option">
        <input
          type="checkbox"
          aria-label={`Complete ${task.title}`}
          checked={task.status === 'completed' || pendingCompletion}
          disabled={busy || !mutable || pendingCompletion}
          onChange={() => {
            setPendingCompletion(true);
            void onStatus(task.id, 'completed').finally(() => setPendingCompletion(false));
          }}
        />
        Study work completed (self-reported)
      </label>
      {pendingCompletion && <p role="status">Saving study completion…</p>}
      {mutable && (
        <div className="task-actions no-print">
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => onStatus(task.id, task.status === 'todo' ? 'in-progress' : 'todo')}
          >
            {task.status === 'todo' ? 'Start task' : 'Return to todo'}
          </Button>
          <Button
            variant="ghost"
            disabled={busy}
            aria-label={`Move ${task.title} earlier`}
            onClick={() => onMove(task.id, -1)}
          >
            ↑ Earlier
          </Button>
          <Button
            variant="ghost"
            disabled={busy}
            aria-label={`Move ${task.title} later`}
            onClick={() => onMove(task.id, 1)}
          >
            ↓ Later
          </Button>
        </div>
      )}
    </article>
  );
}
function CourseGraph({
  roadmap,
  onSelect,
}: {
  roadmap: Roadmap;
  onSelect: (course: string) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const courses = [
    ...new Map(
      roadmap.tasks.map((t) => [
        t.courseId,
        { id: t.courseId, name: t.subject, dependencies: t.prerequisiteCourseIds },
      ]),
    ).values(),
  ];
  const ranks = new Map(courses.map((c) => [c.id, 0]));
  for (let pass = 0; pass < courses.length; pass++)
    for (const c of courses)
      ranks.set(
        c.id,
        Math.min(
          courses.length,
          Math.max(0, ...c.dependencies.map((d) => (ranks.get(d) ?? 0) + 1)),
        ),
      );
  const counts = new Map<number, number>();
  const nodes = courses.map((c) => {
    const rank = ranks.get(c.id)!;
    const row = counts.get(rank) ?? 0;
    counts.set(rank, row + 1);
    return { ...c, x: 30 + rank * 280, y: 30 + row * 110 };
  });
  const width = Math.max(600, ...nodes.map((c) => c.x + 250)),
    height = Math.max(250, ...nodes.map((c) => c.y + 85));
  return (
    <>
      <p>
        Explore subject prerequisites. Select a subject to show its tasks. Manual task dependencies
        are listed on each task card.
      </p>
      <div className="form-actions">
        <Button
          variant="outline"
          disabled={zoom <= 0.5}
          aria-label="Zoom roadmap out"
          onClick={() => setZoom((v) => v - 0.25)}
        >
          −
        </Button>
        <Button
          variant="outline"
          disabled={zoom >= 2}
          aria-label="Zoom roadmap in"
          onClick={() => setZoom((v) => v + 0.25)}
        >
          +
        </Button>
        <Button variant="ghost" onClick={() => setZoom(1)}>
          Reset zoom
        </Button>
      </div>
      <div
        className="roadmap-graph"
        role="region"
        tabIndex={0}
        aria-label="Scrollable subject prerequisite graph"
      >
        <svg
          role="img"
          aria-label="Subject prerequisite relationships"
          width={width * zoom}
          height={height * zoom}
          viewBox={`0 0 ${width} ${height}`}
        >
          <defs>
            <marker
              id="roadmap-arrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
            </marker>
          </defs>
          {nodes.flatMap((c) =>
            c.dependencies.map((id) => {
              const p = nodes.find((n) => n.id === id);
              return p ? (
                <path
                  key={`${id}-${c.id}`}
                  d={`M${p.x + 235},${p.y + 35} C${p.x + 255},${p.y + 35} ${c.x - 20},${c.y + 35} ${c.x},${c.y + 35}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  markerEnd="url(#roadmap-arrow)"
                />
              ) : null;
            }),
          )}
          {nodes.map((c) => (
            <g key={c.id}>
              <rect
                x={c.x}
                y={c.y}
                width="235"
                height="72"
                rx="12"
                fill="var(--soft)"
                stroke="var(--accent)"
              />
              <text x={c.x + 12} y={c.y + 28} fill="var(--text)" fontSize="14">
                {c.name.length > 30 ? `${c.name.slice(0, 28)}…` : c.name}
              </text>
              <text x={c.x + 12} y={c.y + 53} fill="var(--text)" fontSize="12">
                {roadmap.tasks.filter((t) => t.courseId === c.id).length} study tasks
              </text>
            </g>
          ))}
        </svg>
      </div>
      <div className="form-actions">
        {courses.map((c) => (
          <Button key={c.id} variant="outline" onClick={() => onSelect(c.id)}>
            {c.name}
          </Button>
        ))}
      </div>
    </>
  );
}
export function RoadmapViews({ view, controls }: { view: RoadmapView; controls: TaskControls }) {
  const { roadmap } = controls;
  const [date, setDate] = useState(() => localDate(roadmap.input.settings.timeZone));
  const [month, setMonth] = useState(roadmap.input.settings.startDate.slice(0, 7));
  const [course, setCourse] = useState('');
  const [visibleCounts, setVisibleCounts] = useState<Record<string, number>>({});
  const tasks = controls.orderedIds.length
    ? controls.orderedIds.map((id) => roadmap.tasks.find((t) => t.id === id)!).filter(Boolean)
    : roadmap.tasks;
  const card = (t: RoadmapTask) => <TaskCard key={t.id} task={t} controls={controls} />;
  const allocations = tasks
    .flatMap((t) => t.allocations.map((a) => ({ ...a, task: t })))
    .sort((a, b) => a.date.localeCompare(b.date) || a.sequence - b.sequence);
  if (view === 'Daily checklist')
    return (
      <>
        <label>
          Study date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <p className="field-hint">
          Choose any planning date to see its study tasks. Past unfinished work stays visible in the
          timeline and kanban.
        </p>
        {tasks.filter((t) => t.allocations.some((a) => a.date === date)).length ? (
          tasks.filter((t) => t.allocations.some((a) => a.date === date)).map(card)
        ) : (
          <p>No scheduled tasks on this date. Review the calendar or adjust your plan.</p>
        )}
      </>
    );
  if (view === 'Calendar') {
    const first = new Date(`${month}-01T00:00:00Z`);
    const count = Number.isFinite(first.getTime())
      ? new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
      : 0;
    const days = Array.from(
      { length: count },
      (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`,
    );
    return (
      <>
        <label>
          Calendar month
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </label>
        <div className="roadmap-calendar">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <span className="calendar-day-name" key={day}>
              {day}
            </span>
          ))}
          {days.map((d, i) => (
            <section
              className="card"
              key={d}
              style={{ gridColumnStart: i === 0 ? first.getUTCDay() + 1 : undefined }}
            >
              <h3>{d}</h3>
              <ul>
                {allocations
                  .filter((a) => a.date === d)
                  .map((a) => (
                    <li key={`${a.task.id}-${a.sequence}`}>
                      {a.task.title} · {a.minutes} min · {a.task.status}
                    </li>
                  ))}
              </ul>
              {!allocations.some((a) => a.date === d) && (
                <p className="field-hint">No study scheduled</p>
              )}
              {roadmap.input.settings.commitments
                .filter((c) => c.date === d)
                .map((c) => (
                  <p className="field-hint" key={c.id}>
                    {c.title} · {c.minutes} minutes reserved
                  </p>
                ))}
            </section>
          ))}
        </div>
        {!days.length && <p>No study allocations in this month.</p>}
        <p className="field-hint">
          Unallocated dates include rest days, commitments and unused capacity. Unscheduled tasks
          remain in the timeline report.
        </p>
      </>
    );
  }
  if (view === 'Timeline')
    return (
      <>
        <div className="pattern-table-wrap">
          <table>
            <caption>Study allocations in date and prerequisite order</caption>
            <thead>
              <tr>
                <th>Date</th>
                <th>Task</th>
                <th>Minutes</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {allocations.map((a) => (
                <tr key={`${a.task.id}-${a.sequence}`}>
                  <td>{a.date}</td>
                  <td>{a.task.title}</td>
                  <td>{a.minutes}</td>
                  <td>{a.task.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3>Unscheduled or excluded work</h3>
        {tasks.filter((t) => !t.allocations.length).map(card)}
      </>
    );
  if (view === 'Kanban')
    return (
      <div className="roadmap-kanban">
        {(['todo', 'in-progress', 'completed', 'excluded'] as const).map((status) => (
          <section key={status}>
            <h3>
              {status} ({tasks.filter((t) => t.status === status).length})
            </h3>
            <p className="field-hint">
              Showing{' '}
              {Math.min(
                visibleCounts[status] ?? 50,
                tasks.filter((t) => t.status === status).length,
              )}{' '}
              of {tasks.filter((t) => t.status === status).length} tasks. Every task remains saved
              and available.
            </p>
            {tasks
              .filter((t) => t.status === status)
              .slice(0, visibleCounts[status] ?? 50)
              .map(card)}
            {(visibleCounts[status] ?? 50) < tasks.filter((t) => t.status === status).length && (
              <Button
                variant="outline"
                onClick={() =>
                  setVisibleCounts((v) => ({ ...v, [status]: (v[status] ?? 50) + 50 }))
                }
              >
                Show 50 more {status} tasks
              </Button>
            )}
            {(visibleCounts[status] ?? 50) > 50 && (
              <Button
                variant="outline"
                onClick={() =>
                  setVisibleCounts((v) => ({
                    ...v,
                    [status]: Math.max(50, (v[status] ?? 50) - 50),
                  }))
                }
              >
                Show 50 fewer {status} tasks
              </Button>
            )}
          </section>
        ))}
      </div>
    );
  if (view === 'Milestones') {
    const milestones = tasks.filter((t) => t.kind === 'milestone');
    return (
      <>
        {milestones.length ? (
          milestones.map(card)
        ) : (
          <p>No custom milestones yet. Add them through Edit and reschedule.</p>
        )}
      </>
    );
  }
  const subjects = [...new Map(tasks.map((t) => [t.courseId, t.subject])).entries()];
  return (
    <>
      {view === 'Graph' && <CourseGraph roadmap={roadmap} onSelect={setCourse} />}
      <label>
        Filter by subject
        <select value={course} onChange={(e) => setCourse(e.target.value)}>
          <option value="">All subjects</option>
          {subjects.map(([id, name]) => (
            <option value={id} key={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {subjects
        .filter(([id]) => !course || id === course)
        .map(([id, name]) => (
          <section key={id}>
            <h2>{name}</h2>
            {tasks.filter((t) => t.courseId === id).map(card)}
          </section>
        ))}
    </>
  );
}
export function PrintableRoadmap({ roadmap }: { roadmap: Roadmap }) {
  return (
    <article className="print-roadmap">
      <h1>{roadmap.input.title}</h1>
      <p>{roadmap.input.objective}</p>
      <p>
        {roadmap.input.settings.startDate} to {roadmap.input.settings.targetDate} ·{' '}
        {roadmap.input.settings.timeZone} ·{' '}
        {roadmap.input.curriculum?.version ?? 'Manual curriculum'}
      </p>
      <p>
        Study completion is self-reported, not mastery. {roadmap.result.remainingMinutes} minutes
        unscheduled.
      </p>
      {roadmap.result.warnings.map((w) => (
        <p key={w}>{w}</p>
      ))}
      {roadmap.tasks.map((t) => (
        <section key={t.id}>
          <h2>{t.title}</h2>
          <p>
            {t.subject} · {t.status} · {t.minutes} estimated minutes · Deadline {t.deadline}
          </p>
          <p>
            {t.allocations.map((a) => `${a.date}: ${a.minutes} min`).join(' · ') ||
              'No scheduled allocation'}
          </p>
          {t.subtopics.length > 0 && (
            <ul>
              {t.subtopics.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </article>
  );
}
