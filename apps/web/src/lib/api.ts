import type {
  ApiErrorResponse,
  CreateTravelerInput,
  CreateUpdateInput,
  FriendToggleResponse,
  MeResponse,
  PatchTravelerInput,
  TravelStatus,
  TravelersResponse,
  UpdatesResponse,
} from '@mysuru/shared';

/**
 * Typed client error wrapping `ApiErrorResponse` from the backend.
 */
export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fieldErrors?: Record<string, string>;

  /**
   * Creates an ApiClientError from an HTTP status and parsed error envelope.
   *
   * @param status HTTP status code
   * @param payload Parsed `ApiErrorResponse`
   */
  constructor(status: number, payload: ApiErrorResponse) {
    super(payload.error.message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = payload.error.code;
    this.fieldErrors = payload.error.fieldErrors;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const parsed = (await res.json().catch(() => null)) as ApiErrorResponse | null;
    if (parsed?.error) {
      throw new ApiClientError(res.status, parsed);
    }
    throw new ApiClientError(res.status, {
      error: { code: 'INTERNAL_ERROR', message: `Request failed with status ${res.status}` },
    });
  }

  return res.json() as Promise<T>;
}

export interface TravelersQueryParams {
  origin?: string;
  college?: string;
  status?: TravelStatus;
  q?: string;
  friends_only?: boolean;
  limit?: number;
  offset?: number;
}

/**
 * Fetches the authenticated user's profile and friend IDs (`GET /api/me`).
 * Returns `null` when unauthenticated (`401`).
 */
export async function fetchMe(): Promise<MeResponse | null> {
  try {
    return await requestJson<MeResponse>('/api/me');
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 401) {
      return null;
    }
    throw err;
  }
}

/**
 * Fetches the paginated, friend-sorted public traveler feed (`GET /api/travelers`).
 */
export function fetchTravelers(params: TravelersQueryParams = {}): Promise<TravelersResponse> {
  const search = new URLSearchParams();
  if (params.origin) search.set('origin', params.origin);
  if (params.college) search.set('college', params.college);
  if (params.status) search.set('status', params.status);
  if (params.q) search.set('q', params.q);
  if (params.friends_only) search.set('friends_only', 'true');
  if (params.limit !== undefined) search.set('limit', String(params.limit));
  if (params.offset !== undefined) search.set('offset', String(params.offset));
  const qs = search.toString();
  return requestJson<TravelersResponse>(`/api/travelers${qs ? `?${qs}` : ''}`);
}

/**
 * Creates a traveler profile and sets the `HttpOnly` `mysuru_sid` cookie (`POST /api/travelers`).
 */
export function createTraveler(payload: CreateTravelerInput): Promise<MeResponse> {
  return requestJson<MeResponse>('/api/travelers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Partially updates the authenticated traveler's profile, timeline, live state, or contacts.
 */
export function patchMe(payload: PatchTravelerInput): Promise<MeResponse> {
  return requestJson<MeResponse>('/api/travelers/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

/**
 * Deletes the authenticated traveler's status and clears the `mysuru_sid` cookie.
 */
export function deleteMe(): Promise<{ ok: true }> {
  return requestJson<{ ok: true }>('/api/travelers/me', {
    method: 'DELETE',
  });
}

/**
 * Adds a peer to the authenticated user's friends (`POST /api/friends/:friendId`).
 */
export function addFriend(friendId: string): Promise<FriendToggleResponse> {
  return requestJson<FriendToggleResponse>(`/api/friends/${encodeURIComponent(friendId)}`, {
    method: 'POST',
  });
}

/**
 * Removes a peer from the authenticated user's friends (`DELETE /api/friends/:friendId`).
 */
export function removeFriend(friendId: string): Promise<FriendToggleResponse> {
  return requestJson<FriendToggleResponse>(`/api/friends/${encodeURIComponent(friendId)}`, {
    method: 'DELETE',
  });
}

/**
 * Fetches recent cohort status updates (`GET /api/updates`).
 */
export function fetchUpdates(): Promise<UpdatesResponse> {
  return requestJson<UpdatesResponse>('/api/updates');
}

/**
 * Posts a short cohort status update (`POST /api/updates`).
 */
export function createUpdate(payload: CreateUpdateInput): Promise<{ ok: true }> {
  return requestJson<{ ok: true }>('/api/updates', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
