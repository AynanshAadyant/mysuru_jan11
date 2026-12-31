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
  journey_start_at: '2027-01-09T05:10:00+05:30',
  arrival_city: 'MYS',
  arrival_at: '2027-01-11T02:30:00+05:30',
  campus_eta: '2027-01-11T07:00:00+05:30',
  collab_from: '2027-01-10T10:00:00+05:30',
  collab_to: '2027-01-10T14:00:00+05:30',
  status: 'IN_TRANSIT',
  progress: 50,
  total_hours: 8,
  elapsed_hours: 4,
  phases: [
    {
      id: 'p-1',
      phase_order: 1,
      from_location: 'Delhi',
      to_location: 'Bengaluru',
      mode: 'FLIGHT',
      transport_ref: '6E-2142',
      start_at: '2027-01-10T06:00:00Z',
      end_at: '2027-01-10T09:00:00Z',
      collab_note: 'Landing T2',
      duration_hours: 3,
      elapsed_hours: 3,
      progress: 100,
      state: 'COMPLETED',
    },
    {
      id: 'p-2',
      phase_order: 2,
      from_location: 'Bengaluru',
      to_location: 'Mysuru',
      mode: 'BUS',
      transport_ref: 'KSRTC',
      start_at: '2027-01-10T10:00:00Z',
      end_at: '2027-01-10T14:00:00Z',
      collab_note: null,
      duration_hours: 4,
      elapsed_hours: 1,
      progress: 25,
      state: 'ACTIVE',
    },
  ],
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

  it('renders phase-wise itinerary and hourly progress', () => {
    render(
      <JourneyToastCard
        traveler={baseTraveler}
        isSelected={true}
        isMe={false}
        onSelect={vi.fn()}
        onToggleFriend={vi.fn()}
      />,
    );

    expect(screen.getByText(/4\.0h \/ 8\.0h · 50%/i)).toBeInTheDocument();
    expect(screen.getByText(/Phase 1: Delhi → Bengaluru/i)).toBeInTheDocument();
    expect(screen.getByText(/Phase 2: Bengaluru → Mysuru/i)).toBeInTheDocument();
  });

  it('renders Edit and Delete buttons when isMe is true and stops propagation', () => {
    const onSelect = vi.fn();
    const onEditMe = vi.fn();
    const onDeleteMe = vi.fn();

    render(
      <JourneyToastCard
        traveler={baseTraveler}
        isSelected={false}
        isMe={true}
        onSelect={onSelect}
        onToggleFriend={vi.fn()}
        onEditMe={onEditMe}
        onDeleteMe={onDeleteMe}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Edit my status/i }));
    expect(onEditMe).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Delete my status/i }));
    expect(onDeleteMe).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('shows current stage and an arrow button to toggle full journey', () => {
    const onSelect = vi.fn();

    render(
      <JourneyToastCard
        traveler={baseTraveler}
        isSelected={false}
        isMe={false}
        onSelect={onSelect}
        onToggleFriend={vi.fn()}
      />,
    );

    expect(screen.getByText(/Bengaluru → Mysuru/i)).toBeInTheDocument();
    const arrowBtn = screen.getByRole('button', { name: /Show full journey/i });
    fireEvent.click(arrowBtn);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});
