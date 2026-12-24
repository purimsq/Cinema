import {
  auth,
  db,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  collection,
  serverTimestamp,
} from './firebase';
import { MediaItem } from '../types/cinema';
import {
  DirectoryProfile,
  FriendSuggestion,
  GroupedSuggestion,
  SuggestedMediaSnapshot,
} from '../types/social';
import { toPortableAvatarUrl } from '../utils/avatars';
import { getImageUrl } from './tmdb';
import { otpService } from './otpService';
import { useSocialStore } from '../store/useSocialStore';

export function pairDocId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}_${uidB}` : `${uidB}_${uidA}`;
}

export function formatRelativeTime(tsMs: number): string {
  if (!tsMs) return 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - tsMs) / 1000));
  if (diffSec < 45) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(tsMs).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function groupSuggestionsByMedia(items: FriendSuggestion[]): GroupedSuggestion[] {
  const map = new Map<string, GroupedSuggestion>();

  for (const s of items) {
    const key = `${s.media.mediaType}-${s.media.id}`;
    const existing = map.get(key);
    const senderEntry = {
      suggestionId: s.id,
      fromUid: s.fromUid,
      fromName: s.fromName,
      fromPhoto: s.fromPhoto,
      note: s.note,
      seen: s.seen,
      createdAtMs: s.createdAtMs,
    };

    if (!existing) {
      map.set(key, {
        key,
        media: s.media,
        latestAtMs: s.createdAtMs,
        hasUnseen: !s.seen,
        senders: [senderEntry],
      });
    } else {
      existing.senders.push(senderEntry);
      if (s.createdAtMs > existing.latestAtMs) existing.latestAtMs = s.createdAtMs;
      if (!s.seen) existing.hasUnseen = true;
    }
  }

  return Array.from(map.values())
    .map((g) => ({
      ...g,
      senders: g.senders.sort((a, b) => b.createdAtMs - a.createdAtMs),
    }))
    .sort((a, b) => b.latestAtMs - a.latestAtMs);
}

function sanitizePhotoUrl(photo?: string | null): string | null {
  return toPortableAvatarUrl(photo);
}

export const socialService = {
  /**
   * Exact-email lookup in /userDirectory/{emailLower} for live compose preview.
   */
  async lookupDirectoryByEmail(emailRaw: string): Promise<DirectoryProfile | null> {
    const cleanEmail = emailRaw.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !auth.currentUser) return null;
    try {
      const snap = await getDoc(doc(db, 'userDirectory', cleanEmail));
      if (!snap.exists()) return null;
      return snap.data() as DirectoryProfile;
    } catch {
      return null;
    }
  },
  /**
   * Publishes minimal public lookup info to /userDirectory/{emailLower}
   * so friends can add each other by exact email without exposing private user data.
   */
  async syncDirectoryProfile(profile: {
    uid: string;
    email?: string | null;
    displayName?: string | null;
    photoURL?: string | null;
  }): Promise<void> {
    const cleanEmail = (profile.email || '').trim().toLowerCase();
    if (!cleanEmail || !auth.currentUser || auth.currentUser.uid !== profile.uid) return;

    try {
      await setDoc(
        doc(db, 'userDirectory', cleanEmail),
        {
          uid: profile.uid,
          email: cleanEmail,
          displayName: (profile.displayName || cleanEmail.split('@')[0]).slice(0, 120),
          photoURL: sanitizePhotoUrl(profile.photoURL),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('[Social] Directory profile sync notice:', err);
    }
  },

  /**
   * Looks up a registered Cinema user by exact email and creates a pending friendship.
   */
  async sendFriendRequestByEmail(
    currentUser: DirectoryProfile,
    targetEmailRaw: string
  ): Promise<{ autoAccepted: boolean; removedBefore: boolean; targetName: string }> {
    const cleanEmail = targetEmailRaw.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Enter a valid email address.');
    }

    if (!auth.currentUser || auth.currentUser.uid !== currentUser.uid) {
      throw new Error('Cloud session required. Please sign in with your password first.');
    }

    const dirSnap = await getDoc(doc(db, 'userDirectory', cleanEmail));
    if (!dirSnap.exists()) {
      throw new Error('No Cinema member found with that email yet.');
    }

    const target = dirSnap.data() as DirectoryProfile;
    if (target.uid === currentUser.uid) {
      throw new Error('You cannot add yourself as a friend.');
    }

    const pairId = pairDocId(currentUser.uid, target.uid);
    const pairRef = doc(db, 'friendships', pairId);
    const existingSnap = await getDoc(pairRef);

    const freshProfiles = {
      [currentUser.uid]: {
        uid: currentUser.uid,
        email: (currentUser.email || '').toLowerCase(),
        displayName: (currentUser.displayName || 'Cinema Member').slice(0, 120),
        photoURL: sanitizePhotoUrl(currentUser.photoURL),
      },
      [target.uid]: {
        uid: target.uid,
        email: target.email,
        displayName: (target.displayName || target.email.split('@')[0]).slice(0, 120),
        photoURL: sanitizePhotoUrl(target.photoURL),
      },
    };

    if (existingSnap.exists()) {
      const existing = existingSnap.data() as any;
      if (existing.status === 'accepted') {
        throw new Error(`You're already friends with ${target.displayName || target.email}.`);
      }
      if (existing.status === 'pending') {
        if (existing.requesterUid === currentUser.uid) {
          throw new Error('Friend request already sent. Still waiting for them to accept.');
        }
        // Incoming request from target already exists — accept immediately
        await updateDoc(pairRef, {
          status: 'accepted',
          updatedAt: serverTimestamp(),
        });
        if (target.email) {
          otpService
            .sendFriendStatusEmail({
              toEmail: target.email,
              requesterName: target.displayName || '',
              responderName: currentUser.displayName || currentUser.email || 'Your friend',
              status: 'accepted',
            })
            .catch(() => {});
        }
        return {
          autoAccepted: true,
          removedBefore: false,
          targetName: target.displayName || target.email,
        };
      }
      if (existing.status === 'removed') {
        const removedByOther = Boolean(
          existing.removedByUid && existing.removedByUid !== currentUser.uid
        );
        await updateDoc(pairRef, {
          requesterUid: currentUser.uid,
          recipientUid: target.uid,
          status: 'pending',
          removedByUid: null,
          profiles: freshProfiles,
          updatedAt: serverTimestamp(),
        });
        if (target.email) {
          otpService
            .sendFriendStatusEmail({
              toEmail: target.email,
              requesterName: target.displayName || '',
              responderName: currentUser.displayName || currentUser.email || 'A Cinema member',
              status: 'requested',
            })
            .catch(() => {});
        }
        return {
          autoAccepted: false,
          removedBefore: removedByOther,
          targetName: target.displayName || target.email,
        };
      }
    }

    const usersSorted =
      currentUser.uid < target.uid
        ? [currentUser.uid, target.uid]
        : [target.uid, currentUser.uid];

    await setDoc(pairRef, {
      users: usersSorted,
      requesterUid: currentUser.uid,
      recipientUid: target.uid,
      status: 'pending',
      profiles: freshProfiles,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (target.email) {
      otpService
        .sendFriendStatusEmail({
          toEmail: target.email,
          requesterName: target.displayName || '',
          responderName: currentUser.displayName || currentUser.email || 'A Cinema member',
          status: 'requested',
        })
        .catch(() => {});
    }

    return {
      autoAccepted: false,
      removedBefore: false,
      targetName: target.displayName || target.email,
    };
  },

  async acceptFriendRequest(
    pairId: string,
    notify?: { requesterEmail?: string; requesterName?: string; responderName?: string }
  ): Promise<void> {
    await updateDoc(doc(db, 'friendships', pairId), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
    const st = useSocialStore.getState();
    st.setData({
      friendships: st.friendships.map((f) =>
        f.id === pairId ? { ...f, status: 'accepted', removedByUid: null } : f
      ),
    });
    if (notify?.requesterEmail) {
      otpService
        .sendFriendStatusEmail({
          toEmail: notify.requesterEmail,
          requesterName: notify.requesterName,
          responderName: notify.responderName || 'Your friend',
          status: 'accepted',
        })
        .catch(() => {});
    }
  },

  async declineFriendRequest(
    pairId: string,
    notify?: { requesterEmail?: string; requesterName?: string; responderName?: string }
  ): Promise<void> {
    await deleteDoc(doc(db, 'friendships', pairId));
    const st = useSocialStore.getState();
    st.setData({
      friendships: st.friendships.filter((f) => f.id !== pairId),
    });
    if (notify?.requesterEmail) {
      otpService
        .sendFriendStatusEmail({
          toEmail: notify.requesterEmail,
          requesterName: notify.requesterName,
          responderName: notify.responderName || 'Your friend',
          status: 'declined',
        })
        .catch(() => {});
    }
  },

  async removeFriendship(pairId: string, removedByUid?: string): Promise<void> {
    if (removedByUid) {
      try {
        await updateDoc(doc(db, 'friendships', pairId), {
          status: 'removed',
          removedByUid,
          updatedAt: serverTimestamp(),
        });
        const st = useSocialStore.getState();
        st.setData({
          friendships: st.friendships.map((f) =>
            f.id === pairId ? { ...f, status: 'removed', removedByUid } : f
          ),
        });
        return;
      } catch (err: any) {
        // Fallback to delete if older Firestore rules are temporarily still active
        if (err?.code !== 'permission-denied') throw err;
      }
    }
    await deleteDoc(doc(db, 'friendships', pairId));
    const st = useSocialStore.getState();
    st.setData({
      friendships: st.friendships.filter((f) => f.id !== pairId),
    });
  },

  /**
   * Sends a movie or series suggestion (with an optional short note) to one or more accepted friends.
   */
  async sendMovieSuggestions(
    sender: DirectoryProfile,
    recipientUids: string[],
    mediaItem: MediaItem,
    rawNote: string
  ): Promise<number> {
    if (!auth.currentUser || auth.currentUser.uid !== sender.uid) {
      throw new Error('Cloud session required. Please sign in again to send suggestions.');
    }
    if (recipientUids.length === 0) {
      throw new Error('Select at least one friend.');
    }

    const numericId = Math.trunc(Number(mediaItem.id));
    if (!Number.isFinite(numericId) || numericId <= 0) {
      throw new Error('Invalid title ID for suggestion.');
    }

    const note = rawNote.trim().slice(0, 240);
    const snapshot: SuggestedMediaSnapshot = {
      id: numericId,
      mediaType: mediaItem.mediaType || 'movie',
      title: (mediaItem.title || 'Untitled').slice(0, 300),
      posterPath: getImageUrl(mediaItem.posterPath, 'w500').slice(0, 1024),
      backdropPath: mediaItem.backdropPath
        ? getImageUrl(mediaItem.backdropPath, 'original').slice(0, 1024)
        : '',
      releaseDate: (mediaItem.releaseDate || '').slice(0, 32),
      voteAverage:
        typeof mediaItem.voteAverage === 'number' && Number.isFinite(mediaItem.voteAverage)
          ? mediaItem.voteAverage
          : 0,
    };

    try {
      await Promise.all(
        recipientUids.map((toUid) =>
          addDoc(collection(db, 'suggestions'), {
            fromUid: sender.uid,
            fromName: (sender.displayName || sender.email || 'Friend').slice(0, 120),
            fromPhoto: sanitizePhotoUrl(sender.photoURL),
            toUid,
            media: snapshot,
            note,
            seen: false,
            createdAt: serverTimestamp(),
          })
        )
      );
    } catch (err: any) {
      if (err?.code === 'permission-denied') {
        throw new Error(
          'Could not send suggestion — make sure your friend accepted the request and Firestore rules are published.'
        );
      }
      throw err;
    }

    return recipientUids.length;
  },

  async markSuggestionSeen(suggestionId: string): Promise<void> {
    const st = useSocialStore.getState();
    st.setData({
      suggestions: st.suggestions.map((s) =>
        s.id === suggestionId ? { ...s, seen: true } : s
      ),
    });
    try {
      await updateDoc(doc(db, 'suggestions', suggestionId), { seen: true });
    } catch {
      // Ignore transient permission/network errors on mark-read
    }
  },

  async markAllSeen(suggestionIds: string[]): Promise<void> {
    if (suggestionIds.length === 0) return;
    const idSet = new Set(suggestionIds);
    const st = useSocialStore.getState();
    st.setData({
      suggestions: st.suggestions.map((s) =>
        idSet.has(s.id) ? { ...s, seen: true } : s
      ),
    });
    await Promise.all(
      suggestionIds.map(async (id) => {
        try {
          await updateDoc(doc(db, 'suggestions', id), { seen: true });
        } catch {
          // Ignore transient permission/network errors on mark-read
        }
      })
    );
  },

  async dismissSuggestions(suggestionIds: string[]): Promise<void> {
    await Promise.all(suggestionIds.map((id) => deleteDoc(doc(db, 'suggestions', id))));
    const idSet = new Set(suggestionIds);
    const st = useSocialStore.getState();
    st.setData({
      suggestions: st.suggestions.filter((s) => !idSet.has(s.id)),
    });
  },
};

