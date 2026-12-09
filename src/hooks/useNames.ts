import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { nameRepository } from '@/services';
import type { NameFilters } from '@/types/name';

const PAGE_SIZE = 30;

export const nameKeys = {
  all: ['names'] as const,
  search: (f: NameFilters) => ['names', 'search', f] as const,
  detail: (id: string) => ['names', 'detail', id] as const,
  origins: ['names', 'origins'] as const,
  middles: (g: string) => ['names', 'middles', g] as const,
};

/** Paginated search. Works the same for local and (future) remote repositories. */
export function useNameSearch(filters: NameFilters) {
  return useInfiniteQuery({
    queryKey: nameKeys.search(filters),
    queryFn: ({ pageParam }) => nameRepository.search(filters, pageParam, PAGE_SIZE),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
  });
}

export function useName(id: string | undefined) {
  return useQuery({
    queryKey: nameKeys.detail(id ?? ''),
    queryFn: () => nameRepository.getById(id!),
    enabled: Boolean(id),
  });
}

export function useNamesByIds(ids: string[]) {
  return useQuery({
    queryKey: ['names', 'byIds', ids],
    queryFn: async () => {
      const results = await Promise.all(ids.map((id) => nameRepository.getById(id)));
      return results.filter((n): n is NonNullable<typeof n> => Boolean(n));
    },
  });
}

export function useOrigins() {
  return useQuery({ queryKey: nameKeys.origins, queryFn: () => nameRepository.listOrigins(), staleTime: Infinity });
}

export function useMiddleCandidates(gender: 'boy' | 'girl' | 'neutral' | 'any') {
  return useQuery({
    queryKey: nameKeys.middles(gender),
    queryFn: () => nameRepository.middleNameCandidates(gender),
    staleTime: Infinity,
  });
}
