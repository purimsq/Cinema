import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { MediaItem } from '../types/cinema';
import { DirectoryProfile } from '../types/social';
import { useAuthStore } from '../store/useAuthStore';
import { useSocialStore, refreshSocialData } from '../store/useSocialStore';
import { socialService } from '../services/socialService';
import { resolveAvatarUrl } from '../utils/avatars';
import { getImageUrl } from '../services/tmdb';

interface ShareSuggestModalProps {
  isOpen: boolean;
  onClose: () => void;
  media: MediaItem;
}

export const ShareSuggestModal: React.FC<ShareSuggestModalProps> = ({
  isOpen,
  onClose,
  media,
}) => {
  const { user } = useAuthStore();
  const { friendships, liveProfiles } = useSocialStore();

  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [queuedRequests, setQueuedRequests] = useState<DirectoryProfile[]>([]);
  const [recipientQuery, setRecipientQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  const [emailMatch, setEmailMatch] = useState<DirectoryProfile | null>(null);
  const [lookingUpEmail, setLookingUpEmail] = useState(false);
  const [addingFriend, setAddingFriend] = useState(false);

  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dropdownOpenRef = useRef(false);
  dropdownOpenRef.current = isDropdownOpen;

  useEffect(() => {
    if (!isOpen) return;
    refreshSocialData(user?.uid);
    setSelectedUids([]);
    setQueuedRequests([]);
    setRecipientQuery('');
    setIsDropdownOpen(false);
    setHighlightedIdx(0);
    setEmailMatch(null);
    setNote('');
    setStatusMsg(null);

    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 40);

    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (dropdownOpenRef.current) {
          setIsDropdownOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', onEsc);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const friends = useMemo(() => {
    if (!user?.uid) return [];
    return friendships
      .filter((f) => f.status === 'accepted')
      .map((f) => {
        const uid = f.users.find((id) => id !== user.uid) || '';
        const snap = f.profiles?.[uid];
        const live = liveProfiles[uid];
        return {
          uid,
          email: live?.email || snap?.email || '',
          displayName: live?.displayName || snap?.displayName || snap?.email || 'Friend',
          photoURL: resolveAvatarUrl(live?.photoURL || snap?.photoURL),
        };
      });
  }, [friendships, liveProfiles, user?.uid]);

  const pendingMatches = useMemo(() => {
    if (!user?.uid) return [];
    const q = recipientQuery.trim().toLowerCase();
    if (!q) return [];
    return friendships
      .filter((f) => f.status === 'pending')
      .map((f) => {
        const otherUid = f.users.find((id) => id !== user.uid) || '';
        const snap = f.profiles?.[otherUid];
        const live = liveProfiles[otherUid];
        const email = live?.email || snap?.email || '';
        const displayName = live?.displayName || snap?.displayName || email || 'User';
        const isIncoming = f.recipientUid === user.uid;
        return {
          pairId: f.id,
          uid: otherUid,
          email,
          displayName,
          photoURL: resolveAvatarUrl(live?.photoURL || snap?.photoURL),
          isIncoming,
        };
      })
      .filter(
        (p) =>
          p.displayName.toLowerCase().includes(q) || p.email.toLowerCase().includes(q)
      );
  }, [friendships, liveProfiles, user?.uid, recipientQuery]);

  const removedMatches = useMemo(() => {
    if (!user?.uid) return [];
    const q = recipientQuery.trim().toLowerCase();
    if (!q) return [];
    return friendships
      .filter((f) => f.status === 'removed')
      .map((f) => {
        const otherUid = f.users.find((id) => id !== user.uid) || '';
        const snap = f.profiles?.[otherUid];
        const live = liveProfiles[otherUid];
        const email = live?.email || snap?.email || '';
        const displayName = live?.displayName || snap?.displayName || email || 'User';
        const removedByOther = Boolean(f.removedByUid) && f.removedByUid !== user.uid;
        return {
          pairId: f.id,
          uid: otherUid,
          email,
          displayName,
          photoURL: live?.photoURL || snap?.photoURL || null,
          removedByOther,
        };
      })
      .filter(
        (p) =>
          Boolean(p.email) &&
          (p.displayName.toLowerCase().includes(q) || p.email.toLowerCase().includes(q))
      );
  }, [friendships, liveProfiles, user?.uid, recipientQuery]);

  const friendByUid = useMemo(() => {
    const map = new Map<string, (typeof friends)[number]>();
    for (const f of friends) map.set(f.uid, f);
    return map;
  }, [friends]);

  const matchingUnselectedFriends = useMemo(() => {
    const q = recipientQuery.trim().toLowerCase();
    return friends.filter((f) => {
      if (selectedUids.includes(f.uid)) return false;
      if (!q) return true;
      return (
        f.displayName.toLowerCase().includes(q) ||
        f.email.toLowerCase().includes(q)
      );
    });
  }, [friends, selectedUids, recipientQuery]);

  const matchingSelectedFriends = useMemo(() => {
    const q = recipientQuery.trim().toLowerCase();
    if (!q) return [];
    return friends.filter(
      (f) =>
        selectedUids.includes(f.uid) &&
        (f.displayName.toLowerCase().includes(q) || f.email.toLowerCase().includes(q))
    );
  }, [friends, selectedUids, recipientQuery]);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [matchingUnselectedFriends.length, recipientQuery]);

  useEffect(() => {
    const trimmed = recipientQuery.trim().toLowerCase();
    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
    const alreadyKnown = friendships.some((f) => {
      if (!user?.uid || f.status === 'removed') return false;
      const otherUid = f.users.find((id) => id !== user.uid) || '';
      const email = (liveProfiles[otherUid]?.email || f.profiles?.[otherUid]?.email || '').toLowerCase();
      return email === trimmed;
    });

    if (!looksLikeEmail || alreadyKnown || trimmed === user?.email?.toLowerCase()) {
      setEmailMatch(null);
      setLookingUpEmail(false);
      return;
    }

    let cancelled = false;
    setLookingUpEmail(true);
    const timer = setTimeout(async () => {
      const profile = await socialService.lookupDirectoryByEmail(trimmed);
      if (!cancelled) {
        setEmailMatch(profile);
        setLookingUpEmail(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [recipientQuery, friendships, liveProfiles, user?.uid, user?.email]);

  if (!isOpen) return null;

  const isRequestAlreadyQueued = (uid: string, email: string) =>
    queuedRequests.some(
      (r) => r.uid === uid || r.email.toLowerCase() === email.toLowerCase()
    );

  const selectRecipient = (uid: string) => {
    if (!selectedUids.includes(uid)) {
      setSelectedUids((prev) => [...prev, uid]);
    }
    setRecipientQuery('');
    setIsDropdownOpen(false);
    inputRef.current?.focus();
  };

  const removeRecipient = (uid: string) => {
    setSelectedUids((prev) => prev.filter((id) => id !== uid));
    inputRef.current?.focus();
  };

  const queueRequestRecipient = (profile: DirectoryProfile) => {
    if (!isRequestAlreadyQueued(profile.uid, profile.email)) {
      setQueuedRequests((prev) => [...prev, profile]);
    }
    setRecipientQuery('');
    setEmailMatch(null);
    setIsDropdownOpen(false);
    inputRef.current?.focus();
  };

  const removeQueuedRequest = (uid: string) => {
    setQueuedRequests((prev) => prev.filter((r) => r.uid !== uid));
    inputRef.current?.focus();
  };

  const handleComposeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !recipientQuery) {
      if (queuedRequests.length > 0) {
        e.preventDefault();
        setQueuedRequests((prev) => prev.slice(0, -1));
        return;
      }
      if (selectedUids.length > 0) {
        e.preventDefault();
        setSelectedUids((prev) => prev.slice(0, -1));
        return;
      }
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (matchingUnselectedFriends.length > 0) {
        const target =
          matchingUnselectedFriends[highlightedIdx] || matchingUnselectedFriends[0];
        if (target) {
          selectRecipient(target.uid);
          return;
        }
      }
      if (emailMatch && !isRequestAlreadyQueued(emailMatch.uid, emailMatch.email)) {
        queueRequestRecipient(emailMatch);
        return;
      }
      if (!isDropdownOpen) {
        setIsDropdownOpen(true);
      }
      return;
    }

    if (!isDropdownOpen && e.key === 'ArrowDown') {
      if (matchingUnselectedFriends.length > 0 || emailMatch) {
        setIsDropdownOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown' && matchingUnselectedFriends.length > 0) {
      e.preventDefault();
      setHighlightedIdx((idx) => (idx + 1) % matchingUnselectedFriends.length);
    } else if (e.key === 'ArrowUp' && matchingUnselectedFriends.length > 0) {
      e.preventDefault();
      setHighlightedIdx(
        (idx) =>
          (idx - 1 + matchingUnselectedFriends.length) % matchingUnselectedFriends.length
      );
    } else if (e.key === 'Tab' && matchingUnselectedFriends.length > 0 && isDropdownOpen) {
      e.preventDefault();
      const target =
        matchingUnselectedFriends[highlightedIdx] || matchingUnselectedFriends[0];
      if (target) selectRecipient(target.uid);
    }
  };

  const handleAcceptPendingInline = async (p: (typeof pendingMatches)[number]) => {
    setAddingFriend(true);
    setStatusMsg(null);
    try {
      await socialService.acceptFriendRequest(p.pairId, {
        requesterEmail: p.email,
        requesterName: p.displayName,
        responderName: user?.displayName || user?.email || 'Your friend',
      });
      selectRecipient(p.uid);
    } catch (err: any) {
      setStatusMsg({
        type: 'err',
        text: err?.message || 'Could not accept friend request.',
      });
    } finally {
      setAddingFriend(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || (selectedUids.length === 0 && queuedRequests.length === 0)) return;

    setSending(true);
    setStatusMsg(null);

    const senderProfile: DirectoryProfile = {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || null,
      photoURL: user.photoURL || null,
    };

    let suggestionsSent = 0;
    let requestsSent = 0;
    let requestsAutoAccepted = 0;
    const errors: string[] = [];

    if (selectedUids.length > 0) {
      try {
        suggestionsSent = await socialService.sendMovieSuggestions(
          senderProfile,
          selectedUids,
          media,
          note
        );
        setSelectedUids([]);
      } catch (err: any) {
        errors.push(err?.message || 'Could not send movie suggestion.');
      }
    }

    if (queuedRequests.length > 0) {
      const results = await Promise.allSettled(
        queuedRequests.map((target) =>
          socialService.sendFriendRequestByEmail(senderProfile, target.email)
        )
      );
      const remainingFailed: DirectoryProfile[] = [];
      results.forEach((res, idx) => {
        if (res.status === 'fulfilled') {
          if (res.value.autoAccepted) {
            requestsAutoAccepted += 1;
          } else {
            requestsSent += 1;
          }
        } else {
          remainingFailed.push(queuedRequests[idx]);
          errors.push(
            (res.reason as any)?.message ||
              `Could not send request to ${queuedRequests[idx].email}.`
          );
        }
      });
      setQueuedRequests(remainingFailed);
    }

    setSending(false);

    if (errors.length > 0 && suggestionsSent === 0 && requestsSent === 0 && requestsAutoAccepted === 0) {
      setStatusMsg({ type: 'err', text: errors[0] });
      return;
    }

    const parts: string[] = [];
    if (suggestionsSent > 0) {
      parts.push(
        suggestionsSent === 1 ? 'suggestion sent to 1 friend' : `suggestions sent to ${suggestionsSent} friends`
      );
    }
    if (requestsSent > 0) {
      parts.push(
        requestsSent === 1 ? '1 friend request sent' : `${requestsSent} friend requests sent`
      );
    }
    if (requestsAutoAccepted > 0) {
      parts.push(`connected with ${requestsAutoAccepted}`);
    }

    const summaryText = parts.join(' & ');
    const capitalized = summaryText
      ? summaryText.charAt(0).toUpperCase() + summaryText.slice(1) + '.'
      : 'Done.';

    if (errors.length > 0) {
      setStatusMsg({ type: 'err', text: `${capitalized} (${errors[0]})` });
      return;
    }

    setStatusMsg({ type: 'ok', text: capitalized });
    setTimeout(() => onClose(), 850);
  };

  const totalFriendsCount = selectedUids.length;
  const totalRequestsCount = queuedRequests.length;
  const hasAnyQueued = totalFriendsCount > 0 || totalRequestsCount > 0;

  const primaryButtonLabel = (() => {
    if (sending) return 'Sending...';
    if (totalFriendsCount > 0 && totalRequestsCount > 0) {
      const sLabel = `${totalFriendsCount} ${totalFriendsCount === 1 ? 'Suggestion' : 'Suggestions'}`;
      const rLabel = `${totalRequestsCount} ${totalRequestsCount === 1 ? 'Request' : 'Requests'}`;
      return `Send ${sLabel} & ${rLabel}`;
    }
    if (totalRequestsCount > 0) {
      return totalRequestsCount === 1
        ? 'Send Friend Request'
        : `Send ${totalRequestsCount} Friend Requests`;
    }
    if (totalFriendsCount > 1) {
      return `Send to ${totalFriendsCount} Friends`;
    }
    return 'Send Suggestion';
  })();

  const showDropdown =
    isDropdownOpen &&
    (matchingUnselectedFriends.length > 0 ||
      matchingSelectedFriends.length > 0 ||
      pendingMatches.length > 0 ||
      removedMatches.length > 0 ||
      lookingUpEmail ||
      Boolean(emailMatch) ||
      friends.length === 0);

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 pt-11 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in select-none"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Suggest ${media.title}`}
        className="w-full sm:max-w-md max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#0b0b11] border border-white/12 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Title Preview */}
        <div className="px-5 py-4 border-b border-white/8 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={getImageUrl(media.posterPath, 'w500')}
              alt={media.title}
              className="w-9 h-12 rounded-md object-cover shrink-0 bg-zinc-900"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-zinc-400">Suggest to a friend</p>
              <h3 className="text-sm font-bold text-white truncate">{media.title}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.14] text-zinc-400 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Compose Body */}
        <form
          onSubmit={handleSend}
          className="p-5 space-y-4 flex-1 min-h-0 overflow-y-auto custom-scrollbar"
        >
          {/* Unified Gmail-style "To:" Field supporting both Friend Chips and Non-Friend Request Chips */}
          <div ref={containerRef} className="relative">
            <div
              onClick={() => {
                inputRef.current?.focus();
                setIsDropdownOpen(true);
              }}
              className="min-h-[42px] max-h-24 overflow-y-auto custom-scrollbar py-1.5 border-b border-white/15 focus-within:border-white/45 transition flex flex-wrap items-center gap-1.5 cursor-text"
            >
              <span className="text-xs font-medium text-zinc-400 pr-1.5 select-none">
                To
              </span>

              {selectedUids.map((uid) => {
                const f = friendByUid.get(uid);
                if (!f) return null;
                return (
                  <span
                    key={uid}
                    className="inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full bg-white/[0.09] border border-white/15 text-xs text-white max-w-[190px]"
                  >
                    <img
                      src={f.photoURL}
                      alt={f.displayName}
                      className="w-5 h-5 rounded-full object-cover shrink-0"
                    />
                    <span className="truncate font-medium">{f.displayName}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeRecipient(uid);
                      }}
                      aria-label={`Remove ${f.displayName}`}
                      className="text-zinc-400 hover:text-white transition cursor-pointer shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                );
              })}

              {queuedRequests.map((reqProfile) => (
                <span
                  key={reqProfile.uid}
                  className="inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full bg-amber-500/12 border border-amber-500/35 text-xs text-amber-200 max-w-[210px]"
                  title="Friend request will be sent"
                >
                  <img
                    src={resolveAvatarUrl(reqProfile.photoURL)}
                    alt={reqProfile.displayName || reqProfile.email}
                    className="w-5 h-5 rounded-full object-cover shrink-0"
                  />
                  <span className="truncate font-medium">
                    {reqProfile.displayName || reqProfile.email}
                  </span>
                  <span className="text-[9px] uppercase tracking-wider text-amber-300 font-bold shrink-0">
                    Req
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeQueuedRequest(reqProfile.uid);
                    }}
                    aria-label={`Remove ${reqProfile.displayName || reqProfile.email}`}
                    className="text-amber-300/70 hover:text-white transition cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              <input
                ref={inputRef}
                type="text"
                value={recipientQuery}
                onFocus={() => setIsDropdownOpen(true)}
                onChange={(e) => {
                  setRecipientQuery(e.target.value);
                  setIsDropdownOpen(true);
                }}
                onKeyDown={handleComposeKeyDown}
                placeholder={
                  !hasAnyQueued
                    ? 'Type a friend name or email...'
                    : 'Add friend or email...'
                }
                className="flex-1 min-w-[130px] bg-transparent py-1 text-xs text-white placeholder-zinc-500 focus:outline-none"
              />
            </div>

            {/* Scrollable Friend & Email Autocomplete List */}
            {showDropdown && (
              <div className="mt-1.5 rounded-xl bg-[#12121b] border border-white/12 shadow-2xl max-h-48 overflow-y-auto custom-scrollbar divide-y divide-white/[0.06]">
                {matchingUnselectedFriends.map((friend, idx) => {
                  const isHighlighted = idx === highlightedIdx;
                  return (
                    <button
                      type="button"
                      key={friend.uid}
                      onMouseEnter={() => setHighlightedIdx(idx)}
                      onClick={() => selectRecipient(friend.uid)}
                      className={`w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                        isHighlighted ? 'bg-white/[0.09]' : 'hover:bg-white/[0.05]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={friend.photoURL}
                          alt={friend.displayName}
                          className="w-8 h-8 rounded-full object-cover ring-1 ring-white/15 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {friend.displayName}
                          </p>
                          {friend.email && (
                            <p className="text-[11px] text-zinc-400 truncate">
                              {friend.email}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-semibold text-emerald-400 shrink-0">
                        Friend
                      </span>
                    </button>
                  );
                })}

                {matchingSelectedFriends.map((friend) => (
                  <div
                    key={friend.uid}
                    className="px-3 py-2.5 flex items-center justify-between gap-3 opacity-75"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={friend.photoURL}
                        alt={friend.displayName}
                        className="w-8 h-8 rounded-full object-cover ring-1 ring-white/15 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {friend.displayName}
                        </p>
                        {friend.email && (
                          <p className="text-[11px] text-zinc-400 truncate">
                            {friend.email}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-semibold text-emerald-400 shrink-0">
                      Friend · Added
                    </span>
                  </div>
                ))}

                {pendingMatches.map((p) => (
                  <div
                    key={p.pairId}
                    className="px-3 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={p.photoURL}
                        alt={p.displayName}
                        className="w-8 h-8 rounded-full object-cover ring-1 ring-white/15 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {p.displayName}
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate">
                          {p.email}
                          {!p.isIncoming ? ' · Still waiting to accept' : ' · Sent you a request'}
                        </p>
                      </div>
                    </div>
                    {p.isIncoming ? (
                      <button
                        type="button"
                        disabled={addingFriend}
                        onClick={() => handleAcceptPendingInline(p)}
                        className="px-2.5 py-1 rounded-full bg-white text-black hover:bg-zinc-200 text-[10px] font-semibold transition cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        {addingFriend ? '...' : 'Accept'}
                      </button>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-[10px] font-semibold text-amber-300 shrink-0">
                        Still waiting
                      </span>
                    )}
                  </div>
                ))}

                {removedMatches.map((r) => {
                  const queued = isRequestAlreadyQueued(r.uid, r.email);
                  return (
                    <button
                      type="button"
                      key={r.pairId}
                      disabled={queued}
                      onClick={() =>
                        !queued &&
                        queueRequestRecipient({
                          uid: r.uid,
                          email: r.email,
                          displayName: r.displayName,
                          photoURL: r.photoURL,
                        })
                      }
                      className={`w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left transition ${
                        queued ? 'opacity-75 cursor-default' : 'hover:bg-white/[0.06] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={resolveAvatarUrl(r.photoURL)}
                          alt={r.displayName}
                          className="w-8 h-8 rounded-full object-cover ring-1 ring-white/15 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {r.displayName}
                          </p>
                          <p className="text-[11px] text-amber-300/90 truncate">
                            {r.email} · {r.removedByOther ? 'Removed you from friends' : 'Previously removed'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold shrink-0 border ${
                          queued
                            ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                            : 'bg-white text-black border-transparent'
                        }`}
                      >
                        {queued ? 'Request · Added' : '+ Queue request'}
                      </span>
                    </button>
                  );
                })}

                {lookingUpEmail && (
                  <div className="px-3 py-2.5 text-xs text-zinc-400">
                    Looking up {recipientQuery.trim()}...
                  </div>
                )}

                {!lookingUpEmail &&
                  emailMatch &&
                  !removedMatches.some((r) => r.uid === emailMatch.uid) && (() => {
                  const queued = isRequestAlreadyQueued(emailMatch.uid, emailMatch.email);
                  const removedByTarget = friendships.some(
                    (f) =>
                      f.status === 'removed' &&
                      f.users.includes(emailMatch.uid) &&
                      Boolean(f.removedByUid) &&
                      f.removedByUid !== user?.uid
                  );
                  return (
                    <button
                      type="button"
                      disabled={queued}
                      onClick={() => !queued && queueRequestRecipient(emailMatch)}
                      className={`w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left transition ${
                        queued ? 'opacity-75 cursor-default' : 'hover:bg-white/[0.06] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={resolveAvatarUrl(emailMatch.photoURL)}
                          alt={emailMatch.displayName || emailMatch.email}
                          className="w-8 h-8 rounded-full object-cover ring-1 ring-white/15 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {emailMatch.displayName || emailMatch.email}
                          </p>
                          <p className="text-[11px] text-zinc-400 truncate">
                            {emailMatch.email} ·{' '}
                            {removedByTarget ? 'Removed you from friends' : 'Not a friend yet'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold shrink-0 border ${
                          queued
                            ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                            : 'bg-white text-black border-transparent'
                        }`}
                      >
                        {queued ? 'Request · Added' : '+ Queue request'}
                      </span>
                    </button>
                  );
                })()}

                {!lookingUpEmail &&
                  !emailMatch &&
                  pendingMatches.length === 0 &&
                  removedMatches.length === 0 &&
                  matchingUnselectedFriends.length === 0 &&
                  matchingSelectedFriends.length === 0 &&
                  friends.length === 0 && (
                    <div className="px-3 py-3 text-xs text-zinc-400 leading-relaxed">
                      Type a friend&apos;s full Cinema email to queue a friend request.
                    </div>
                  )}
              </div>
            )}
          </div>

          {/* Contextual Summary When Mixed, Request-Only, or Waiting */}
          {(() => {
            const hasWaitingMatch = pendingMatches.some((p) => !p.isIncoming);
            if (totalFriendsCount > 0 && totalRequestsCount > 0) {
              return (
                <p className="text-[11px] text-zinc-300 leading-relaxed">
                  Sending movie suggestion to{' '}
                  <span className="text-white font-semibold">{totalFriendsCount}</span>{' '}
                  {totalFriendsCount === 1 ? 'friend' : 'friends'}, plus friend{' '}
                  {totalRequestsCount === 1 ? 'request' : 'requests'} to{' '}
                  <span className="text-amber-300 font-semibold">{totalRequestsCount}</span>{' '}
                  {totalRequestsCount === 1 ? 'person' : 'people'} (suggestions unlock once accepted).
                </p>
              );
            }
            if (totalRequestsCount > 0 && totalFriendsCount === 0) {
              return (
                <p className="text-[11px] text-amber-300/90 leading-relaxed">
                  Sending friend {totalRequestsCount === 1 ? 'request' : 'requests'} only. Once they accept, you can send them movie suggestions.
                </p>
              );
            }
            if (totalFriendsCount === 0 && hasWaitingMatch) {
              return (
                <p className="text-[11px] text-amber-300/90">
                  Still waiting for them to accept your friend request — you can send suggestions once connected.
                </p>
              );
            }
            return null;
          })()}

          {/* Optional Short Note (applies to Friend suggestions) */}
          {totalFriendsCount > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <label htmlFor="suggest-note">
                  Note for {totalFriendsCount === 1 ? 'friend' : 'friends'} (optional)
                </label>
                <span className="font-mono text-zinc-500">{note.length}/240</span>
              </div>
              <textarea
                id="suggest-note"
                rows={2}
                maxLength={240}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Write a quick note about why they should watch..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 focus:border-white/30 focus:outline-none text-xs text-white placeholder-zinc-500 resize-none"
              />
            </div>
          )}

          {statusMsg && (
            <p
              className={`text-xs ${
                statusMsg.type === 'ok' ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {statusMsg.text}
            </p>
          )}

          <button
            type="submit"
            disabled={sending || !hasAnyQueued}
            className="w-full py-2.5 rounded-full btn-cinema-red text-white text-xs sm:text-sm font-semibold transition disabled:opacity-45 cursor-pointer"
          >
            {primaryButtonLabel}
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
};
