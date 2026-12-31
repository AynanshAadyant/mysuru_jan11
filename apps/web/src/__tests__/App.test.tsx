import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from '../App.js';

describe('Sprint 1 App Shell', () => {
  it('renders the map shell, top pill bar, and traveler tray from /api/travelers', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/me')) {
        return new Response(
          JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'No cookie' } }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/travelers')) {
        return new Response(
          JSON.stringify({
            items: [
              {
                id: 'u-1',
                name: 'Aynansh Aadyant',
                college: 'MAIT',
                origin_city: 'Delhi / NCR',
                origin_lat: 28.6139,
                origin_lng: 77.209,
                avatar_emoji: '🧑‍💻',
                role: 'SE',
                mode: 'TRAIN',
                transport_ref: '12782 Swarna Jayanti',
                boarding_at: null,
                journey_start_at: null,
                arrival_city: 'MYS',
                arrival_at: null,
                campus_eta: null,
                collab_from: null,
                collab_to: null,
                status: 'IN_TRANSIT',
                progress: 42,
                total_hours: 0,
                elapsed_hours: 0,
                phases: [],
                location_note: 'Crossing Bhopal',
                free_to_meet: false,
                status_updated_at: '2027-01-09T18:00:00Z',
                contacts: {
                  phone: null,
                  email: null,
                  linkedin_url: null,
                  instagram_handle: null,
                  telegram_handle: null,
                },
                is_friend: false,
              },
            ],
            total: 1,
            limit: 10,
            offset: 0,
            has_more: false,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('{}', { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    expect(await screen.findByText(/Infosys Mysore · Jan 11/i)).toBeInTheDocument();
    expect(screen.queryByText(/^v1$/i)).not.toBeInTheDocument();
    expect(await screen.findByText(/1 Peer$/i)).toBeInTheDocument();
    expect(await screen.findByText(/Aynansh Aadyant/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Add My Status/i })).toBeInTheDocument();

    vi.unstubAllGlobals();
  });
});
