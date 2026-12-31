import { zodResolver } from '@hookform/resolvers/zod';
import {
  CreateTravelerSchema,
  ORIGIN_CITIES,
  formatHoursDuration,
  type CreateTravelerInput,
  type MeResponse,
  type PatchTravelerInput,
  type TravelMode,
  type TravelStatus,
} from '@mysuru/shared';
import { ChevronDown, ChevronUp, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { ApiClientError } from '../lib/api.js';

export interface OnboardingModalProps {
  open: boolean;
  initialFriendId: string | null;
  initialFriendName?: string | null;
  editTraveler?: MeResponse | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: CreateTravelerInput) => Promise<void>;
  onSaveEdit?: (data: PatchTravelerInput) => Promise<void>;
  onDelete?: () => void;
}

const AVATAR_EMOJIS = ['🧑‍💻', '👩‍💻', '🚂', '✈️', '🎒', '☕', '🚀', '🎧'];
const TRAVEL_MODES: TravelMode[] = ['FLIGHT', 'TRAIN', 'BUS', 'CAR', 'OTHER'];
const TRAVEL_STATUSES: TravelStatus[] = [
  'PLANNING',
  'BOARDING',
  'IN_TRANSIT',
  'REACHED_CITY',
  'EN_ROUTE_CAMPUS',
  'ON_CAMPUS',
];

