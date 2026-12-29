import { zodResolver } from '@hookform/resolvers/zod';
import {
  CreateTravelerSchema,
  ORIGIN_CITIES,
  type CreateTravelerInput,
  type TravelMode,
  type TravelStatus,
} from '@mysuru/shared';
import { ChevronDown, ChevronUp, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ApiClientError } from '../lib/api.js';

export interface OnboardingModalProps {
  open: boolean;
  initialFriendId: string | null;
  initialFriendName?: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: CreateTravelerInput) => Promise<void>;
}

const AVATAR_EMOJIS = ['🧑‍💻', '👩‍💻', '🚂', '✈️', '🎒', '☕', '🚀', '🎧'];
const TRAVEL_MODES: TravelMode[] = ['TRAIN', 'FLIGHT', 'BUS', 'CAR', 'OTHER'];
const TRAVEL_STATUSES: TravelStatus[] = [
  'PLANNING',
  'BOARDING',
  'IN_TRANSIT',
  'REACHED_CITY',
  'EN_ROUTE_CAMPUS',
  'ON_CAMPUS',
];

/**
 * Auth-by-status onboarding modal triggered when an unauthenticated user clicks
 * `+ Add My Status` or `+ Add` friend.
 */
export function OnboardingModal({
  open,
  initialFriendId,
  initialFriendName,
  isSubmitting,
  onClose,
  onSubmit,
}: OnboardingModalProps) {
  const [showOptional, setShowOptional] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<CreateTravelerInput>({
    resolver: zodResolver(CreateTravelerSchema),
    defaultValues: {
      name: '',
      origin_city: 'Delhi / NCR',
      avatar_emoji: '🧑‍💻',
      role: 'SE',
      mode: 'TRAIN',
      status: 'PLANNING',
      free_to_meet: false,
      honeypot: '',
      ...(initialFriendId ? { initial_friend_id: initialFriendId } : {}),
    },
  });

  if (!open) return null;

  const selectedEmoji = watch('avatar_emoji');

  const handleFormSubmit = handleSubmit(async (data) => {
    setServerError(null);
    try {
      await onSubmit({
        ...data,
        ...(initialFriendId ? { initial_friend_id: initialFriendId } : {}),
      });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
        if (err.fieldErrors) {
          for (const [field, msg] of Object.entries(err.fieldErrors)) {
            setError(field as keyof CreateTravelerInput, { message: msg });
          }
        }
      } else {
        setServerError('Something went wrong. Please try again.');
      }
    }
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add your Jan 11 journey"
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-white/15 bg-[#161B24] p-5 text-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">
              {initialFriendId
                ? `Add your status to pin ${initialFriendName || 'this peer'}`
                : 'Share your Jan 11 Mysuru journey'}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-white/60">
              <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" />
              <span>Public cohort board · Zero password · Cookie-only session</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/70 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="mt-4 space-y-3.5">
          {/* Honeypot */}
          <input type="text" className="hidden" tabIndex={-1} autoComplete="off" {...register('honeypot')} />

          {/* Avatar Picker */}
          <div>
            <label className="block text-xs font-medium text-white/70">Avatar</label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {AVATAR_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setValue('avatar_emoji', emoji)}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border text-lg transition ${
                    selectedEmoji === emoji
                      ? 'border-[#FFFC00] bg-[#FFFC00]/15'
                      : 'border-white/10 bg-[#0E1117]'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="onb-name" className="block text-xs font-medium text-white/70">
                Name *
              </label>
              <input
                id="onb-name"
                type="text"
                placeholder="e.g. Aynansh Aadyant"
                {...register('name')}
                className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#0E1117] px-3 text-sm text-white placeholder:text-white/35 focus:border-[#FFFC00] focus:outline-none"
              />
              {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="onb-origin" className="block text-xs font-medium text-white/70">
                Origin City *
              </label>
              <select
                id="onb-origin"
                {...register('origin_city')}
                className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#0E1117] px-3 text-sm text-white focus:border-[#FFFC00] focus:outline-none"
              >
                {ORIGIN_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="onb-mode" className="block text-xs font-medium text-white/70">
                Travel Mode *
              </label>
              <select
                id="onb-mode"
                {...register('mode')}
                className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#0E1117] px-3 text-sm text-white focus:border-[#FFFC00] focus:outline-none"
              >
                {TRAVEL_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="onb-status" className="block text-xs font-medium text-white/70">
                Current Status *
              </label>
              <select
                id="onb-status"
                {...register('status')}
                className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#0E1117] px-3 text-sm text-white focus:border-[#FFFC00] focus:outline-none"
              >
                {TRAVEL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Collapsible Optional Section */}
          <div className="rounded-xl border border-white/10 bg-[#0E1117]/60">
            <button
              type="button"
              onClick={() => setShowOptional((prev) => !prev)}
              className="flex h-10 w-full items-center justify-between px-3 text-xs font-medium text-white/80"
            >
              <span>Optional details (College, Train/Flight #, Contacts)</span>
              {showOptional ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {showOptional && (
              <div className="space-y-3 border-t border-white/10 p-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="College (e.g. MAIT)"
                    {...register('college')}
                    className="h-9 rounded-lg border border-white/15 bg-[#0E1117] px-3 text-xs text-white placeholder:text-white/35"
                  />
                  <input
                    type="text"
                    placeholder="Train/Flight # (e.g. 12782 Swarna Jayanti)"
                    {...register('transport_ref')}
                    className="h-9 rounded-lg border border-white/15 bg-[#0E1117] px-3 text-xs text-white placeholder:text-white/35"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Location note (max 140 chars)"
                  {...register('location_note')}
                  className="h-9 w-full rounded-lg border border-white/15 bg-[#0E1117] px-3 text-xs text-white placeholder:text-white/35"
                />
                <p className="text-[11px] font-medium text-white/55">
                  Discretionary Contacts (all strictly optional)
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Telegram (@handle)"
                    {...register('contacts.telegram_handle')}
                    className="h-9 rounded-lg border border-white/15 bg-[#0E1117] px-3 text-xs text-white placeholder:text-white/35"
                  />
                  <input
                    type="text"
                    placeholder="Instagram (@handle)"
                    {...register('contacts.instagram_handle')}
                    className="h-9 rounded-lg border border-white/15 bg-[#0E1117] px-3 text-xs text-white placeholder:text-white/35"
                  />
                  <input
                    type="url"
                    placeholder="LinkedIn URL"
                    {...register('contacts.linkedin_url')}
                    className="h-9 rounded-lg border border-white/15 bg-[#0E1117] px-3 text-xs text-white placeholder:text-white/35"
                  />
                  <input
                    type="text"
                    placeholder="Phone (optional)"
                    {...register('contacts.phone')}
                    className="h-9 rounded-lg border border-white/15 bg-[#0E1117] px-3 text-xs text-white placeholder:text-white/35"
                  />
                </div>
              </div>
            )}
          </div>

          {serverError && (
            <p className="rounded-lg bg-red-500/15 px-3 py-2 text-xs text-red-300">{serverError}</p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-11 w-full items-center justify-center rounded-xl bg-[#FFFC00] text-sm font-bold text-black transition hover:brightness-95 disabled:opacity-50"
          >
            {isSubmitting ? 'Saving…' : initialFriendId ? 'Save Status & Pin Friend' : 'Post My Status'}
          </button>
        </form>
      </div>
    </div>
  );
}
