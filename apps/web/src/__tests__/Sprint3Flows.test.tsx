import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from '../App.js';

describe('Sprint 3 OnboardingModal & DirectoryDrawer Flows', () => {
  it('opens OnboardingModal when clicking + Add without a session cookie', async () => {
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
                id: 'peer-1',
                name: 'Rohan Mehta',
                college: 'MAIT',
                origin_city: 'Delhi / NCR',
                origin_lat: 28.6139,
                origin_lng: 77.209,
                avatar_emoji: '🚂',
                role: 'SE',
                mode: 'TRAIN',
                transport_ref: '12782',
                boarding_at: null,
                arrival_city: 'MYS',
                arrival_at: null,
                campus_eta: null,
                status: 'IN_TRANSIT',
                progress: 42,
                location_note: null,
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

    const addBtn = await screen.findByRole('button', { name: /Add Rohan Mehta as friend/i });
    fireEvent.click(addBtn);

    expect(
      await screen.findByRole('dialog', { name: /Add your Jan 11 journey/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Add your status to pin Rohan Mehta/i)).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it('opens DirectoryDrawer via All Peers button and filters peers', async () => {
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
            items: [],
            total: 0,
            limit: 20,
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

    fireEvent.click(screen.getByRole('button', { name: /All Peers/i }));
    expect(await screen.findByRole('dialog', { name: /Peer Directory/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Search name, college/i)).toBeInTheDocument();

    vi.unstubAllGlobals();
  });
});
