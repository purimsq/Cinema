import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { X, Plus, Check } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useCinemaStore } from '../store/useCinemaStore';
import { useSocialStore, refreshSocialData } from '../store/useSocialStore';
import {
  formatRelativeTime,
  groupSuggestionsByMedia,
  socialService,
} from '../services/socialService';
import { DirectoryProfile, GroupedSuggestion } from '../types/social';
import { resolveAvatarUrl } from '../utils/avatars';
import { getImageUrl } from '../services/tmdb';

export const InboxDrawer: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { addToWatchlist, removeFromWatchlist, isInWatchlist } = useCinemaStore();
  const {
    friendships,
    suggestions,
    liveProfiles,
    isDrawerOpen,
    activeTab,
    setActiveTab,
    closeDrawer,
  } = useSocialStore();

  const [friendEmail, setFriendEmail] = useState('');
  const [submittingFriend, setSubmittingFriend] = useState(false);
  const [busyPairId, setBusyPairId] = useState<string | null>(null);
  const [confirmRemovePairId, setConfirmRemovePairId] = useState<string | null>(null);
  const [confirmDismissKey, setConfirmDismissKey] = useState<string | null>(null);
  const [busyDismissKey, setBusyDismissKey] = useState<string | null>(null);
  const [lookupMatch, setLookupMatch] = useState<DirectoryProfile | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!isDrawerOpen) {
      setConfirmRemovePairId(null);
      setConfirmDismissKey(null);
      return;
    }
    refreshSocialData(user?.uid);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDrawerOpen, closeDrawer, user?.uid]);

  useEffect(() => {
    setConfirmRemovePairId(null);
    setConfirmDismissKey(null);
  }, [activeTab]);

  const incomingRequests = useMemo(
    () =>
      friendships.filter(
        (f) => f.status === 'pending' && user?.uid && f.recipientUid === user.uid
      ),
    [friendships, user?.uid]
  );

  const outgoingRequests = useMemo(
    () =>
      friendships.filter(
        (f) => f.status === 'pending' && user?.uid && f.requesterUid === user.uid
      ),
    [friendships, user?.uid]
  );

  const removedNotices = useMemo(
    () =>
      friendships.filter(
        (f) =>
          f.status === 'removed' &&
          Boolean(user?.uid) &&
          Boolean(f.removedByUid) &&
          f.removedByUid !== user?.uid
      ),
    [friendships, user?.uid]
  );

  const removedFriendships = useMemo(
    () => friendships.filter((f) => f.status === 'removed'),
    [friendships]
  );

  useEffect(() => {
    const clean = friendEmail.trim().toLowerCase();
    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean);
    const alreadyKnown = friendships.some((f) => {
      if (!user?.uid || f.status === 'removed') return false;
      const otherUid = f.users.find((id) => id !== user.uid) || '';
      const email = (liveProfiles[otherUid]?.email || f.profiles?.[otherUid]?.email || '').toLowerCase();
      return email === clean;
    });

    if (!looksLikeEmail || alreadyKnown || clean === user?.email?.toLowerCase()) {
      setLookupMatch(null);
      setLookingUp(false);
      return;
    }

    let cancelled = false;
    setLookingUp(true);
    const timer = setTimeout(async () => {
      const match = await socialService.lookupDirectoryByEmail(clean);
      if (!cancelled) {
        setLookupMatch(match);
        setLookingUp(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [friendEmail, friendships, liveProfiles, user?.uid, user?.email]);

  const acceptedFriends = useMemo(() => {
    if (!user?.uid) return [];
    return friendships
      .filter((f) => f.status === 'accepted')
      .map((f) => {
        const otherUid = f.users.find((id) => id !== user.uid) || '';
        const snap = f.profiles?.[otherUid];
        const live = liveProfiles[otherUid];
        const profile: DirectoryProfile = {
          uid: otherUid,
          email: live?.email || snap?.email || '',
          displayName: live?.displayName || snap?.displayName || snap?.email || 'Friend',
          photoURL: resolveAvatarUrl(live?.photoURL || snap?.photoURL),
        };
        return { pairId: f.id, profile };
      });
  }, [friendships, liveProfiles, user?.uid]);

  const groupedSuggestions = useMemo(
    () => groupSuggestionsByMedia(suggestions),
    [suggestions]
  );

  const unseenIds = useMemo(
    () => suggestions.filter((s) => !s.seen).map((s) => s.id),
    [suggestions]
  );

  if (!isDrawerOpen) return null;

  const getSenderProfile = (
    profiles: Record<string, DirectoryProfile>,
    uid: string
  ): DirectoryProfile => {
    const snap = profiles?.[uid];
    const live = liveProfiles[uid];
    return {
      uid,
      email: live?.email || snap?.email || '',
      displayName: live?.displayName || snap?.displayName || 'Cinema Member',
      photoURL: resolveAvatarUrl(live?.photoURL || snap?.photoURL),
    };
  };

  const handleOpenGroupedSuggestion = (group: GroupedSuggestion) => {
    const groupUnseen = group.senders.filter((s) => !s.seen).map((s) => s.suggestionId);
    if (groupUnseen.length > 0) {
      socialService.markAllSeen(groupUnseen);
    }
    closeDrawer();
    navigate(`/title/${group.media.mediaType || 'movie'}/${group.media.id}`);
  };

  const handleToggleGroupWatchlist = (group: GroupedSuggestion) => {
    if (isInWatchlist(group.media.id)) {
      removeFromWatchlist(group.media.id);
    } else {
      addToWatchlist({
        id: group.media.id,
        tmdbId: group.media.id,
        title: group.media.title,
        overview: '',
        posterPath: getImageUrl(group.media.posterPath, 'w500'),
        backdropPath: group.media.backdropPath ? getImageUrl(group.media.backdropPath, 'original') : '',
        mediaType: group.media.mediaType,
        releaseDate: group.media.releaseDate || '',
        voteAverage: group.media.voteAverage || 0,
        genres: [],
      });
    }
    const groupUnseen = group.senders.filter((s) => !s.seen).map((s) => s.suggestionId);
    if (groupUnseen.length > 0) {
      socialService.markAllSeen(groupUnseen);
    }
  };

  const handleConfirmDismiss = async (key: string, action: () => Promise<void>) => {
    setBusyDismissKey(key);
    setFeedback(null);
    try {
      await action();
      setConfirmDismissKey(null);
    } catch (err: any) {
      setFeedback({
        type: 'err',
        text: err?.message || 'Unable to dismiss item.',
      });
    } finally {
      setBusyDismissKey(null);
    }
  };

  const handleRespondRequest = async (
    pairId: string,
    action: 'accept' | 'decline',
    sender: DirectoryProfile
  ) => {
    setBusyPairId(pairId);
    setFeedback(null);
    const notify = {
      requesterEmail: sender.email,
      requesterName: sender.displayName || undefined,
      responderName: user?.displayName || user?.email || 'Your friend',
    };
    try {
      if (action === 'accept') {
        await socialService.acceptFriendRequest(pairId, notify);
      } else {
        await socialService.declineFriendRequest(pairId, notify);
      }
    } catch (err: any) {
      setFeedback({
        type: 'err',
        text: err?.message || `Failed to ${action} friend request.`,
      });
    } finally {
      setBusyPairId(null);
    }
  };

  const handleConfirmRemoveFriend = async (pairId: string) => {
    if (!user?.uid) return;
    setBusyPairId(pairId);
    setFeedback(null);
    try {
      await socialService.removeFriendship(pairId, user.uid);
      setConfirmRemovePairId(null);
    } catch (err: any) {
      setFeedback({
        type: 'err',
        text: err?.message || 'Unable to remove friend.',
      });
    } finally {
      setBusyPairId(null);
    }
  };

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanInput = friendEmail.trim().toLowerCase();
    if (!user?.uid || !cleanInput) return;

    const alreadyFriend = acceptedFriends.find(
      ({ profile }) => (profile.email || '').toLowerCase() === cleanInput
    );
    if (alreadyFriend) {
      setFeedback({
        type: 'err',
        text: `You're already friends with ${alreadyFriend.profile.displayName || cleanInput}.`,
      });
      return;
    }

    const alreadyPending = outgoingRequests.find((req) => {
      const target = getSenderProfile(req.profiles, req.recipientUid);
      return (target.email || '').toLowerCase() === cleanInput;
    });
    if (alreadyPending) {
      const target = getSenderProfile(alreadyPending.profiles, alreadyPending.recipientUid);
      setFeedback({
        type: 'err',
        text: `Request already sent to ${target.displayName || cleanInput} — still waiting for them to accept.`,
      });
      return;
    }

    setSubmittingFriend(true);
    setFeedback(null);

    try {
      const res = await socialService.sendFriendRequestByEmail(
        {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || null,
          photoURL: user.photoURL || null,
        },
        friendEmail
      );
      setFriendEmail('');
      setLookupMatch(null);
      setFeedback({
        type: 'ok',
        text: res.autoAccepted
          ? `Connected with ${res.targetName}.`
          : res.removedBefore
          ? `Note: ${res.targetName} previously removed you as a friend. A new friend request has been sent.`
          : `Friend request sent to ${res.targetName}.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'err',
        text: err?.message || 'Unable to send friend request.',
      });
    } finally {
      setSubmittingFriend(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex justify-end bg-black/70 backdrop-blur-sm animate-fade-in select-none"
      onClick={closeDrawer}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Friends and Suggestions"
        className="w-full max-w-md h-full bg-[#0a0a10] border-l border-white/10 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Header (cleared below Electron top window controls) */}
        <div className="px-6 pt-11 pb-0 border-b border-white/8 shrink-0">
          <div className="flex items-center justify-between pb-4">
            <h2 className="text-base font-bold text-white tracking-tight">
              Friends &amp; Suggestions
            </h2>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close"
              className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.14] text-zinc-400 hover:text-white flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Minimal Underline Tabs */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setActiveTab('inbox')}
                className={`relative pb-3 text-xs font-semibold transition cursor-pointer ${
                  activeTab === 'inbox' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Inbox
                {(incomingRequests.length + removedNotices.length + unseenIds.length > 0) && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-mono">
                    {incomingRequests.length + removedNotices.length + unseenIds.length}
                  </span>
                )}
                {activeTab === 'inbox' && (
                  <span className="absolute bottom-0 inset-x-0 h-0.5 bg-red-600 rounded-full" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('friends')}
                className={`relative pb-3 text-xs font-semibold transition cursor-pointer ${
                  activeTab === 'friends' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Friends
                <span className="ml-1.5 text-zinc-500 font-mono text-[11px]">
                  {acceptedFriends.length}
                </span>
                {activeTab === 'friends' && (
                  <span className="absolute bottom-0 inset-x-0 h-0.5 bg-red-600 rounded-full" />
                )}
              </button>
            </div>

            {activeTab === 'inbox' && unseenIds.length > 0 && (
              <button
                type="button"
                onClick={() => socialService.markAllSeen(unseenIds)}
                className="pb-3 text-[11px] font-medium text-zinc-400 hover:text-white transition cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Editorial List Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 scrollbar-none">
          {activeTab === 'inbox' ? (
            <div className="divide-y divide-white/8">
              {feedback && (
                <p
                  className={`pb-3 text-xs ${
                    feedback.type === 'ok' ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {feedback.text}
                </p>
              )}

              {/* Incoming Friend Requests */}
              {incomingRequests.map((req) => {
                const sender = getSenderProfile(req.profiles, req.requesterUid);
                return (
                  <div key={req.id} className="py-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={resolveAvatarUrl(sender.photoURL)}
                        alt={sender.displayName || ''}
                        className="w-9 h-9 rounded-full object-cover ring-1 ring-white/15 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {sender.displayName || sender.email}
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate">
                          Sent a friend request
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyPairId === req.id}
                        onClick={() => handleRespondRequest(req.id, 'accept', sender)}
                        className="px-3 py-1 rounded-full bg-white text-black hover:bg-zinc-200 text-[11px] font-semibold transition cursor-pointer disabled:opacity-50"
                      >
                        {busyPairId === req.id ? '...' : 'Accept'}
                      </button>
                      <button
                        type="button"
                        disabled={busyPairId === req.id}
                        onClick={() => handleRespondRequest(req.id, 'decline', sender)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-medium text-zinc-400 hover:text-white transition cursor-pointer disabled:opacity-50"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Removal Notices (tells user if a friend removed them) */}
              {removedNotices.map((notice) => {
                const removerUid = notice.removedByUid || notice.users.find((id) => id !== user?.uid) || '';
                const remover = getSenderProfile(notice.profiles, removerUid);
                return (
                  <div key={notice.id} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={resolveAvatarUrl(remover.photoURL)}
                        alt={remover.displayName || ''}
                        className="w-8 h-8 rounded-full object-cover ring-1 ring-white/15 shrink-0 opacity-85"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-zinc-200 truncate">
                          {remover.displayName || remover.email}
                        </p>
                        <p className="text-[11px] text-amber-300/90 truncate">
                          Removed you from their friends list
                        </p>
                      </div>
                    </div>
                    {(() => {
                      const dKey = `notice:${notice.id}`;
                      const confirming = confirmDismissKey === dKey;
                      const busy = busyDismissKey === dKey;
                      if (confirming) {
                        return (
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] text-zinc-400">Dismiss?</span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleConfirmDismiss(dKey, () => socialService.removeFriendship(notice.id))
                              }
                              className="px-2.5 py-1 rounded-full bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold transition cursor-pointer disabled:opacity-50"
                            >
                              {busy ? '...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmDismissKey(null)}
                              className="px-2 py-1 text-[11px] text-zinc-400 hover:text-white transition cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        );
                      }
                      return (
                        <button
                          type="button"
                          onClick={() => setConfirmDismissKey(dKey)}
                          className="px-2.5 py-1 rounded-full text-[11px] font-medium text-zinc-400 hover:text-white transition cursor-pointer shrink-0"
                        >
                          Dismiss
                        </button>
                      );
                    })()}
                  </div>
                );
              })}

              {/* Grouped Movie & Series Suggestions */}
              {groupedSuggestions.map((group) => {
                const saved = isInWatchlist(group.media.id);
                const allIds = group.senders.map((s) => s.suggestionId);
                const typeLabel =
                  group.media.mediaType === 'movie'
                    ? 'Movie'
                    : group.media.mediaType === 'anime'
                    ? 'Anime'
                    : 'Series';
                return (
                  <div key={group.key} className="py-4 flex items-start gap-3.5">
                    <button
                      type="button"
                      onClick={() => handleOpenGroupedSuggestion(group)}
                      className="w-14 aspect-[2/3] rounded-lg overflow-hidden bg-zinc-900 border border-white/10 shrink-0 cursor-pointer hover:opacity-90 transition"
                    >
                      <img
                        src={getImageUrl(group.media.posterPath, 'w500')}
                        alt={group.media.title}
                        className="w-full h-full object-cover"
                      />
                    </button>

                    <div className="flex-1 min-w-0 space-y-2.5">
                      <div>
                        <button
                          type="button"
                          onClick={() => handleOpenGroupedSuggestion(group)}
                          className="text-left w-full group cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            {group.hasUnseen && (
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                            )}
                            <h3 className="text-sm font-bold text-white group-hover:text-red-400 transition truncate">
                              {group.media.title}
                            </h3>
                          </div>
                          <p className="text-[11px] text-zinc-500 mt-0.5">
                            {typeLabel}
                            {group.media.releaseDate
                              ? ` · ${group.media.releaseDate.slice(0, 4)}`
                              : ''}
                            {typeof group.media.voteAverage === 'number' && group.media.voteAverage > 0
                              ? ` · ★ ${group.media.voteAverage.toFixed(1)}`
                              : ''}
                          </p>
                        </button>
                      </div>

                      {/* Sender attribution list (keeps every sender & note distinct even if simultaneous) */}
                      <div className="space-y-2">
                        {group.senders.map((sender) => {
                          const live = liveProfiles[sender.fromUid];
                          const senderName = live?.displayName || sender.fromName;
                          const senderPhoto = resolveAvatarUrl(live?.photoURL || sender.fromPhoto);
                          return (
                            <div key={sender.suggestionId} className="space-y-1">
                              <div className="flex items-center gap-2 text-[11px]">
                                <img
                                  src={senderPhoto}
                                  alt={senderName}
                                  className="w-4 h-4 rounded-full object-cover shrink-0"
                                />
                                <span className="font-semibold text-zinc-200 truncate">
                                  {senderName}
                                </span>
                                <span className="text-zinc-500">
                                  · {formatRelativeTime(sender.createdAtMs)}
                                </span>
                              </div>
                              {sender.note && (
                                <p className="text-xs text-zinc-300 leading-relaxed pl-6">
                                  &ldquo;{sender.note}&rdquo;
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Clean Action Links */}
                      <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => handleOpenGroupedSuggestion(group)}
                          className="px-3 py-1 rounded-full bg-white text-black hover:bg-zinc-200 font-semibold transition cursor-pointer"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleGroupWatchlist(group)}
                          className={`inline-flex items-center gap-1.5 font-semibold transition cursor-pointer ${
                            saved
                              ? 'text-emerald-400 hover:text-emerald-300'
                              : 'text-zinc-300 hover:text-white'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center transition ${
                              saved
                                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400'
                                : 'border-white/25 bg-white/[0.04] text-zinc-200'
                            }`}
                          >
                            {saved ? <Check className="w-2.5 h-2.5" /> : <Plus className="w-3 h-3" />}
                          </span>
                          <span>{saved ? 'In List' : 'My List'}</span>
                        </button>
                        {(() => {
                          const dKey = `group:${group.key}`;
                          const confirming = confirmDismissKey === dKey;
                          const busy = busyDismissKey === dKey;
                          if (confirming) {
                            return (
                              <div className="flex items-center gap-2 ml-auto">
                                <span className="text-[10px] text-zinc-400">Dismiss?</span>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    handleConfirmDismiss(dKey, () =>
                                      socialService.dismissSuggestions(allIds)
                                    )
                                  }
                                  className="px-2.5 py-0.5 rounded-full bg-red-600 hover:bg-red-500 text-white text-[10px] font-semibold transition cursor-pointer disabled:opacity-50"
                                >
                                  {busy ? '...' : 'Confirm'}
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => setConfirmDismissKey(null)}
                                  className="text-zinc-400 hover:text-white transition cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            );
                          }
                          return (
                            <button
                              type="button"
                              onClick={() => setConfirmDismissKey(dKey)}
                              className="text-zinc-500 hover:text-zinc-200 transition cursor-pointer ml-auto"
                            >
                              Dismiss
                            </button>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                );
              })}

              {incomingRequests.length === 0 &&
                removedNotices.length === 0 &&
                groupedSuggestions.length === 0 && (
                <div className="py-16 text-center space-y-2">
                  <p className="text-sm font-semibold text-zinc-200">No suggestions yet</p>
                  <p className="text-xs text-zinc-500 max-w-xs mx-auto leading-relaxed">
                    Add friends in the Friends tab, or use Share on any movie or series to suggest a watch with a note.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Minimal Add / Search Friend Form */}
              <form onSubmit={handleAddFriend} className="space-y-2.5 pt-1">
                <label className="block text-xs font-medium text-zinc-400">
                  Add a friend by email
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={friendEmail}
                    onChange={(e) => setFriendEmail(e.target.value)}
                    placeholder="Type a name or friend@email.com..."
                    className="flex-1 px-3.5 py-2 rounded-full bg-white/[0.04] border border-white/12 focus:border-white/35 focus:outline-none text-xs text-white placeholder-zinc-500"
                  />
                  {(() => {
                    const cleanQ = friendEmail.trim().toLowerCase();
                    const isExistingEmail =
                      acceptedFriends.some(
                        (f) => (f.profile.email || '').toLowerCase() === cleanQ
                      ) ||
                      outgoingRequests.some(
                        (r) =>
                          (getSenderProfile(r.profiles, r.recipientUid).email || '').toLowerCase() ===
                          cleanQ
                      ) ||
                      incomingRequests.some(
                        (r) =>
                          (getSenderProfile(r.profiles, r.requesterUid).email || '').toLowerCase() ===
                          cleanQ
                      );

                    return (
                      friendEmail.includes('@') &&
                      !isExistingEmail && (
                        <button
                          type="submit"
                          disabled={submittingFriend || !friendEmail.trim()}
                          className="px-4 py-2 rounded-full bg-white text-black hover:bg-zinc-200 text-xs font-semibold transition cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          {submittingFriend ? 'Sending...' : 'Add'}
                        </button>
                      )
                    );
                  })()}
                </div>

                {(() => {
                  const cleanQ = friendEmail.trim().toLowerCase();
                  if (!cleanQ) return null;
                  const exactPending = outgoingRequests.find(
                    (r) =>
                      (getSenderProfile(r.profiles, r.recipientUid).email || '').toLowerCase() ===
                      cleanQ
                  );
                  if (exactPending) {
                    const target = getSenderProfile(exactPending.profiles, exactPending.recipientUid);
                    return (
                      <p className="text-[11px] text-amber-300/90">
                        Still waiting for {target.displayName || cleanQ} to accept your request.
                      </p>
                    );
                  }
                  const exactAccepted = acceptedFriends.find(
                    (f) => (f.profile.email || '').toLowerCase() === cleanQ
                  );
                  if (exactAccepted) {
                    return (
                      <p className="text-[11px] text-emerald-400">
                        Already friends with {exactAccepted.profile.displayName || cleanQ}.
                      </p>
                    );
                  }
                  const exactRemovedByThem = removedFriendships.find((r) => {
                    const otherUid = r.users.find((id) => id !== user?.uid) || '';
                    const otherEmail = (getSenderProfile(r.profiles, otherUid).email || '').toLowerCase();
                    return otherEmail === cleanQ && Boolean(r.removedByUid) && r.removedByUid !== user?.uid;
                  });
                  if (exactRemovedByThem) {
                    const otherUid = exactRemovedByThem.users.find((id) => id !== user?.uid) || '';
                    const other = getSenderProfile(exactRemovedByThem.profiles, otherUid);
                    return (
                      <p className="text-[11px] text-amber-300/90">
                        {other.displayName || cleanQ} removed you from friends — you can send a new request to reconnect.
                      </p>
                    );
                  }
                  return null;
                })()}

                {/* Live suggestions when typing: shows existing Friend badge, Pending, Accept, or Connect */}
                {(() => {
                  const q = friendEmail.trim().toLowerCase();
                  if (!q) return null;
                  const matchedAccepted = acceptedFriends.filter(
                    ({ profile }) =>
                      (profile.displayName || '').toLowerCase().includes(q) ||
                      (profile.email || '').toLowerCase().includes(q)
                  );
                  const matchedIncoming = incomingRequests.filter((req) => {
                    const p = getSenderProfile(req.profiles, req.requesterUid);
                    return (
                      (p.displayName || '').toLowerCase().includes(q) ||
                      (p.email || '').toLowerCase().includes(q)
                    );
                  });
                  const matchedOutgoing = outgoingRequests.filter((req) => {
                    const p = getSenderProfile(req.profiles, req.recipientUid);
                    return (
                      (p.displayName || '').toLowerCase().includes(q) ||
                      (p.email || '').toLowerCase().includes(q)
                    );
                  });
                  const matchedRemoved = removedFriendships.filter((r) => {
                    const otherUid = r.users.find((id) => id !== user?.uid) || '';
                    const p = getSenderProfile(r.profiles, otherUid);
                    return (
                      (p.displayName || '').toLowerCase().includes(q) ||
                      (p.email || '').toLowerCase().includes(q)
                    );
                  });

                  const hasAny =
                    matchedAccepted.length > 0 ||
                    matchedIncoming.length > 0 ||
                    matchedOutgoing.length > 0 ||
                    matchedRemoved.length > 0 ||
                    lookingUp ||
                    Boolean(lookupMatch);

                  if (!hasAny) return null;

                  return (
                    <div className="rounded-xl bg-[#12121b] border border-white/12 divide-y divide-white/[0.06] max-h-44 overflow-y-auto custom-scrollbar">
                      {matchedAccepted.map(({ pairId, profile }) => (
                        <div
                          key={pairId}
                          className="px-3 py-2 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={resolveAvatarUrl(profile.photoURL)}
                              alt={profile.displayName || profile.email}
                              className="w-7 h-7 rounded-full object-cover ring-1 ring-white/15 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">
                                {profile.displayName || profile.email}
                              </p>
                              {profile.email && (
                                <p className="text-[11px] text-zinc-400 truncate">
                                  {profile.email}
                                </p>
                              )}
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-semibold text-emerald-400 shrink-0">
                            Friend
                          </span>
                        </div>
                      ))}

                      {matchedIncoming.map((req) => {
                        const sender = getSenderProfile(req.profiles, req.requesterUid);
                        return (
                          <div
                            key={req.id}
                            className="px-3 py-2 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={resolveAvatarUrl(sender.photoURL)}
                                alt={sender.displayName || sender.email}
                                className="w-7 h-7 rounded-full object-cover ring-1 ring-white/15 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">
                                  {sender.displayName || sender.email}
                                </p>
                                <p className="text-[11px] text-zinc-400 truncate">
                                  {sender.email}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={busyPairId === req.id}
                              onClick={() => handleRespondRequest(req.id, 'accept', sender)}
                              className="px-3 py-1 rounded-full bg-white text-black hover:bg-zinc-200 text-[11px] font-semibold transition cursor-pointer shrink-0 disabled:opacity-50"
                            >
                              {busyPairId === req.id ? '...' : 'Accept'}
                            </button>
                          </div>
                        );
                      })}

                      {matchedOutgoing.map((req) => {
                        const target = getSenderProfile(req.profiles, req.recipientUid);
                        return (
                          <div
                            key={req.id}
                            className="px-3 py-2 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={resolveAvatarUrl(target.photoURL)}
                                alt={target.displayName || target.email}
                                className="w-7 h-7 rounded-full object-cover ring-1 ring-white/15 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">
                                  {target.displayName || target.email}
                                </p>
                                <p className="text-[11px] text-zinc-400 truncate">
                                  {target.email}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-[10px] font-semibold text-amber-300">
                                Still waiting
                              </span>
                              <button
                                type="button"
                                onClick={() => socialService.removeFriendship(req.id)}
                                className="text-[11px] text-zinc-500 hover:text-white transition cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      {matchedRemoved.map((r) => {
                        const otherUid = r.users.find((id) => id !== user?.uid) || '';
                        const other = getSenderProfile(r.profiles, otherUid);
                        const removedByOther = Boolean(r.removedByUid) && r.removedByUid !== user?.uid;
                        const isBusy = busyPairId === r.id;
                        return (
                          <div
                            key={r.id}
                            className="px-3 py-2 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={resolveAvatarUrl(other.photoURL)}
                                alt={other.displayName || other.email}
                                className="w-7 h-7 rounded-full object-cover ring-1 ring-white/15 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">
                                  {other.displayName || other.email}
                                </p>
                                <p className="text-[11px] text-amber-300/90 truncate">
                                  {other.email}
                                  {removedByOther ? ' · Removed you as friend' : ' · Previously removed'}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={isBusy || !other.email}
                              onClick={async () => {
                                if (!user?.uid || !other.email) return;
                                setBusyPairId(r.id);
                                setFeedback(null);
                                try {
                                  const res = await socialService.sendFriendRequestByEmail(
                                    {
                                      uid: user.uid,
                                      email: user.email || '',
                                      displayName: user.displayName || null,
                                      photoURL: user.photoURL || null,
                                    },
                                    other.email
                                  );
                                  setFriendEmail('');
                                  setLookupMatch(null);
                                  setFeedback({
                                    type: 'ok',
                                    text: res.removedBefore
                                      ? `Note: ${res.targetName} previously removed you as a friend. A new friend request has been sent.`
                                      : `Friend request sent to ${res.targetName}.`,
                                  });
                                } catch (err: any) {
                                  setFeedback({
                                    type: 'err',
                                    text: err?.message || 'Unable to send friend request.',
                                  });
                                } finally {
                                  setBusyPairId(null);
                                }
                              }}
                              className="px-3 py-1 rounded-full bg-white text-black hover:bg-zinc-200 text-[11px] font-semibold transition cursor-pointer shrink-0 disabled:opacity-50"
                            >
                              {isBusy ? '...' : 'Send request'}
                            </button>
                          </div>
                        );
                      })}

                      {lookingUp && (
                        <div className="px-3 py-2 text-xs text-zinc-400">
                          Checking {friendEmail.trim()}...
                        </div>
                      )}

                      {!lookingUp &&
                        lookupMatch &&
                        !matchedRemoved.some((r) => r.users.includes(lookupMatch.uid)) && (() => {
                        const wasRemovedByTarget = removedFriendships.some(
                          (r) =>
                            r.users.includes(lookupMatch.uid) &&
                            Boolean(r.removedByUid) &&
                            r.removedByUid !== user?.uid
                        );
                        return (
                          <div className="px-3 py-2 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={resolveAvatarUrl(lookupMatch.photoURL)}
                                alt={lookupMatch.displayName || lookupMatch.email}
                                className="w-7 h-7 rounded-full object-cover ring-1 ring-white/15 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">
                                  {lookupMatch.displayName || lookupMatch.email}
                                </p>
                                <p className="text-[11px] text-zinc-400 truncate">
                                  {lookupMatch.email}
                                  {wasRemovedByTarget ? ' · Removed you as friend' : ''}
                                </p>
                              </div>
                            </div>
                            <button
                              type="submit"
                              disabled={submittingFriend}
                              className="px-3 py-1 rounded-full bg-white text-black hover:bg-zinc-200 text-[11px] font-semibold transition cursor-pointer shrink-0"
                            >
                              {wasRemovedByTarget ? 'Send request' : 'Add friend'}
                            </button>
                          </div>
                        );
                      })()}
                    </div>
                  );
                })()}

                {feedback && (
                  <p
                    className={`text-xs ${
                      feedback.type === 'ok' ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {feedback.text}
                  </p>
                )}
              </form>

              {/* Accepted Friends List */}
              <div className="space-y-1">
                <div className="text-[11px] font-medium text-zinc-500 pb-1">
                  Connected ({acceptedFriends.length})
                </div>
                {acceptedFriends.length > 0 ? (
                  <div className="divide-y divide-white/8">
                    {acceptedFriends.map(({ pairId, profile }) => {
                      const confirming = confirmRemovePairId === pairId;
                      const isBusy = busyPairId === pairId;
                      return (
                        <div
                          key={pairId}
                          className="py-3 flex items-center justify-between gap-3 group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={resolveAvatarUrl(profile.photoURL)}
                              alt={profile.displayName || ''}
                              className="w-9 h-9 rounded-full object-cover ring-1 ring-white/12 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">
                                {profile.displayName || profile.email}
                              </p>
                              {profile.email && (
                                <p className="text-[11px] text-zinc-500 truncate">
                                  {profile.email}
                                </p>
                              )}
                            </div>
                          </div>
                          {confirming ? (
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[10px] text-zinc-400 hidden sm:inline">
                                Remove?
                              </span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleConfirmRemoveFriend(pairId)}
                                className="px-2.5 py-1 rounded-full bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold transition cursor-pointer disabled:opacity-50"
                              >
                                {isBusy ? '...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmRemovePairId(null)}
                                className="px-2 py-1 text-[11px] text-zinc-400 hover:text-white transition cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmRemovePairId(pairId)}
                              className="text-[11px] text-zinc-500 hover:text-red-400 transition cursor-pointer shrink-0"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 py-4">
                    No friends added yet. Enter their Cinema account email above.
                  </p>
                )}
              </div>

              {/* Sent Pending Requests */}
              {outgoingRequests.length > 0 && (
                <div className="space-y-1 pt-2 border-t border-white/8">
                  <div className="text-[11px] font-medium text-zinc-500 pb-1">
                    Pending Sent ({outgoingRequests.length})
                  </div>
                  <div className="divide-y divide-white/8">
                    {outgoingRequests.map((req) => {
                      const target = getSenderProfile(req.profiles, req.recipientUid);
                      return (
                        <div
                          key={req.id}
                          className="py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={resolveAvatarUrl(target.photoURL)}
                              alt={target.displayName || ''}
                              className="w-7 h-7 rounded-full object-cover shrink-0 opacity-80"
                            />
                            <span className="text-xs text-zinc-300 truncate">
                              {target.displayName || target.email}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => socialService.removeFriendship(req.id)}
                            className="text-[11px] text-zinc-500 hover:text-white transition cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>,
    document.body
  );
};

