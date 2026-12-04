import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import type { MemoryMap, MemoryView } from '@competencyprep/contracts';
import { useSession } from '../../lib/session';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';

export function MemoryOverview({ map }: { map?: MemoryMap }) {
  const { user } = useSession();
  const view = useQuery({
    queryKey: ['memory-map', user?.uid, map?.id],
    queryFn: () => api<MemoryView>(`/memory-maps/${map!.id}`),
    enabled: !!map,
    staleTime: 0,
    refetchOnMount: 'always',
  });
  if (!map) return null;
  if (view.isPending) return <p role="status">Loading your learning memory…</p>;
  if (view.isError)
    return (
      <p role="alert">
        Learning memory could not be loaded. <Link to="/memory-maps">Open your memory maps</Link>
      </p>
    );
  const topics = view.data.nodes.filter((n) => n.kind === 'topic');
  const next = [...topics]
    .filter((n) => n.progress.state !== 'mastered')
    .sort(
      (a, b) =>
        Number(b.progress.prerequisitesMet) - Number(a.progress.prerequisitesMet) ||
        Number(b.progress.state === 'weak' || b.progress.revisionDue) -
          Number(a.progress.state === 'weak' || a.progress.revisionDue),
    )[0];
  return (
    <section className="card next-action" aria-label="Learning memory snapshot">
      <h2>Your learning memory</h2>
      <p>Latest saved map: {map.title}</p>
      <p>
        {topics.filter((n) => ['mastered', 'revision-due'].includes(n.progress.state)).length}{' '}
        topics with demonstrated mastery ·{' '}
        {topics.filter((n) => n.progress.state === 'weak').length} weak areas ·{' '}
        {topics.filter((n) => n.progress.revisionDue).length} topics due for review
      </p>
      <p>
        {topics.reduce((s, n) => s + n.progress.studyMinutes, 0)} self-reported study minutes.
        Confidence and study completion do not award mastery.
      </p>
      {next && (
        <>
          <h3>{next.name}</h3>
          <p>{next.progress.nextAction}</p>
        </>
      )}
      <Button asChild>
        <Link to={`/memory-maps/${map.id}${next ? '?topic=' + encodeURIComponent(next.id) : ''}`}>
          Continue from learning memory
        </Link>
      </Button>
    </section>
  );
}
