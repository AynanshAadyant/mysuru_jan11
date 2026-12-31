import {
  STATUS_PROGRESS_MAP,
  computeJourneyProgress,
  type RawTravelPhase,
  type TravelMode,
  type TravelStatus,
  type TravelerFeedItem,
  type TravelerProfileCard,
} from '@mysuru/shared';

export interface JoinedTravelerRow {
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
  location_note: string | null;
  free_to_meet: number | boolean;
  status_updated_at: string;
  phone: string | null;
  email: string | null;
  linkedin_url: string | null;
  instagram_handle: string | null;
  telegram_handle: string | null;
  is_friend?: number | boolean;
  phases?: RawTravelPhase[];
}

/**
 * Handles status-to-progress mapping and row-to-API-contract transformations for traveler feeds.
 */
export class FeedSortService {
  /**
   * Maps a `TravelStatus` value to its canonical 0–100 progress percentage.
   *
   * @param status Current travel status
   * @returns Progress percentage (5–100)
   */
  public getProgressForStatus(status: TravelStatus): number {
    return STATUS_PROGRESS_MAP[status] ?? 5;
  }

  /**
   * Transforms a joined database row into a `TravelerProfileCard` matching `docs/api_contract.md`.
   *
   * @param row Joined SQL row from `DatabaseService`
   * @returns Normalized `TravelerProfileCard`
   */
  public toProfileCard(row: JoinedTravelerRow): TravelerProfileCard {
    const computed = computeJourneyProgress(row.phases ?? [], row.status);
    return {
      id: row.id,
      name: row.name,
      college: row.college ?? null,
      origin_city: row.origin_city,
      origin_lat: row.origin_lat ?? null,
      origin_lng: row.origin_lng ?? null,
      avatar_emoji: row.avatar_emoji,
      role: row.role,
      mode: row.mode,
      transport_ref: row.transport_ref ?? null,
      journey_start_at: row.journey_start_at ?? null,
      boarding_at: row.boarding_at ?? null,
      arrival_city: row.arrival_city ?? null,
      arrival_at: row.arrival_at ?? null,
      campus_eta: row.campus_eta ?? null,
      collab_from: row.collab_from ?? null,
      collab_to: row.collab_to ?? null,
      status: row.status,
      progress: computed.progress,
      total_hours: computed.total_hours,
      elapsed_hours: computed.elapsed_hours,
      phases: computed.phases,
      location_note: row.location_note ?? null,
      free_to_meet: Boolean(row.free_to_meet),
      status_updated_at: row.status_updated_at,
      contacts: {
        phone: row.phone ?? null,
        email: row.email ?? null,
        linkedin_url: row.linkedin_url ?? null,
        instagram_handle: row.instagram_handle ?? null,
        telegram_handle: row.telegram_handle ?? null,
      },
    };
  }

  /**
   * Transforms a joined database row into a `TravelerFeedItem` including `is_friend`.
   *
   * @param row Joined SQL row from `DatabaseService`
   * @returns Normalized `TravelerFeedItem`
   */
  public toFeedItem(row: JoinedTravelerRow): TravelerFeedItem {
    return {
      ...this.toProfileCard(row),
      is_friend: Boolean(row.is_friend),
    };
  }
}
