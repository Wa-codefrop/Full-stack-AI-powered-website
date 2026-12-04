import { useQuery } from '@tanstack/react-query';
import type { MemoryMap } from '@competencyprep/contracts';
import { useSession } from '../../lib/session';
import { api } from '../../lib/api';
export function useMemoryMaps() {
  const { user } = useSession();
  return useQuery({
    queryKey: ['memory-maps', user?.uid],
    queryFn: () => api<MemoryMap[]>('/memory-maps'),
  });
}
