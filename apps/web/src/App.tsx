import type { TravelStatus, TravelerFeedItem } from '@mysuru/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { DirectoryDrawer } from './components/DirectoryDrawer.js';
import { JourneyToastCard } from './components/JourneyToastCard.js';
import { MapCanvas } from './components/MapCanvas.js';
import { OnboardingModal } from './components/OnboardingModal.js';
import {
  useCreateTravelerMutation,
  useMeQuery,
  usePatchMeMutation,
  useToggleFriendMutation,
  useTravelersQuery,
} from './hooks/useTravelers.js';

const queryClient = new QueryClient({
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

function MysuruBoard() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pcExpanded, setPcExpanded] = useState(false);
  const [pcLimit, setPcLimit] = useState(20);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [pendingFriend, setPendingFriend] = useState<TravelerFeedItem | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const { data: me } = useMeQuery();
  const { data: feed, isLoading } = useTravelersQuery({
    limit: pcExpanded ? pcLimit : 10,
    offset: 0,
  });

  const createMutation = useCreateTravelerMutation();
  const patchMutation = usePatchMeMutation();
  const friendMutation = useToggleFriendMutation();

  const travelers = feed?.items ?? [];
  const totalCount = feed?.total ?? 0;
  const selectedTraveler = travelers.find((t) => t.id === selectedId) ?? null;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((curr) => (curr === msg ? null : curr)), 3500);
  };

  const handleToggleFriend = (traveler: TravelerFeedItem) => {
    if (!me) {
      setPendingFriend(traveler);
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
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#0E1117] text-white md:block">
      {/* Map Region: Top 60vh on mobile, full-bleed 100vh on PC */}
      <section className="h-[60vh] w-full shrink-0 md:h-screen md:w-screen">
        <MapCanvas
          travelers={travelers}
          totalCount={totalCount}
          selectedTraveler={selectedTraveler}
          hasSession={Boolean(me)}
          onResetCamera={() => setSelectedId(null)}
          onOpenOnboarding={() => {
            setPendingFriend(null);
            setOnboardingOpen(true);
          }}
          onOpenDirectory={() => setDirectoryOpen(true)}
        />
      </section>

      {/* Journey Tray: Bottom 40vh on mobile, Left hovering column on PC */}
      <aside
        className={`flex h-[40vh] w-full flex-col border-t border-white/10 bg-[#0E1117] transition-all md:pointer-events-auto md:absolute md:top-4 md:left-4 md:z-[500] md:w-[400px] md:rounded-2xl md:border md:border-white/10 md:bg-[#161B24]/95 md:shadow-2xl md:backdrop-blur-md ${
          pcExpanded ? 'md:h-[calc(100vh-32px)]' : 'md:h-auto md:max-h-[62vh]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
              Journey Tray
            </span>
            {me && (
              <select
                aria-label="Update my status"
                value={me.status}
                onChange={(e) =>
                  patchMutation.mutate({
                    live_state: { status: e.target.value as TravelStatus },
                  })
                }
                className="h-7 rounded-full border border-[#FFFC00]/40 bg-[#FFFC00]/10 px-2 text-[11px] font-semibold text-[#FFFC00] focus:outline-none"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s} className="bg-[#161B24] text-white">
                    {s.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="tabular-nums text-xs text-white/50">
              {isLoading ? 'Loading…' : `${travelers.length} of ${totalCount}`}
            </span>
            <button
              type="button"
              onClick={() => setPcExpanded((prev) => !prev)}
              aria-label={pcExpanded ? 'Collapse peer list' : 'Expand peer list to full height'}
              className="hidden h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/80 hover:border-white/25 md:flex"
            >
              {pcExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {isLoading ? (
            <div className="space-y-2.5">
              <div className="h-24 animate-pulse rounded-2xl bg-white/5" />
              <div className="h-24 animate-pulse rounded-2xl bg-white/5" />
            </div>
          ) : travelers.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-8 text-center">
              <p className="text-sm font-medium text-white/80">No peers on the board yet</p>
              <p className="mt-1 text-xs text-white/50">
                Be the first from your batch to share your Jan 11 journey.
              </p>
              {!me && (
                <button
                  type="button"
                  onClick={() => {
                    setPendingFriend(null);
                    setOnboardingOpen(true);
                  }}
                  className="mt-3 h-9 rounded-full bg-[#FFFC00] px-4 text-xs font-bold text-black"
                >
                  + Add My Status
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {travelers.map((t) => (
                <JourneyToastCard
                  key={t.id}
                  traveler={t}
                  isSelected={selectedId === t.id}
                  isMe={me?.id === t.id}
                  onSelect={(item) => setSelectedId((prev) => (prev === item.id ? null : item.id))}
                  onToggleFriend={handleToggleFriend}
                />
              ))}

              {/* Mobile Show More -> DirectoryDrawer */}
              {totalCount > travelers.length && (
                <button
                  type="button"
                  onClick={() => setDirectoryOpen(true)}
                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-[#161B24] text-xs font-semibold text-[#FFFC00] transition hover:border-[#FFFC00]/40 md:hidden"
                >
                  <span>Show More ({totalCount - travelers.length}+ Peers)</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}

              {/* PC Expanded Load More */}
              {pcExpanded && feed?.has_more && (
                <button
                  type="button"
                  onClick={() => setPcLimit((prev) => prev + 20)}
                  className="hidden h-10 w-full items-center justify-center rounded-2xl border border-white/15 bg-[#161B24] text-xs font-semibold text-white hover:border-white/30 md:flex"
                >
                  Load More ({totalCount - travelers.length} remaining)
                </button>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Snapchat Chat-Style Directory Drawer */}
      <DirectoryDrawer
        open={directoryOpen}
        myId={me?.id ?? null}
        onClose={() => setDirectoryOpen(false)}
        onSelectTraveler={(peer) => setSelectedId(peer.id)}
        onToggleFriend={handleToggleFriend}
      />

      {/* Auth-by-Status Onboarding Modal */}
      <OnboardingModal
        open={onboardingOpen}
        initialFriendId={pendingFriend?.id ?? null}
        initialFriendName={pendingFriend?.name ?? null}
        isSubmitting={createMutation.isPending}
        onClose={() => {
          setOnboardingOpen(false);
          setPendingFriend(null);
        }}
        onSubmit={async (payload) => {
          await createMutation.mutateAsync(payload);
          setOnboardingOpen(false);
          setPendingFriend(null);
        }}
      />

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
