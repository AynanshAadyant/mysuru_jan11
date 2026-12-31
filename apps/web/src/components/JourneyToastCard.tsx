import { formatHoursDuration, type TravelStatus, type TravelerFeedItem } from '@mysuru/shared';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Contact,
  ExternalLink,
  Mail,
  Pencil,
  Phone,
  Star,
  Trash2,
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
  onEditMe?: () => void;
  onDeleteMe?: () => void;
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
  onEditMe,
  onDeleteMe,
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

  const activePhase =
    traveler.phases?.find((p) => p.state === 'ACTIVE') ??
    traveler.phases?.find((p) => p.state === 'UPCOMING') ??
    traveler.phases?.[traveler.phases.length - 1] ??
    null;

  return (
    <article
      onClick={() => onSelect(traveler)}
      className={`w-full cursor-pointer rounded-2xl border p-2.5 sm:p-3 text-left transition-all ${
        traveler.is_friend
          ? 'border-white/12 border-l-[3px] border-l-[#FFFC00] bg-[#161B24]/95'
          : 'border-white/10 bg-[#161B24]/95'
      } ${isSelected ? 'ring-1 ring-[#FFFC00]/70 shadow-lg' : 'hover:border-white/20'}`}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <div className="flex h-8 w-8 sm:h-[38px] sm:w-[38px] shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#0E1117] text-base sm:text-lg">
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

        <div className="flex shrink-0 items-center justify-end">
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ${
              STATUS_BADGE_COLORS[traveler.status]
            }`}
          >
            {traveler.status.replace(/_/g, ' ')}
          </span>
        </div>
      </div>

      {/* Mobile Lean Current Stage (collapsed) + Arrow Button to Expand Full Journey */}
      <div className="mt-2 flex items-center justify-between gap-2 sm:hidden">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="truncate font-medium text-white/75">
              {activePhase
                ? `${activePhase.from_location} → ${activePhase.to_location}`
                : traveler.status.replace(/_/g, ' ')}
            </span>
            <span className="shrink-0 tabular-nums font-semibold text-[#FFFC00]">
              {traveler.progress}%
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              style={{ width: `${Math.max(4, Math.min(100, traveler.progress))}%` }}
              className="h-full rounded-full bg-[#FFFC00] transition-all duration-300"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(traveler);
          }}
          aria-label={isSelected ? 'Hide full journey' : 'Show full journey'}
          aria-expanded={isSelected}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/75 transition hover:border-white/30 hover:text-white"
        >
          {isSelected ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {/* Dotted / Phase Journey Track (always on sm+, expanded on mobile) */}
      <div className={isSelected ? 'block' : 'hidden sm:block'}>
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
          totalHours={traveler.total_hours}
          elapsedHours={traveler.elapsed_hours}
          phases={traveler.phases}
        />
      </div>

      {/* Collaboration Timing Pill (compact) */}
      {(traveler.collab_from || traveler.collab_to) && (
        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-blue-400/25 bg-blue-500/10 px-2.5 py-0.5 text-[11px] text-blue-200">
          <Clock className="h-3 w-3 text-blue-300" />
          <span className="tabular-nums">
            Collab:{' '}
            {traveler.collab_from
              ? new Date(traveler.collab_from).toLocaleString('en-IN', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Now'}
            {' → '}
            {traveler.collab_to
              ? new Date(traveler.collab_to).toLocaleString('en-IN', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Open'}
          </span>
        </div>
      )}

      {/* Expanded Inline Details */}
      {isSelected && (
        <div
          className="mt-3 space-y-2.5 border-t border-white/10 pt-2.5 text-xs"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Phase-by-Phase Itinerary */}
          {traveler.phases && traveler.phases.length > 0 && (
            <div className="space-y-1.5">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-white/45">
                Phase-Wise Itinerary ({traveler.elapsed_hours.toFixed(1)}h /{' '}
                {traveler.total_hours.toFixed(1)}h)
              </span>
              {traveler.phases.map((phase) => (
                <div
                  key={phase.id}
                  className="rounded-xl border border-white/10 bg-[#0E1117]/70 p-2 text-[11px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">
                      Phase {phase.phase_order}: {phase.from_location} → {phase.to_location}
                    </span>
                    <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-[#FFFC00] tabular-nums">
                      {phase.mode}
                      {phase.transport_ref ? ` · ${phase.transport_ref}` : ''}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-white/65 tabular-nums">
                    <span>
                      {new Date(phase.start_at).toLocaleString('en-IN', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      →{' '}
                      {new Date(phase.end_at).toLocaleString('en-IN', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <span>
                      {formatHoursDuration(phase.duration_hours)} · {phase.progress}%
                    </span>
                  </div>
                  {phase.collab_note && (
                    <p className="mt-1 text-blue-200/90">“{phase.collab_note}”</p>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 text-white/80">
            <div>
              <span className="block text-[10px] uppercase text-white/45">Journey Start</span>
              <span className="font-medium tabular-nums">
                {traveler.journey_start_at || traveler.boarding_at
                  ? new Date(traveler.journey_start_at || traveler.boarding_at!).toLocaleString(
                      'en-IN',
                      {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      },
                    )
                  : `${traveler.mode}${traveler.transport_ref ? ` · ${traveler.transport_ref}` : ''}`}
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

      {/* Bottom Action Bar (Edit/Delete for self, + Add / Friend for peers) */}
      <div className="mt-2.5 flex items-center justify-end gap-1.5 border-t border-white/10 pt-2">
        {isMe ? (
          <>
            {onEditMe && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEditMe();
                }}
                aria-label="Edit my status"
                className="inline-flex h-8 items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white transition hover:border-white/30"
              >
                <Pencil className="h-3.5 w-3.5 text-[#FFFC00]" />
                <span>Edit</span>
              </button>
            )}
            {onDeleteMe && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteMe();
                }}
                aria-label="Delete my status"
                className="inline-flex h-8 items-center gap-1 rounded-full border border-red-400/25 bg-red-500/10 px-3 text-xs font-semibold text-red-300 transition hover:border-red-400/50 hover:bg-red-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFriend(traveler);
            }}
            aria-label={
              traveler.is_friend
                ? `Remove ${traveler.name} from friends`
                : `Add ${traveler.name} as friend`
            }
            className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-semibold transition ${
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
    </article>
  );
}
