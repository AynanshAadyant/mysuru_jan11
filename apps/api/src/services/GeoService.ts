import { ORIGIN_CITY_COORDS } from '@mysuru/shared';

export interface ResolvedCoordinates {
  lat: number | null;
  lng: number | null;
}

/**
 * Resolves origin city names into latitude/longitude coordinates using the shared lookup table.
 */
export class GeoService {
  /**
   * Looks up coordinates for a given origin city name (case-insensitive fallback).
   *
   * @param originCity Origin city display name
   * @returns Coordinates `{ lat, lng }` or `{ lat: null, lng: null }` if unknown
   */
  public resolveOriginCoords(originCity: string): ResolvedCoordinates {
    const exact = ORIGIN_CITY_COORDS[originCity];
    if (exact) {
      return { lat: exact.lat, lng: exact.lng };
    }

    const normalized = originCity.trim().toLowerCase();
    for (const [city, coords] of Object.entries(ORIGIN_CITY_COORDS)) {
      if (city.toLowerCase() === normalized) {
        return { lat: coords.lat, lng: coords.lng };
      }
    }

    return { lat: null, lng: null };
  }
}
