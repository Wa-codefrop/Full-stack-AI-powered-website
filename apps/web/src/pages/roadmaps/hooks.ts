import { useQuery } from '@tanstack/react-query';
import {
  curriculumSchema,
  roadmapSchema,
  type Curriculum,
  type Roadmap,
  type RoadmapSummary,
  type RoadmapCreate,
} from '@competencyprep/contracts';
import { api } from '../../lib/api';
import { useSession } from '../../lib/session';

export function useRoadmaps() {
  const { user } = useSession();
  return useQuery({
    queryKey: ['roadmaps', user?.uid],
    queryFn: () => api<RoadmapSummary[]>('/roadmaps'),
  });
}
export function useRoadmap(id: string) {
  const { user } = useSession();
  return useQuery({
    queryKey: ['roadmap', user?.uid, id],
    queryFn: async () => roadmapSchema.parse(await api<Roadmap>(`/roadmaps/${id}`)),
    staleTime: Infinity,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    enabled: !!id,
  });
}
export function useCatalogue() {
  const { user } = useSession();
  return useQuery({
    queryKey: ['curricula', user?.uid],
    queryFn: () => api<{ id: string; version: string; title: string }[]>('/curricula'),
  });
}
export function usePlannerCurriculum(ref: RoadmapCreate['curriculum']) {
  const { user } = useSession();
  return useQuery({
    queryKey: ['curriculum', user?.uid, ref?.id, ref?.version],
    queryFn: async () =>
      curriculumSchema.parse(
        await api<Curriculum>(`/curricula/${ref!.id}/versions/${ref!.version}`),
      ),
    enabled: !!ref,
  });
}
export function localDate(timeZone: string) {
  const p = new Intl.DateTimeFormat('en', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  return ['year', 'month', 'day'].map((t) => p.find((v) => v.type === t)!.value).join('-');
}
export const shiftDate = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
