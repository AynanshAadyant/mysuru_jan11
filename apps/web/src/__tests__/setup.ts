import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import React from 'react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
});

// Mock react-leaflet for jsdom unit tests
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) =>
    React.createElement('div', { 'data-testid': 'leaflet-map' }, children),
  TileLayer: () => null,
  Marker: ({ children }: { children?: React.ReactNode }) =>
    React.createElement('div', null, children),
  Popup: ({ children }: { children?: React.ReactNode }) =>
    React.createElement('div', null, children),
  Polyline: () => null,
  CircleMarker: ({ children }: { children?: React.ReactNode }) =>
    React.createElement('div', null, children),
  useMap: () => ({
    fitBounds: vi.fn(),
    flyTo: vi.fn(),
    setView: vi.fn(),
  }),
}));
