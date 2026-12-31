import type { TravelStatus, TravelerFeedItem } from '@mysuru/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ArrowRight, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { DirectoryDrawer } from './components/DirectoryDrawer.js';
import { JourneyToastCard } from './components/JourneyToastCard.js';
import { OnboardingModal } from './components/OnboardingModal.js';
import {
  useCreateTravelerMutation,
  useDeleteMeMutation,
  useMeQuery,
  usePatchMeMutation,
  useToggleFriendMutation,
  useTravelersQuery,
} from './hooks/useTravelers.js';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true,
      retry: 1,
    },
  },
});

const STATUS_OPTIONS: TravelStatus[] = [
  'PLANNING',
  'BOARDING',
  'IN_TRANSIT',
  'REACHED_CITY',
  'EN_ROUTE_CAMPUS',
  'ON_CAMPUS',
];

type QuickFilter = 'ALL' | 'FRIENDS' | 'IN_TRANSIT' | 'REACHED_CITY' | 'ON_CAMPUS';

const QUICK_FILTERS: { id: QuickFilter; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'FRIENDS', label: 'Friends' },
  { id: 'IN_TRANSIT', label: 'In Transit' },
  { id: 'REACHED_CITY', label: 'Reached City' },
  { id: 'ON_CAMPUS', label: 'On Campus' },
];

