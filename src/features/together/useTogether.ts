import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { disconnectPartner, getInviteCode, getMatches, getPartner, joinPartner } from '@/services/partner';
import { useAccount } from '@/store/account';

export const togetherKeys = {
  partner: (userId: string | null) => ['together', 'partner', userId] as const,
  invite: (userId: string | null) => ['together', 'invite', userId] as const,
  matches: (userId: string | null) => ['together', 'matches', userId] as const,
};

export function usePartner() {
  const userId = useAccount((s) => s.userId);
  return useQuery({
    queryKey: togetherKeys.partner(userId),
    queryFn: getPartner,
    enabled: Boolean(userId),
    staleTime: 30 * 1000,
  });
}

export function useInviteCode(enabled: boolean) {
  const userId = useAccount((s) => s.userId);
  return useQuery({
    queryKey: togetherKeys.invite(userId),
    queryFn: getInviteCode,
    enabled: Boolean(userId) && enabled,
    staleTime: 60 * 60 * 1000,
  });
}

export function useMatches(enabled: boolean) {
  const userId = useAccount((s) => s.userId);
  return useQuery({
    queryKey: togetherKeys.matches(userId),
    queryFn: getMatches,
    enabled: Boolean(userId) && enabled,
    staleTime: 15 * 1000,
    // Pick up the partner's new likes while the screen is open.
    refetchInterval: 60 * 1000,
  });
}

export function useJoinPartner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: joinPartner,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['together'] }),
  });
}

export function useDisconnectPartner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: disconnectPartner,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['together'] }),
  });
}
