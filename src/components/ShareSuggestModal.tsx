import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { MediaItem } from '../types/cinema';
import { DirectoryProfile } from '../types/social';
import { useAuthStore } from '../store/useAuthStore';
import { useSocialStore } from '../store/useSocialStore';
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
  const [recipientQuery, setRecipientQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  const [emailMatch, setEmailMatch] = useState<DirectoryProfile | null>(null);
  const [lookingUpEmail, setLookingUpEmail] = useState(false);
  const [addingFriend, setAddingFriend] = useState(false);

  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedUids([]);
    setRecipientQuery('');
    setIsDropdownOpen(false);
    setHighlightedIdx(0);
    setEmailMatch(null);
    setNote('');
    setStatusMsg(null);
    setCopied(false);

    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 40);

    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isDropdownOpen) {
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

  const friendByUid = useMemo(() => {
    const map = new Map<string, (typeof friends)[number]>();
    for (const f of friends) map.set(f.uid, f);
    return map;
  }, [friends]);

  const filteredFriends = useMemo(() => {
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

  // Reset highlight index when list shrinks
  useEffect(() => {
    setHighlightedIdx(0);
  }, [filteredFriends.length, recipientQuery]);

  // Debounced exact-email directory preview when typing an email not yet in accepted friends
  useEffect(() => {
    const trimmed = recipientQuery.trim().toLowerCase();
    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
    const alreadyAccepted = friends.some((f) => f.email.toLowerCase() === trimmed);

    if (!looksLikeEmail || alreadyAccepted || trimmed === user?.email?.toLowerCase()) {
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
  }, [recipientQuery, friends, user?.email]);

  if (!isOpen) return null;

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

  const handleComposeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !recipientQuery && selectedUids.length > 0) {
      e.preventDefault();
      setSelectedUids((prev) => prev.slice(0, -1));
      return;
    }

    if (!isDropdownOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      if (filteredFriends.length > 0) {
        setIsDropdownOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown' && filteredFriends.length > 0) {
      e.preventDefault();
      setHighlightedIdx((idx) => (idx + 1) % filteredFriends.length);
    } else if (e.key === 'ArrowUp' && filteredFriends.length > 0) {
      e.preventDefault();
      setHighlightedIdx((idx) => (idx - 1 + filteredFriends.length) % filteredFriends.length);
    } else if ((e.key === 'Enter' || e.key === 'Tab') && filteredFriends.length > 0 && isDropdownOpen) {
      e.preventDefault();
      const target = filteredFriends[highlightedIdx] || filteredFriends[0];
      if (target) selectRecipient(target.uid);
    }
  };

  const handleQuickAddFromLookup = async (email: string) => {
    if (!user?.uid || !email) return;
    setAddingFriend(true);
    setStatusMsg(null);
    try {
      const res = await socialService.sendFriendRequestByEmail(
        {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || null,
          photoURL: user.photoURL || null,
        },
        email
      );
      setRecipientQuery('');
      setEmailMatch(null);
      setStatusMsg({
        type: 'ok',
        text: res.autoAccepted
          ? `Connected with ${res.targetName}.`
          : `Friend request sent to ${res.targetName}. They can receive suggestions once accepted.`,
      });
    } catch (err: any) {
      setStatusMsg({
        type: 'err',
        text: err?.message || 'Could not add friend.',
      });
    } finally {
      setAddingFriend(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || selectedUids.length === 0) return;

    setSending(true);
    setStatusMsg(null);
    try {
      const count = await socialService.sendMovieSuggestions(
        {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || null,
          photoURL: user.photoURL || null,
        },
        selectedUids,
        media,
        note
      );
      setStatusMsg({
        type: 'ok',
        text: count === 1 ? 'Suggestion sent.' : `Sent to ${count} friends.`,
      });
      setTimeout(() => onClose(), 750);
    } catch (err: any) {
      setStatusMsg({
        type: 'err',
        text: err?.message || 'Failed to send suggestion.',
      });
    } finally {
      setSending(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const showDropdown =
    isDropdownOpen &&
    (filteredFriends.length > 0 ||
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
        <div className="px-5 py-4 border-b border-white/8 flex items-center justify-between gap-3">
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
        <form onSubmit={handleSend} className="p-5 space-y-4 overflow-y-auto scrollbar-none">
          {/* Gmail-style "To:" Recipient Compose Field + Autocomplete */}
          <div ref={containerRef} className="relative">
            <div
              onClick={() => {
                inputRef.current?.focus();
                setIsDropdownOpen(true);
              }}
              className="min-h-[42px] py-1.5 border-b border-white/15 focus-within:border-white/45 transition flex flex-wrap items-center gap-1.5 cursor-text"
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
                  selectedUids.length === 0
                    ? 'Type a friend name or email...'
                    : 'Add another...'
                }
                className="flex-1 min-w-[130px] bg-transparent py-1 text-xs text-white placeholder-zinc-500 focus:outline-none"
              />
            </div>

            {/* Gmail-style Autocomplete Suggestion Popover */}
            {showDropdown && (
              <div className="mt-1.5 rounded-xl bg-[#12121b] border border-white/12 shadow-2xl max-h-52 overflow-y-auto divide-y divide-white/[0.06] scrollbar-none">
                {filteredFriends.map((friend, idx) => {
                  const isHighlighted = idx === highlightedIdx;
                  return (
                    <button
                      type="button"
                      key={friend.uid}
                      onMouseEnter={() => setHighlightedIdx(idx)}
                      onClick={() => selectRecipient(friend.uid)}
                      className={`w-full px-3 py-2.5 flex items-center gap-3 text-left transition cursor-pointer ${
                        isHighlighted ? 'bg-white/[0.09]' : 'hover:bg-white/[0.05]'
                      }`}
                    >
                      <img
                        src={friend.photoURL}
                        alt={friend.displayName}
                        className="w-8 h-8 rounded-full object-cover ring-1 ring-white/15 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-white truncate">
                          {friend.displayName}
                        </p>
                        {friend.email && (
                          <p className="text-[11px] text-zinc-400 truncate">{friend.email}</p>
                        )}
                      </div>
                    </button>
                  );
                })}

                {lookingUpEmail && (
                  <div className="px-3 py-2.5 text-xs text-zinc-400">
                    Looking up {recipientQuery.trim()}...
                  </div>
                )}

                {!lookingUpEmail && emailMatch && (
                  <div className="px-3 py-2.5 flex items-center justify-between gap-3">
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
                          {emailMatch.email} · Not in friends yet
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickAddFromLookup(emailMatch.email)}
                      disabled={addingFriend}
                      className="px-3 py-1 rounded-full bg-white text-black hover:bg-zinc-200 text-[11px] font-semibold transition cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {addingFriend ? '...' : 'Add friend'}
                    </button>
                  </div>
                )}

                {!lookingUpEmail &&
                  !emailMatch &&
                  filteredFriends.length === 0 &&
                  friends.length === 0 && (
                    <div className="px-3 py-3 text-xs text-zinc-400 leading-relaxed">
                      Type a friend&apos;s full Cinema email to send them a friend request, or connect first in the bell menu.
                    </div>
                  )}
              </div>
            )}
          </div>

          {/* Optional Short Note */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <label htmlFor="suggest-note">Note (optional)</label>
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
            disabled={sending || selectedUids.length === 0}
            className="w-full py-2.5 rounded-full btn-cinema-red text-white text-xs sm:text-sm font-semibold transition disabled:opacity-45 cursor-pointer"
          >
            {sending
              ? 'Sending...'
              : selectedUids.length > 1
              ? `Send to ${selectedUids.length} Friends`
              : 'Send Suggestion'}
          </button>
        </form>

        {/* Secondary Copy Link Row */}
        <div className="px-5 py-3 border-t border-white/8 bg-[#08080d] flex items-center justify-between text-xs">
          <span className="text-zinc-500">Or share outside Cinema</span>
          <button
            type="button"
            onClick={handleCopyLink}
            className="font-semibold text-zinc-300 hover:text-white transition cursor-pointer"
          >
            {copied ? 'Link copied' : 'Copy link'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