function MysuruBoard() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('ALL');
  const [limit, setLimit] = useState(20);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [editingMe, setEditingMe] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [pendingFriend, setPendingFriend] = useState<TravelerFeedItem | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const { data: me } = useMeQuery();
  const { data: feed, isLoading } = useTravelersQuery({
    limit,
    offset: 0,
    ...(search.trim() ? { q: search.trim() } : {}),
    ...(quickFilter === 'FRIENDS' ? { friends_only: true } : {}),
    ...(quickFilter === 'IN_TRANSIT' ? { status: 'IN_TRANSIT' } : {}),
    ...(quickFilter === 'REACHED_CITY' ? { status: 'REACHED_CITY' } : {}),
    ...(quickFilter === 'ON_CAMPUS' ? { status: 'ON_CAMPUS' } : {}),
  });

  const createMutation = useCreateTravelerMutation();
  const patchMutation = usePatchMeMutation();
  const deleteMutation = useDeleteMeMutation();
  const friendMutation = useToggleFriendMutation();

  const travelers = feed?.items ?? [];
  const totalCount = feed?.total ?? 0;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((curr) => (curr === msg ? null : curr)), 3500);
  };

  const handleToggleFriend = (traveler: TravelerFeedItem) => {
    if (!me) {
      setPendingFriend(traveler);
      setEditingMe(false);
      setOnboardingOpen(true);
      return;
    }

    friendMutation.mutate(
      { friendId: traveler.id, currentlyFriend: traveler.is_friend },
      {
        onError: (err) => {
          showToast(err instanceof Error ? err.message : 'Failed to update friend');
        },
      },
    );
  };

  return (
    <div className="min-h-screen bg-[#0E1117] text-white">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0E1117]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
              Infosys Mysuru · Jan 11
            </h1>
            <span className="rounded-full border border-[#FFFC00]/40 bg-[#FFFC00]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFFC00]">
              v1
            </span>
            <span className="tabular-nums text-xs text-white/50">
              {isLoading ? 'Loading…' : `${totalCount} peers`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {me ? (
              <>
                <select
                  aria-label="Update my status"
                  value={me.status}
                  onChange={(e) =>
                    patchMutation.mutate({
                      live_state: { status: e.target.value as TravelStatus },
                    })
                  }
                  className="h-9 rounded-full border border-[#FFFC00]/40 bg-[#FFFC00]/10 px-3 text-xs font-semibold text-[#FFFC00] focus:outline-none"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s} className="bg-[#161B24] text-white">
                      {s.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setPendingFriend(null);
                    setEditingMe(true);
                    setOnboardingOpen(true);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white hover:border-white/30"
                >
                  <Pencil className="h-3.5 w-3.5 text-[#FFFC00]" />
                  <span>Edit Journey</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  aria-label="Delete my status"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-400/25 bg-red-500/10 px-3 text-xs font-semibold text-red-300 transition hover:border-red-400/50 hover:bg-red-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Delete Status</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPendingFriend(null);
                  setEditingMe(false);
                  setOnboardingOpen(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#FFFC00] px-4 text-xs font-bold text-black transition hover:brightness-95"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add My Status</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setDirectoryOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white hover:border-white/30"
            >
              <Users className="h-3.5 w-3.5 text-white/75" />
              <span>Directory</span>
            </button>
          </div>
        </div>

        {/* Search & Quick Filter Bar */}
        <div className="mx-auto flex max-w-5xl flex-col gap-2.5 px-4 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, city, flight/train #…"
              className="h-9 w-full rounded-full border border-white/15 bg-[#161B24] pr-3 pl-9 text-xs text-white placeholder:text-white/40 focus:border-[#FFFC00] focus:outline-none"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setQuickFilter(f.id)}
                className={`h-8 shrink-0 rounded-full px-3 text-xs font-semibold transition ${
                  quickFilter === f.id
                    ? 'bg-[#FFFC00] text-black'
                    : 'border border-white/15 bg-[#161B24] text-white/75 hover:border-white/30'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Status Board */}
      <main className="mx-auto max-w-5xl px-4 py-4">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="h-36 animate-pulse rounded-2xl bg-white/5" />
            <div className="h-36 animate-pulse rounded-2xl bg-white/5" />
            <div className="h-36 animate-pulse rounded-2xl bg-white/5" />
            <div className="h-36 animate-pulse rounded-2xl bg-white/5" />
          </div>
        ) : travelers.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#161B24]/60 px-4 py-14 text-center">
            <p className="text-sm font-medium text-white/85">No peers match your view yet</p>
            <p className="mt-1 text-xs text-white/50">
              Be the first from your batch to share your phase-wise Jan 11 journey & timings.
            </p>
            {!me && (
              <button
                type="button"
                onClick={() => {
                  setPendingFriend(null);
                  setEditingMe(false);
                  setOnboardingOpen(true);
                }}
                className="mt-4 h-9 rounded-full bg-[#FFFC00] px-4 text-xs font-bold text-black"
              >
                + Add My Status
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {travelers.map((t) => (
                <JourneyToastCard
                  key={t.id}
                  traveler={t}
                  isSelected={selectedId === t.id}
                  isMe={me?.id === t.id}
                  onSelect={(item) => setSelectedId((prev) => (prev === item.id ? null : item.id))}
                  onToggleFriend={handleToggleFriend}
                  onEditMe={() => {
                    setPendingFriend(null);
                    setEditingMe(true);
                    setOnboardingOpen(true);
                  }}
                  onDeleteMe={() => setConfirmDeleteOpen(true)}
                />
              ))}
            </div>

            {feed?.has_more && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setLimit((prev) => prev + 20)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 bg-[#161B24] px-5 text-xs font-semibold text-[#FFFC00] transition hover:border-[#FFFC00]/40"
                >
                  <span>Load More ({totalCount - travelers.length} remaining)</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Snapchat Chat-Style Directory Drawer */}
      <DirectoryDrawer
        open={directoryOpen}
        myId={me?.id ?? null}
        onClose={() => setDirectoryOpen(false)}
        onSelectTraveler={(peer) => setSelectedId(peer.id)}
        onToggleFriend={handleToggleFriend}
      />

      {/* Auth-by-Status Onboarding & Edit Journey Modal */}
      <OnboardingModal
        open={onboardingOpen}
        initialFriendId={pendingFriend?.id ?? null}
        initialFriendName={pendingFriend?.name ?? null}
        editTraveler={editingMe ? me ?? null : null}
        isSubmitting={createMutation.isPending || patchMutation.isPending || deleteMutation.isPending}
        onClose={() => {
          setOnboardingOpen(false);
          setPendingFriend(null);
          setEditingMe(false);
        }}
        onSubmit={async (payload) => {
          await createMutation.mutateAsync(payload);
          setOnboardingOpen(false);
          setPendingFriend(null);
        }}
        onSaveEdit={async (payload) => {
          await patchMutation.mutateAsync(payload);
          setOnboardingOpen(false);
          setEditingMe(false);
        }}
        onDelete={() => {
          setOnboardingOpen(false);
          setEditingMe(false);
          setConfirmDeleteOpen(true);
        }}
      />

      {/* Delete Status Confirmation Dialog */}
      {confirmDeleteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete status"
          className="fixed inset-0 z-[1050] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#161B24] p-5 shadow-2xl">
            <h2 className="text-base font-bold text-white">Delete your status?</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-white/65">
              This will permanently remove your journey card, phases, and contacts from the board.
              You can post a new status anytime.
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => setConfirmDeleteOpen(false)}
                className="h-9 rounded-full border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white hover:border-white/30 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={async () => {
                  try {
                    const deletedId = me?.id;
                    await deleteMutation.mutateAsync();
                    if (deletedId && selectedId === deletedId) {
                      setSelectedId(null);
                    }
                    setConfirmDeleteOpen(false);
                    showToast('Your status has been deleted.');
                  } catch (err) {
                    showToast(err instanceof Error ? err.message : 'Failed to delete status');
                  }
                }}
                className="h-9 rounded-full bg-red-500 px-4 text-xs font-bold text-white transition hover:bg-red-600 disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting…' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Non-blocking Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 z-[1100] -translate-x-1/2 rounded-full border border-red-400/30 bg-[#161B24]/95 px-4 py-2 text-xs font-medium text-red-300 shadow-xl"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MysuruBoard />
    </QueryClientProvider>
  );
}
