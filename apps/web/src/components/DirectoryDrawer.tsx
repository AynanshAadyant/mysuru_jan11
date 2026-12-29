import type { TravelerFeedItem } from '@mysuru/shared';
import { Search, Star, UserCheck, UserPlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTravelersQuery } from '../hooks/useTravelers.js';

export type DirectoryFilter = 'ALL' | 'FRIENDS' | 'MAIT' | 'DELHI' | 'ON_CAMPUS';

export interface DirectoryDrawerProps {
  open: boolean;
  myId: string | null;
  onClose: () => void;
  onSelectTraveler: (traveler: TravelerFeedItem) => void;
  onToggleFriend: (traveler: TravelerFeedItem) => void;
}

const FILTER_PILLS: { id: DirectoryFilter; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'FRIENDS', label: 'Friends' },
  { id: 'MAIT', label: 'MAIT' },
  { id: 'DELHI', label: 'Delhi/NCR' },
  { id: 'ON_CAMPUS', label: 'On Campus' },
];

/**
 * Full-screen Snapchat chat-style peer directory drawer with search, filter pills,
 * and paginated loading (`limit=20`).
 */
export function DirectoryDrawer({
  open,
  myId,
  onClose,
  onSelectTraveler,
  onToggleFriend,
}: DirectoryDrawerProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<DirectoryFilter>('ALL');
  const [limit, setLimit] = useState(20);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const queryParams = {
    limit,
    offset: 0,
    ...(search.trim() ? { q: search.trim() } : {}),
    ...(filter === 'FRIENDS' ? { friends_only: true } : {}),
    ...(filter === 'MAIT' ? { college: 'MAIT' } : {}),
    ...(filter === 'DELHI' ? { origin: 'Delhi' } : {}),
    ...(filter === 'ON_CAMPUS' ? { status: 'ON_CAMPUS' as const } : {}),
  };

  const { data, isLoading } = useTravelersQuery(queryParams);
  if (!open) return null;

  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Peer Directory"
      className="fixed inset-0 z-[900] flex flex-col bg-[#0E1117] text-white"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <h2 className="text-base font-bold">Mysuru Jan 11 Peers</h2>
          <p className="tabular-nums text-xs text-white/55">{total} travelers registered</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close directory"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/80 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Search & Filter Pills */}
      <div className="space-y-2.5 border-b border-white/10 px-4 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, college, train/flight #…"
            className="h-10 w-full rounded-xl border border-white/15 bg-[#161B24] pr-3 pl-9 text-sm text-white placeholder:text-white/40 focus:border-[#FFFC00] focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {FILTER_PILLS.map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold transition ${
                filter === pill.id
                  ? 'bg-[#FFFC00] text-black'
                  : 'border border-white/10 bg-[#161B24] text-white/75 hover:border-white/25'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chat-Style List */}
      <div className="flex-1 overflow-y-auto divide-y divide-white/5 px-2">
        {isLoading ? (
          <div className="p-6 text-center text-sm text-white/50">Loading peers…</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-white/50">
            No peers match your current search or filter.
          </div>
        ) : (
          items.map((peer) => (
            <div
              key={peer.id}
              onClick={() => {
                onSelectTraveler(peer);
                onClose();
              }}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-3 transition hover:bg-white/5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#161B24] text-lg">
                  {peer.avatar_emoji}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-white">{peer.name}</span>
                    {peer.is_friend && (
                      <Star className="h-3.5 w-3.5 shrink-0 fill-[#FFFC00] text-[#FFFC00]" />
                    )}
                  </div>
                  <p className="truncate text-xs text-white/55">
                    {peer.college ? `${peer.college} · ` : ''}
                    {peer.origin_city} · {peer.status.replace(/_/g, ' ')}
                  </p>
                </div>
              </div>

              {myId !== peer.id && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFriend(peer);
                  }}
                  className={`flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-semibold transition ${
                    peer.is_friend
                      ? 'border border-[#FFFC00]/40 bg-[#FFFC00]/15 text-[#FFFC00]'
                      : 'border border-white/15 bg-white/5 text-white hover:border-white/30'
                  }`}
                >
                  {peer.is_friend ? (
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
          ))
        )}

        {data?.has_more && (
          <div className="p-4 text-center">
            <button
              type="button"
              onClick={() => setLimit((prev) => prev + 20)}
              className="h-10 rounded-full border border-white/15 bg-[#161B24] px-5 text-xs font-semibold text-white hover:border-white/30"
            >
              Load More ({total - items.length} remaining)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
