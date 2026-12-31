import type { z } from 'zod';
import type {
  ContactsSchema,
  CreateTravelerSchema,
  CreateUpdateSchema,
  PatchTravelerSchema,
  TravelMode,
  TravelPhaseInputSchema,
  TravelStatus,
  UpdateTag,
} from './schemas.js';

export type ContactsPayload = NonNullable<z.infer<typeof ContactsSchema>>;
export type TravelPhaseInput = z.infer<typeof TravelPhaseInputSchema>;
export type CreateTravelerInput = z.infer<typeof CreateTravelerSchema>;
export type PatchTravelerInput = z.infer<typeof PatchTravelerSchema>;
export type CreateUpdateInput = z.infer<typeof CreateUpdateSchema>;

export type PhaseState = 'UPCOMING' | 'ACTIVE' | 'COMPLETED';

export interface TravelPhase {
  id: string;
  phase_order: number;
  from_location: string;
  to_location: string;
  mode: TravelMode;
  transport_ref: string | null;
  start_at: string;
  end_at: string;
  collab_note: string | null;
  duration_hours: number;
  elapsed_hours: number;
  progress: number;
  state: PhaseState;
}

export interface TravelerContacts {
  phone: string | null;
  email: string | null;
  linkedin_url: string | null;
  instagram_handle: string | null;
  telegram_handle: string | null;
}

export interface TravelerProfileCard {
  id: string;
  name: string;
  college: string | null;
  origin_city: string;
  origin_lat: number | null;
  origin_lng: number | null;
  avatar_emoji: string;
  role: string;
  mode: TravelMode;
  transport_ref: string | null;
  journey_start_at: string | null;
  boarding_at: string | null;
  arrival_city: string | null;
  arrival_at: string | null;
  campus_eta: string | null;
  collab_from: string | null;
  collab_to: string | null;
  status: TravelStatus;
  progress: number;
  total_hours: number;
  elapsed_hours: number;
  phases: TravelPhase[];
  location_note: string | null;
  free_to_meet: boolean;
  status_updated_at: string;
  contacts: TravelerContacts;
}

export interface TravelerFeedItem extends TravelerProfileCard {
  is_friend: boolean;
}

export interface TravelersResponse {
  items: TravelerFeedItem[];
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
}

export interface MeResponse extends TravelerProfileCard {
  friend_ids: string[];
}

export interface FriendToggleResponse {
  friend_id: string;
  is_friend: boolean;
}

export interface StatusUpdateItem {
  id: string;
  user_id: string;
  name: string;
  avatar_emoji: string;
  status: TravelStatus;
  message: string;
  tag: UpdateTag;
  created_at: string;
}

export interface UpdatesResponse {
  items: StatusUpdateItem[];
}

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

export interface ApiErrorResponse {
  error: {
    code: ErrorCode;
    message: string;
    fieldErrors?: Record<string, string>;
  };
}
