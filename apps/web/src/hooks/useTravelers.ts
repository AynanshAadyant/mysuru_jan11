import type {
  CreateTravelerInput,
  PatchTravelerInput,
  TravelerFeedItem,
  TravelersResponse,
} from '@mysuru/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ApiClientError,
  addFriend,
  createTraveler,
  deleteMe,
  fetchMe,
  fetchTravelers,
  patchMe,
  removeFriend,
  type TravelersQueryParams,
} from '../lib/api.js';

/**
 * Queries the current authenticated user's profile (`GET /api/me`).
 */
export function useMeQuery() {
  return useQuery({
    queryKey: ['me'],
    queryFn: fetchMe,
    staleTime: 60_000,
    retry: false,
  });
}

/**
 * Queries the public traveler feed with optional filters and pagination (`GET /api/travelers`).
 */
export function useTravelersQuery(params: TravelersQueryParams = { limit: 10, offset: 0 }) {
  return useQuery({
    queryKey: ['travelers', params],
    queryFn: () => fetchTravelers(params),
    refetchInterval: 45_000,
  });
}

/**
 * Mutation to create a traveler profile and set the `mysuru_sid` cookie.
 */
export function useCreateTravelerMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTravelerInput) => createTraveler(payload),
    onSuccess: (me) => {
      qc.setQueryData(['me'], me);
      qc.invalidateQueries({ queryKey: ['travelers'] });
    },
    onError: (err) => {
      if (err instanceof ApiClientError && err.status === 409) {
        qc.invalidateQueries({ queryKey: ['me'] });
        qc.invalidateQueries({ queryKey: ['travelers'] });
      }
    },
  });
}

/**
 * Mutation to partially update the authenticated user's status or timeline.
 */
export function usePatchMeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: PatchTravelerInput) => patchMe(payload),
    onSuccess: (me) => {
      qc.setQueryData(['me'], me);
      qc.invalidateQueries({ queryKey: ['travelers'] });
    },
  });
}

/**
 * Mutation to delete the authenticated user's status/journey and clear the session.
 */
export function useDeleteMeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => deleteMe(),
    onSuccess: () => {
      qc.setQueryData(['me'], null);
      qc.invalidateQueries({ queryKey: ['travelers'] });
    },
  });
}

/**
 * Optimistic friend toggle mutation (`POST /api/friends/:friendId` or `DELETE`)
 * with automatic cache rollback on failure.
 */
export function useToggleFriendMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ friendId, currentlyFriend }: { friendId: string; currentlyFriend: boolean }) =>
      currentlyFriend ? removeFriend(friendId) : addFriend(friendId),
    onMutate: async ({ friendId, currentlyFriend }) => {
      await qc.cancelQueries({ queryKey: ['travelers'] });
      const previous = qc.getQueriesData<TravelersResponse>({ queryKey: ['travelers'] });

      qc.setQueriesData<TravelersResponse>({ queryKey: ['travelers'] }, (old) => {
        if (!old) return old;
        const updated = old.items.map((item: TravelerFeedItem) =>
          item.id === friendId ? { ...item, is_friend: !currentlyFriend } : item,
        );
        updated.sort((a, b) => Number(b.is_friend) - Number(a.is_friend));
        return { ...old, items: updated };
      });

      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        for (const [key, data] of context.previous) {
          qc.setQueryData(key, data);
        }
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['travelers'] });
      qc.invalidateQueries({ queryKey: ['me'] });
    },
  });
}
