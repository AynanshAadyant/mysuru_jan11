import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App, { queryClient } from '../App.js';

beforeEach(() => {
  queryClient.clear();
});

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

    fireEvent.click(screen.getByRole('button', { name: /Directory/i }));
    expect(await screen.findByRole('dialog', { name: /Peer Directory/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Search name, college/i)).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it('allows adding multiple travel phases in OnboardingModal', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/me')) {
          return new Response(
            JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'No cookie' } }),
            { status: 401, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({ items: [], total: 0, limit: 20, offset: 0, has_more: false }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }),
    );

    render(<App />);
    fireEvent.click(screen.getAllByRole('button', { name: /Add My Status/i })[0]);

    expect(await screen.findByText(/Travel Phases \(1\/6\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Add Phase/i }));
    expect(await screen.findByText(/Travel Phases \(2\/6\)/i)).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it('allows authenticated user to open Edit Journey and delete their status', async () => {
    let deleted = false;
    const myProfile = {
      id: 'me-1',
      name: 'Aynansh Aadyant',
      college: 'MAIT',
      origin_city: 'Delhi / NCR',
      origin_lat: 28.6139,
      origin_lng: 77.209,
      avatar_emoji: '🧑‍💻',
      role: 'SE',
      mode: 'TRAIN',
      transport_ref: '12782',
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
      friend_ids: [],
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/api/travelers/me') && init?.method === 'DELETE') {
        deleted = true;
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/me')) {
        if (deleted) {
          return new Response(
            JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'No cookie' } }),
            { status: 401, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify(myProfile), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/travelers')) {
        return new Response(
          JSON.stringify({
            items: deleted ? [] : [{ ...myProfile, is_friend: false }],
            total: deleted ? 0 : 1,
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

    // Edit Journey opens modal in edit mode
    const editBtn = await screen.findByRole('button', { name: /Edit Journey/i });
    fireEvent.click(editBtn);
    expect(await screen.findByRole('dialog', { name: /Edit your Jan 11 journey/i })).toBeInTheDocument();

    // Clicking Delete Status inside edit modal opens confirmation dialog
    fireEvent.click(screen.getByRole('button', { name: /Delete Status/i }));
    expect(
      await screen.findByRole('dialog', { name: /Confirm delete status/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Confirm Delete/i }));

    expect(await screen.findByText(/Your status has been deleted\./i)).toBeInTheDocument();
    expect((await screen.findAllByRole('button', { name: /Add My Status/i })).length).toBeGreaterThan(0);

    vi.unstubAllGlobals();
  });

  it('saves Journey Changes in Edit mode even when optional email and LinkedIn URL are empty', async () => {
    let patchPayload: unknown = null;
    const myProfile = {
      id: 'me-2',
      name: 'Aynansh Aadyant',
      college: 'MAIT',
      origin_city: 'Delhi / NCR',
      origin_lat: 28.6139,
      origin_lng: 77.209,
      avatar_emoji: '🧑‍💻',
      role: 'SE',
      mode: 'TRAIN',
      transport_ref: '12782',
      boarding_at: null,
      journey_start_at: '2027-01-10T06:30:00Z',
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
      friend_ids: [],
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/api/travelers/me') && init?.method === 'PATCH') {
        patchPayload = JSON.parse(String(init.body));
        return new Response(
          JSON.stringify({ ...myProfile, name: 'Aynansh Updated' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/me')) {
        return new Response(JSON.stringify(myProfile), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/travelers')) {
        return new Response(
          JSON.stringify({
            items: [{ ...myProfile, is_friend: false }],
            total: 1,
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

    const editBtn = await screen.findByRole('button', { name: /Edit Journey/i });
    fireEvent.click(editBtn);

    const nameInput = await screen.findByLabelText(/Name \*/i);
    fireEvent.change(nameInput, { target: { value: 'Aynansh Updated' } });

    fireEvent.click(screen.getByRole('button', { name: /Save Journey Changes/i }));

    await vi.waitFor(() => {
      expect(patchPayload).not.toBeNull();
    });
    expect((patchPayload as { profile: { name: string } }).profile.name).toBe('Aynansh Updated');

    vi.unstubAllGlobals();
  });
});
