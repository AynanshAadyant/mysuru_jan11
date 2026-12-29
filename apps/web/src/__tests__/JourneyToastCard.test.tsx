import type { TravelerFeedItem } from '@mysuru/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { JourneyToastCard } from '../components/JourneyToastCard.js';

const baseTraveler: TravelerFeedItem = {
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
  boarding_at: '2027-01-09T05:10:00+05:30',
  arrival_city: 'MYS',
  arrival_at: '2027-01-11T02:30:00+05:30',
  campus_eta: '2027-01-11T07:00:00+05:30',
  status: 'IN_TRANSIT',
  progress: 42,
  location_note: 'Crossing Bhopal',
  free_to_meet: true,
  status_updated_at: '2027-01-09T18:00:00Z',
  contacts: {
    phone: null,
    email: null,
    linkedin_url: null,
    instagram_handle: null,
    telegram_handle: '@aynansh',
  },
  is_friend: true,
};

describe('Sprint 2 JourneyToastCard & Show Contacts', () => {
  it('hides contacts on initial expand and reveals them on Show Contacts click', () => {
    render(
      <JourneyToastCard
        traveler={baseTraveler}
        isSelected={true}
        isMe={false}
        onSelect={vi.fn()}
        onToggleFriend={vi.fn()}
      />,
    );

    // Contacts are hidden initially
    expect(screen.queryByText(/Telegram: @aynansh/i)).not.toBeInTheDocument();

    // Click Show Contacts
    fireEvent.click(screen.getByRole('button', { name: /Show Contacts/i }));
    expect(screen.getByText(/Telegram: @aynansh/i)).toBeInTheDocument();
  });

  it('shows empty-state message when peer shared no contacts', () => {
    const noContactsTraveler: TravelerFeedItem = {
      ...baseTraveler,
      contacts: {
        phone: null,
        email: null,
        linkedin_url: null,
        instagram_handle: null,
        telegram_handle: null,
      },
    };

    render(
      <JourneyToastCard
        traveler={noContactsTraveler}
        isSelected={true}
        isMe={false}
        onSelect={vi.fn()}
        onToggleFriend={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Show Contacts/i }));
    expect(screen.getByText(/No contact details shared by this peer/i)).toBeInTheDocument();
  });
});