function toDatetimeLocal(iso: string | null | undefined, fallback: string): string {
  if (!iso) return fallback;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fallback;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function addHoursToLocal(localStr: string, hoursToAdd: number): string {
  const ms = Date.parse(localStr);
  if (Number.isNaN(ms)) return localStr;
  return toDatetimeLocal(new Date(ms + hoursToAdd * 3_600_000).toISOString(), localStr);
}

function calcDurationHours(start: string, end: string): number {
  const s = Date.parse(start);
  const e = Date.parse(end);
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return 0;
  return Math.round(((e - s) / 3_600_000) * 10) / 10;
}

/**
 * Auth-by-status onboarding & journey editor modal supporting multi-phase travel legs,
 * journey start date, hourly duration previews, and collaboration timings.
 */
export function OnboardingModal({
  open,
  initialFriendId,
  initialFriendName,
  editTraveler,
  isSubmitting,
  onClose,
  onSubmit,
  onSaveEdit,
  onDelete,
}: OnboardingModalProps) {
  const isEditMode = Boolean(editTraveler);
  const [showOptional, setShowOptional] = useState(isEditMode);
  const [serverError, setServerError] = useState<string | null>(null);

  const defaultPhases =
    editTraveler && editTraveler.phases.length > 0
      ? editTraveler.phases.map((p) => ({
          from_location: p.from_location,
          to_location: p.to_location,
          mode: p.mode,
          transport_ref: p.transport_ref ?? '',
          start_at: toDatetimeLocal(p.start_at, '2027-01-10T06:30'),
          end_at: toDatetimeLocal(p.end_at, '2027-01-10T09:15'),
          collab_note: p.collab_note ?? '',
        }))
      : [
          {
            from_location: 'Delhi / NCR',
            to_location: 'Mysuru',
            mode: 'TRAIN' as TravelMode,
            transport_ref: '',
            start_at: '2027-01-10T06:30',
            end_at: '2027-01-11T08:00',
            collab_note: '',
          },
        ];

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    setError,
    reset,
    formState: { errors },
  } = useForm<CreateTravelerInput>({
    resolver: zodResolver(CreateTravelerSchema),
    defaultValues: {
      name: editTraveler?.name ?? '',
      college: editTraveler?.college ?? '',
      origin_city: editTraveler?.origin_city ?? 'Delhi / NCR',
      avatar_emoji: editTraveler?.avatar_emoji ?? '🧑‍💻',
      role: editTraveler?.role ?? 'SE',
      mode: editTraveler?.mode ?? 'TRAIN',
      journey_start_at: toDatetimeLocal(editTraveler?.journey_start_at, '2027-01-10T06:30'),
      collab_from: toDatetimeLocal(editTraveler?.collab_from, ''),
      collab_to: toDatetimeLocal(editTraveler?.collab_to, ''),
      status: editTraveler?.status ?? 'PLANNING',
      location_note: editTraveler?.location_note ?? '',
      free_to_meet: editTraveler?.free_to_meet ?? false,
      phases: defaultPhases,
      contacts: {
        phone: editTraveler?.contacts.phone ?? '',
        email: editTraveler?.contacts.email ?? '',
        linkedin_url: editTraveler?.contacts.linkedin_url ?? '',
        instagram_handle: editTraveler?.contacts.instagram_handle ?? '',
        telegram_handle: editTraveler?.contacts.telegram_handle ?? '',
      },
      honeypot: '',
      ...(initialFriendId ? { initial_friend_id: initialFriendId } : {}),
    },
  });

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    setShowOptional(Boolean(editTraveler));
    reset({
      name: editTraveler?.name ?? '',
      college: editTraveler?.college ?? '',
      origin_city: editTraveler?.origin_city ?? 'Delhi / NCR',
      avatar_emoji: editTraveler?.avatar_emoji ?? '🧑‍💻',
      role: editTraveler?.role ?? 'SE',
      mode: editTraveler?.mode ?? 'TRAIN',
      journey_start_at: toDatetimeLocal(editTraveler?.journey_start_at, '2027-01-10T06:30'),
      collab_from: toDatetimeLocal(editTraveler?.collab_from, ''),
      collab_to: toDatetimeLocal(editTraveler?.collab_to, ''),
      status: editTraveler?.status ?? 'PLANNING',
      location_note: editTraveler?.location_note ?? '',
      free_to_meet: editTraveler?.free_to_meet ?? false,
      phases: defaultPhases,
      contacts: {
        phone: editTraveler?.contacts.phone ?? '',
        email: editTraveler?.contacts.email ?? '',
        linkedin_url: editTraveler?.contacts.linkedin_url ?? '',
        instagram_handle: editTraveler?.contacts.instagram_handle ?? '',
        telegram_handle: editTraveler?.contacts.telegram_handle ?? '',
      },
      honeypot: '',
      ...(initialFriendId ? { initial_friend_id: initialFriendId } : {}),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editTraveler?.id, initialFriendId]);

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'phases',
  });

  if (!open) return null;

  const selectedEmoji = watch('avatar_emoji');
  const watchedPhases = watch('phases') ?? [];

  const handleAddPhase = () => {
    if (fields.length >= 6) return;
    const prev = watchedPhases[watchedPhases.length - 1];
    const nextStart = prev?.end_at ? addHoursToLocal(prev.end_at, 1) : '2027-01-10T11:00';
    const nextEnd = addHoursToLocal(nextStart, 3);
    append({
      from_location: prev?.to_location || 'Bengaluru',
      to_location: 'Mysuru',
      mode: 'BUS',
      transport_ref: '',
      start_at: nextStart,
      end_at: nextEnd,
      collab_note: '',
    });
  };

  const handleFormSubmit = handleSubmit(
    async (data) => {
      setServerError(null);
      const cleanedContacts = data.contacts
        ? {
            phone: data.contacts.phone?.trim() || null,
            email: data.contacts.email?.trim() || null,
            linkedin_url: data.contacts.linkedin_url?.trim() || null,
            instagram_handle: data.contacts.instagram_handle?.trim() || null,
            telegram_handle: data.contacts.telegram_handle?.trim() || null,
          }
        : undefined;

      const normalizedPhases = (data.phases ?? []).map((p) => ({
        ...p,
        transport_ref: p.transport_ref?.trim() || null,
        collab_note: p.collab_note?.trim() || null,
      }));

      try {
        if (isEditMode && onSaveEdit) {
          await onSaveEdit({
            profile: {
              name: data.name,
              college: data.college?.trim() || null,
              origin_city: data.origin_city,
              avatar_emoji: data.avatar_emoji,
              role: data.role,
            },
            timeline: {
              mode: normalizedPhases[0]?.mode ?? data.mode,
              transport_ref: normalizedPhases[0]?.transport_ref ?? null,
              journey_start_at:
                data.journey_start_at?.trim() || normalizedPhases[0]?.start_at || null,
              collab_from: data.collab_from?.trim() || null,
              collab_to: data.collab_to?.trim() || null,
            },
            phases: normalizedPhases,
            live_state: {
              status: data.status,
              location_note: data.location_note?.trim() || null,
              free_to_meet: data.free_to_meet,
            },
            contacts: cleanedContacts,
          });
        } else {
          await onSubmit({
            ...data,
            mode: normalizedPhases[0]?.mode ?? data.mode,
            journey_start_at:
              data.journey_start_at?.trim() || normalizedPhases[0]?.start_at || null,
            collab_from: data.collab_from?.trim() || null,
            collab_to: data.collab_to?.trim() || null,
            phases: normalizedPhases,
            contacts: cleanedContacts,
            ...(initialFriendId ? { initial_friend_id: initialFriendId } : {}),
          });
        }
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
    },
    (fieldErrors) => {
      const firstMsg =
        fieldErrors.name?.message ||
        fieldErrors.contacts?.linkedin_url?.message ||
        fieldErrors.contacts?.email?.message ||
        fieldErrors.phases?.[0]?.end_at?.message ||
        'Please check the highlighted fields before saving.';
      setServerError(firstMsg);
    },
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditMode ? 'Edit your Jan 11 journey' : 'Add your Jan 11 journey'}
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-white/15 bg-[#161B24] p-5 text-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">
              {isEditMode
                ? 'Edit your Jan 11 Mysuru journey'
                : initialFriendId
                  ? `Add your status to pin ${initialFriendName || 'this peer'}`
                  : 'Share your Jan 11 Mysuru journey'}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-white/60">
              <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" />
              <span>Phase-wise itinerary · Hourly progress · Cookie-only session</span>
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

        <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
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

          {/* Identity & Status */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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

          {/* Journey Start & Collaboration Timings */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0E1117]/60 p-3 sm:grid-cols-3">
            <div>
              <label htmlFor="onb-journey-start" className="block text-[11px] font-medium text-white/70">
                Journey Start Date & Time
              </label>
              <input
                id="onb-journey-start"
                type="datetime-local"
                {...register('journey_start_at')}
                className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#0E1117] px-2.5 text-xs text-white focus:border-[#FFFC00] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="onb-collab-from" className="block text-[11px] font-medium text-white/70">
                Collab / Meetup From
              </label>
              <input
                id="onb-collab-from"
                type="datetime-local"
                {...register('collab_from')}
                className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#0E1117] px-2.5 text-xs text-white focus:border-[#FFFC00] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="onb-collab-to" className="block text-[11px] font-medium text-white/70">
                Collab / Meetup Until
              </label>
              <input
                id="onb-collab-to"
                type="datetime-local"
                {...register('collab_to')}
                className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#0E1117] px-2.5 text-xs text-white focus:border-[#FFFC00] focus:outline-none"
              />
            </div>
          </div>

          {/* Dynamic Phase-Wise Travel Details */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-white/80">
                  Travel Phases ({fields.length}/6)
                </h3>
                <p className="text-[11px] text-white/50">
                  Add each leg (e.g. Delhi → Bengaluru Flight, then Bengaluru → Mysuru Bus).
                </p>
              </div>
              {fields.length < 6 && (
                <button
                  type="button"
                  onClick={handleAddPhase}
                  className="inline-flex h-8 items-center gap-1 rounded-full border border-[#FFFC00]/40 bg-[#FFFC00]/10 px-3 text-xs font-semibold text-[#FFFC00] hover:bg-[#FFFC00]/20"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Phase</span>
                </button>
              )}
            </div>

            {fields.map((field, index) => {
              const pStart = watchedPhases[index]?.start_at ?? '';
              const pEnd = watchedPhases[index]?.end_at ?? '';
              const durHrs = calcDurationHours(pStart, pEnd);
              const phaseErr = errors.phases?.[index];

              return (
                <div
                  key={field.id}
                  className="space-y-2.5 rounded-xl border border-white/15 bg-[#0E1117]/80 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#FFFC00]">
                      Phase {index + 1}
                      {durHrs > 0 && (
                        <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white/80 tabular-nums">
                          {formatHoursDuration(durHrs)}
                        </span>
                      )}
                    </span>
                    {fields.length > 1 && (
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        aria-label={`Remove phase ${index + 1}`}
                        className="inline-flex items-center gap-1 text-[11px] text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <input
                        type="text"
                        placeholder="From location (e.g. Delhi DEL) *"
                        aria-label={`Phase ${index + 1} from location`}
                        {...register(`phases.${index}.from_location`)}
                        className="h-9 w-full rounded-lg border border-white/15 bg-[#161B24] px-2.5 text-xs text-white placeholder:text-white/35 focus:border-[#FFFC00] focus:outline-none"
                      />
                      {phaseErr?.from_location && (
                        <p className="mt-0.5 text-[11px] text-red-400">
                          {phaseErr.from_location.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <input
                        type="text"
                        placeholder="To location (e.g. Bengaluru BLR) *"
                        aria-label={`Phase ${index + 1} to location`}
                        {...register(`phases.${index}.to_location`)}
                        className="h-9 w-full rounded-lg border border-white/15 bg-[#161B24] px-2.5 text-xs text-white placeholder:text-white/35 focus:border-[#FFFC00] focus:outline-none"
                      />
                      {phaseErr?.to_location && (
                        <p className="mt-0.5 text-[11px] text-red-400">
                          {phaseErr.to_location.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                    <select
                      aria-label={`Phase ${index + 1} mode`}
                      {...register(`phases.${index}.mode`)}
                      className="h-9 rounded-lg border border-white/15 bg-[#161B24] px-2 text-xs text-white focus:border-[#FFFC00] focus:outline-none"
                    >
                      {TRAVEL_MODES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Flight / Train / Bus #"
                      aria-label={`Phase ${index + 1} transport ref`}
                      {...register(`phases.${index}.transport_ref`)}
                      className="h-9 rounded-lg border border-white/15 bg-[#161B24] px-2.5 text-xs text-white placeholder:text-white/35 focus:border-[#FFFC00] focus:outline-none"
                    />
                    <div>
                      <input
                        type="datetime-local"
                        aria-label={`Phase ${index + 1} start`}
                        {...register(`phases.${index}.start_at`)}
                        className="h-9 w-full rounded-lg border border-white/15 bg-[#161B24] px-2 text-xs text-white focus:border-[#FFFC00] focus:outline-none"
                      />
                    </div>
                    <div>
                      <input
                        type="datetime-local"
                        aria-label={`Phase ${index + 1} end`}
                        {...register(`phases.${index}.end_at`)}
                        className="h-9 w-full rounded-lg border border-white/15 bg-[#161B24] px-2 text-xs text-white focus:border-[#FFFC00] focus:outline-none"
                      />
                      {phaseErr?.end_at && (
                        <p className="mt-0.5 text-[11px] text-red-400">{phaseErr.end_at.message}</p>
                      )}
                    </div>
                  </div>

                  <input
                    type="text"
                    placeholder="Phase colab note (e.g. Landing T2, looking to split cab to Mysuru)"
                    {...register(`phases.${index}.collab_note`)}
                    className="h-8 w-full rounded-lg border border-white/10 bg-[#161B24]/70 px-2.5 text-[11px] text-white placeholder:text-white/35 focus:border-[#FFFC00] focus:outline-none"
                  />
                </div>
              );
            })}
          </div>

          {/* Free to meet + Optional Section */}
          <label className="flex items-center gap-2 text-xs text-white/80 cursor-pointer">
            <input
              type="checkbox"
              {...register('free_to_meet')}
              className="h-4 w-4 rounded border-white/20 bg-[#0E1117] accent-[#FFFC00]"
            />
            <span>Free to meet / open for cab split or campus meetup</span>
          </label>

          <div className="rounded-xl border border-white/10 bg-[#0E1117]/60">
            <button
              type="button"
              onClick={() => setShowOptional((prev) => !prev)}
              className="flex h-10 w-full items-center justify-between px-3 text-xs font-medium text-white/80"
            >
              <span>Optional details (College, Location Note, Contacts)</span>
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
                    placeholder="Location note (max 140 chars)"
                    {...register('location_note')}
                    className="h-9 rounded-lg border border-white/15 bg-[#0E1117] px-3 text-xs text-white placeholder:text-white/35"
                  />
                </div>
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
                  <div>
                    <input
                      type="url"
                      placeholder="LinkedIn URL"
                      {...register('contacts.linkedin_url')}
                      className="h-9 w-full rounded-lg border border-white/15 bg-[#0E1117] px-3 text-xs text-white placeholder:text-white/35"
                    />
                    {errors.contacts?.linkedin_url && (
                      <p className="mt-1 text-[11px] text-red-400">
                        {errors.contacts.linkedin_url.message}
                      </p>
                    )}
                  </div>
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

          <div className="flex flex-col gap-2 sm:flex-row">
            {isEditMode && onDelete && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onDelete}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete Status</span>
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-11 flex-1 items-center justify-center rounded-xl bg-[#FFFC00] text-sm font-bold text-black transition hover:brightness-95 disabled:opacity-50"
            >
              {isSubmitting
                ? 'Saving…'
                : isEditMode
                  ? 'Save Journey Changes'
                  : initialFriendId
                    ? 'Save Status & Pin Friend'
                    : 'Post My Status'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
