/**
 * Reference coordinates and origin city lookup table for Infosys Mysuru travel mapping.
 */

export interface Coordinates {
  lat: number;
  lng: number;
}

export const INFOSYS_CAMPUS_COORDS: Coordinates = { lat: 12.3578, lng: 76.5925 };
export const MYSURU_JUNCTION_COORDS: Coordinates = { lat: 12.2958, lng: 76.6394 };
export const BLR_AIRPORT_COORDS: Coordinates = { lat: 13.1986, lng: 77.7066 };
export const INDIA_OVERVIEW_CENTER: Coordinates = { lat: 20.5937, lng: 78.9629 };
export const INDIA_OVERVIEW_ZOOM = 4;

/**
 * Canonical origin city coordinates from `docs/map_and_geo_spec.md`.
 */
export const ORIGIN_CITY_COORDS: Record<string, Coordinates> = {
  'Delhi / NCR': { lat: 28.6139, lng: 77.209 },
  Noida: { lat: 28.5355, lng: 77.391 },
  Gurugram: { lat: 28.4595, lng: 77.0266 },
  Jamshedpur: { lat: 22.8046, lng: 86.2029 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Kolkata: { lat: 22.5726, lng: 88.3639 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
};

export const ORIGIN_CITIES = Object.keys(ORIGIN_CITY_COORDS);
