import type { TravelStatus, TravelerFeedItem } from '@mysuru/shared';
import {
  ChevronDown,
  ChevronUp,
  Contact,
  ExternalLink,
  Mail,
  Phone,
  Star,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { DottedJourneyTrack } from './DottedJourneyTrack.js';

export interface JourneyToastCardProps {
  traveler: TravelerFeedItem;
  isSelected: boolean;
  isMe: boolean;
  onSelect: (traveler: TravelerFeedItem) => void;
  onToggleFriend: (traveler: TravelerFeedItem) => void;
}

const STATUS_BADGE_COLORS: Record<TravelStatus, string> = {
  PLANNING: 'bg-white/10 text-white/75',
  BOARDING: 'bg-amber-500/20 text-amber-300',
  IN_TRANSIT: 'bg-[#FFFC00]/15 text-[#FFFC00]',
  REACHED_CITY: 'bg-[#3B82F6]/20 text-blue-300',
  EN_ROUTE_CAMPUS: 'bg-[#3B82F6]/25 text-blue-200',
  ON_CAMPUS: 'bg-[#22C55E]/20 text-[#22C55E]',
};

/**
 * Snapchat-style Journey Toast Card displaying peer status, dotted journey track,
 * friend toggle, inline expanded details, and a gated `Show Contacts` toggle.
 */
export function JourneyToastCard({
  traveler,
  isSelected,
  isMe,
  onSelect,
  onToggleFriend,
}: JourneyToastCardProps) {
  const [contactsOpen, setContactsOpen] = useState(false);

  const { contacts } = traveler;
  const hasAnyContact = Boolean(
    contacts.phone ||
      contacts.email ||
      contacts.linkedin_url ||
      contacts.instagram_handle ||
      contacts.telegram_handle,
  );

  return (
    <article
      onClick={() => onSelect(traveler)}
      className={`w-full cursor-pointer rounded-2xl border p-3 text-left transition-all ${
        traveler.is_friend
          ? 'border-white/12 border-l-[3px] border-l-[#FFFC00] bg-[#161B24]/95'
          : 'border-white/10 bg-[#161B24]/95'
      } ${isSelected ? 'ring-1 ring-[#FFFC00]/70 shadow-lg' : 'hover:border-white/20'}`}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#0E1117] text-lg">
            {traveler.avatar_emoji}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-white">{traveler.name}</span>
              {traveler.is_friend && (
                <Star className="h-3.5 w-3.5 shrink-0 fill-[#FFFC00] text-[#FFFC00]" />
              )}
              {isMe && (
                <span className="rounded bg-[#FFFC00]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#FFFC00]">
                  YOU
                </span>
              )}
            </div>
            <p className="truncate text-xs text-white/55">
              {traveler.college ? `${traveler.college} · ` : ''}
              {traveler.origin_city}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ${
              STATUS_BADGE_COLORS[traveler.status]
            }`}
          >
            {traveler.status.replace(/_/g, ' ')}
          </span>

          {!isMe && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFriend(traveler);
              }}
              aria-label={traveler.is_friend ? `Remove ${traveler.name} from friends` : `Add ${traveler.name} as friend`}
              className={`flex h-9 items-center gap-1 rounded-full px-2.5 text-xs font-semibold transition ${
                traveler.is_friend
                  ? 'border border-[#FFFC00]/40 bg-[#FFFC00]/15 text-[#FFFC00]'
                  : 'border border-white/15 bg-white/5 text-white hover:border-white/30'
              }`}
            >
              {traveler.is_friend ? (
                <>
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Friend</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>+ Add</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Dotted Journey Track */}
      <DottedJourneyTrack
        avatarEmoji={traveler.avatar_emoji}
        originCity={traveler.origin_city}
        mode={traveler.mode}
        transportRef={traveler.transport_ref}
        boardingAt={traveler.boarding_at}
        arrivalCity={traveler.arrival_city}
        arrivalAt={traveler.arrival_at}
        campusEta={traveler.campus_eta}
        status={traveler.status}
        progress={traveler.progress}
      />

      {/* Expanded Inline Details */}
      {isSelected && (
        <div
          className="mt-3 space-y-2.5 border-t border-white/10 pt-2.5 text-xs"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="grid grid-cols-2 gap-2 text-white/80">
            <div>
              <span className="block text-[10px] uppercase text-white/45">Transport</span>
              <span className="font-medium tabular-nums">
                {traveler.mode}
                {traveler.transport_ref ? ` · ${traveler.transport_ref}` : ''}
              </span>
            </div>
            <div>
              <span className="block text-[10px] uppercase text-white/45">Campus ETA</span>
              <span className="font-medium tabular-nums">
                {traveler.campus_eta
                  ? new Date(traveler.campus_eta).toLocaleString('en-IN', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'TBD'}
              </span>
            </div>
          </div>

          {traveler.location_note && (
            <p className="rounded-lg bg-white/5 px-2.5 py-1.5 text-white/85">
              “{traveler.location_note}”
            </p>
          )}

          {traveler.free_to_meet && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#22C55E]/15 px-2 py-0.5 text-[11px] font-medium text-[#22C55E]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
              Free to meet
            </span>
          )}

          {/* Gated Show Contacts Button */}
          <div>
            <button
              type="button"
              onClick={() => setContactsOpen((prev) => !prev)}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-white transition hover:border-white/30"
            >
              <Contact className="h-3.5 w-3.5 text-[#FFFC00]" />
              <span>{contactsOpen ? 'Hide Contacts' : 'Show Contacts'}</span>
              {contactsOpen ? (
                <ChevronUp className="h-3.5 w-3.5 text-white/60" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-white/60" />
              )}
            </button>

            {contactsOpen && (
              <div className="mt-2">
                {!hasAnyContact ? (
                  <p className="text-xs italic text-white/50">
                    No contact details shared by this peer.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {contacts.telegram_handle && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-white/90">
                        Telegram: {contacts.telegram_handle}
                      </span>
                    )}
                    {contacts.instagram_handle && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-white/90">
                        IG: {contacts.instagram_handle}
                      </span>
                    )}
                    {contacts.linkedin_url && (
                      <a
                        href={contacts.linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-blue-400/30 bg-blue-500/10 px-2.5 py-1 text-[11px] text-blue-300 hover:bg-blue-500/20"
                      >
                        LinkedIn <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {contacts.phone && (
                      <a
                        href={`tel:${contacts.phone}`}
                        className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-white/90"
                      >
                        <Phone className="h-3 w-3" /> {contacts.phone}
                      </a>
                    )}
                    {contacts.email && (
                      <a
                        href={`mailto:${contacts.email}`}
                        className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-white/90"
                      >
                        <Mail className="h-3 w-3" /> {contacts.email}
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
