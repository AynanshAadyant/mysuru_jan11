import {
  BLR_AIRPORT_COORDS,
  INDIA_OVERVIEW_CENTER,
  INDIA_OVERVIEW_ZOOM,
  INFOSYS_CAMPUS_COORDS,
  MYSURU_JUNCTION_COORDS,
  type TravelerFeedItem,
} from '@mysuru/shared';
import L from 'leaflet';
import { Compass, Plus, Users } from 'lucide-react';
import { useEffect } from 'react';
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';

const campusIcon = L.divIcon({
  className: 'mysuru-campus-pin',
  html: `<div style="width:16px;height:16px;border-radius:9999px;background:#22C55E;border:2px solid #0E1117;box-shadow:0 0 12px rgba(34,197,94,0.8);"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function createOriginIcon(emoji: string) {
  return L.divIcon({
    className: 'mysuru-origin-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:#161B24;border:2px solid #FFFC00;display:flex;align-items:center;justify-content:center;font-size:14px;">${emoji}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function getCityHub(arrivalCity: string | null): [number, number] {
  if (arrivalCity && arrivalCity.toUpperCase().includes('BLR')) {
    return [BLR_AIRPORT_COORDS.lat, BLR_AIRPORT_COORDS.lng];
  }
  return [MYSURU_JUNCTION_COORDS.lat, MYSURU_JUNCTION_COORDS.lng];
}

function MapCameraController({ selectedTraveler }: { selectedTraveler: TravelerFeedItem | null }) {
  const map = useMap();

  useEffect(() => {
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
    const paddingTopLeft: [number, number] = isDesktop ? [440, 48] : [45, 45];
    const paddingBottomRight: [number, number] = [45, 45];

    if (!selectedTraveler) {
      map.flyTo([INDIA_OVERVIEW_CENTER.lat, INDIA_OVERVIEW_CENTER.lng], INDIA_OVERVIEW_ZOOM, {
        duration: 0.8,
      });
      return;
    }

    const campus: [number, number] = [INFOSYS_CAMPUS_COORDS.lat, INFOSYS_CAMPUS_COORDS.lng];
    const origin: [number, number] =
      selectedTraveler.origin_lat != null && selectedTraveler.origin_lng != null
        ? [selectedTraveler.origin_lat, selectedTraveler.origin_lng]
        : [INDIA_OVERVIEW_CENTER.lat, INDIA_OVERVIEW_CENTER.lng];

    switch (selectedTraveler.status) {
      case 'ON_CAMPUS': {
        map.flyTo(campus, 15, { duration: 0.9 });
        break;
      }
      case 'EN_ROUTE_CAMPUS': {
        const midpoint: [number, number] = [
          (MYSURU_JUNCTION_COORDS.lat + INFOSYS_CAMPUS_COORDS.lat) / 2,
          (MYSURU_JUNCTION_COORDS.lng + INFOSYS_CAMPUS_COORDS.lng) / 2,
        ];
        map.flyTo(midpoint, 13, { duration: 0.9 });
        break;
      }
      case 'REACHED_CITY': {
        const hub = getCityHub(selectedTraveler.arrival_city);
        map.fitBounds([hub, campus], {
          paddingTopLeft: isDesktop ? [440, 55] : [55, 55],
          paddingBottomRight: [55, 55],
        });
        break;
      }
      case 'PLANNING':
      case 'BOARDING':
      case 'IN_TRANSIT':
      default: {
        map.fitBounds([origin, campus], {
          paddingTopLeft,
          paddingBottomRight,
        });
        break;
      }
    }
  }, [map, selectedTraveler]);

  return null;
}

export interface MapCanvasProps {
  travelers: TravelerFeedItem[];
  totalCount: number;
  selectedTraveler: TravelerFeedItem | null;
  hasSession: boolean;
  onResetCamera: () => void;
  onOpenOnboarding: () => void;
  onOpenDirectory: () => void;
}

/**
 * Full-bleed dark Leaflet map canvas with auto-zoom state machine, route polylines,
 * floating Snapchat-style top pill bar, and camera context badge.
 */
export function MapCanvas({
  travelers,
  totalCount,
  selectedTraveler,
  hasSession,
  onResetCamera,
  onOpenOnboarding,
  onOpenDirectory,
}: MapCanvasProps) {
  const campusPos: [number, number] = [INFOSYS_CAMPUS_COORDS.lat, INFOSYS_CAMPUS_COORDS.lng];

  const routePositions: [number, number][] | null = (() => {
    if (!selectedTraveler) return null;
    if (selectedTraveler.status === 'ON_CAMPUS') return null;
    if (
      selectedTraveler.status === 'REACHED_CITY' ||
      selectedTraveler.status === 'EN_ROUTE_CAMPUS'
    ) {
      return [getCityHub(selectedTraveler.arrival_city), campusPos];
    }
    if (selectedTraveler.origin_lat != null && selectedTraveler.origin_lng != null) {
      return [[selectedTraveler.origin_lat, selectedTraveler.origin_lng], campusPos];
    }
    return null;
  })();

  const isBlueCorridor =
    selectedTraveler?.status === 'REACHED_CITY' ||
    selectedTraveler?.status === 'EN_ROUTE_CAMPUS';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#131820]">
      <MapContainer
        center={[INDIA_OVERVIEW_CENTER.lat, INDIA_OVERVIEW_CENTER.lng]}
        zoom={INDIA_OVERVIEW_ZOOM}
        zoomControl={false}
        attributionControl={false}
        className="h-full w-full z-0"
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          subdomains={['a', 'b', 'c', 'd']}
        />
        <MapCameraController selectedTraveler={selectedTraveler} />

        {/* Campus Marker */}
        {selectedTraveler?.status === 'ON_CAMPUS' ? (
          <CircleMarker
            center={campusPos}
            radius={14}
            pathOptions={{ color: '#22C55E', fillColor: '#22C55E', fillOpacity: 0.45 }}
          >
            <Popup>
              <div className="text-xs font-semibold text-neutral-900">
                {selectedTraveler.avatar_emoji} Arrived at Infosys Campus!
              </div>
            </Popup>
          </CircleMarker>
        ) : (
          <Marker position={campusPos} icon={campusIcon}>
            <Popup>
              <div className="text-xs font-medium text-neutral-900">
                Infosys Mysuru Campus (Hebbal)
              </div>
            </Popup>
          </Marker>
        )}

        {/* Selected Origin Marker */}
        {selectedTraveler &&
          selectedTraveler.origin_lat != null &&
          selectedTraveler.origin_lng != null &&
          selectedTraveler.status !== 'ON_CAMPUS' && (
            <Marker
              position={[selectedTraveler.origin_lat, selectedTraveler.origin_lng]}
              icon={createOriginIcon(selectedTraveler.avatar_emoji)}
            >
              <Popup>
                <div className="text-xs font-medium text-neutral-900">
                  {selectedTraveler.name} · {selectedTraveler.origin_city}
                </div>
              </Popup>
            </Marker>
          )}

        {/* Route Polyline */}
        {routePositions && (
          <Polyline
            positions={routePositions}
            pathOptions={{
              color: isBlueCorridor ? '#3B82F6' : '#FFFC00',
              weight: 3,
              dashArray: '6 8',
              opacity: 0.85,
            }}
          />
        )}
      </MapContainer>

      {/* Top Floating Pill Bar */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-[400] flex items-center justify-between gap-2 md:left-[440px]">
        <button
          type="button"
          onClick={onResetCamera}
          className="pointer-events-auto flex h-9 items-center gap-2 rounded-full border border-white/10 bg-[#161B24]/95 px-3.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition hover:border-white/25"
        >
          <span className="h-2 w-2 rounded-full bg-[#22C55E] shadow-[0_0_8px_#22C55E]" />
          <span>Infosys Mysuru · Jan 11</span>
          <span className="tabular-nums text-white/60">({totalCount})</span>
        </button>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenDirectory}
            className="flex h-9 items-center gap-1.5 rounded-full border border-white/10 bg-[#161B24]/95 px-3 text-xs font-medium text-white shadow-lg backdrop-blur-md transition hover:border-white/25"
          >
            <Users className="h-3.5 w-3.5 text-[#FFFC00]" />
            <span>All Peers</span>
          </button>

          {!hasSession && (
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="flex h-9 items-center gap-1 rounded-full bg-[#FFFC00] px-3.5 text-xs font-bold text-black shadow-lg transition hover:brightness-95"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add My Status</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom-Left Camera Context Label */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] md:left-[440px]">
        <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-[#161B24]/90 px-3 py-1.5 text-[11px] font-medium text-white/80 backdrop-blur-md">
          <Compass className="h-3.5 w-3.5 text-[#FFFC00]" />
          <span>
            {selectedTraveler
              ? `${selectedTraveler.avatar_emoji} ${selectedTraveler.name} · ${selectedTraveler.status.replace(/_/g, ' ')}`
              : `India Overview → Mysuru (${travelers.length} shown)`}
          </span>
        </div>
      </div>
    </div>
  );
}
