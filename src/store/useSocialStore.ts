import { create } from 'zustand';
import {
  auth,
  db,
  doc,
  collection,
  query,
  where,
  limit,
  getDocs,
  onSnapshot,
} from '../services/firebase';
import { DirectoryProfile, FriendSuggestion, FriendshipRecord } from '../types/social';

export type InboxTab = 'inbox' | 'friends';

const SOCIAL_CACHE_PREFIX = 'cinema_social_cache_v1_';

function socialCacheKey(uid: string): string {
  return `${SOCIAL_CACHE_PREFIX}${uid}`;
}

function getCachedActiveUid(): string | null {
  try {
    const raw = localStorage.getItem('cinema_auth_user');
    if (raw) {
      const parsed = JSON.parse(raw);
      return typeof parsed?.uid === 'string' ? parsed.uid : null;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

interface SocialCachePayload {
  friendships: FriendshipRecord[];
  suggestions: FriendSuggestion[];
  liveProfiles: Record<string, DirectoryProfile>;
}

function readSocialCache(uid: string | null): SocialCachePayload {
  if (!uid) {
    return { friendships: [], suggestions: [], liveProfiles: {} };
  }
  try {
    const raw = localStorage.getItem(socialCacheKey(uid));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SocialCachePayload>;
      return {
        friendships: Array.isArray(parsed.friendships) ? parsed.friendships : [],
        suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
        liveProfiles:
          parsed.liveProfiles && typeof parsed.liveProfiles === 'object'
            ? parsed.liveProfiles
            : {},
      };
    }
  } catch {
    // Ignore malformed cache
  }
  return { friendships: [], suggestions: [], liveProfiles: {} };
}

function writeSocialCache(uid: string | null | undefined, payload: SocialCachePayload) {
  if (!uid) return;
  try {
    localStorage.setItem(socialCacheKey(uid), JSON.stringify(payload));
  } catch {
    // Ignore quota errors
  }
}

interface SocialStore {
  friendships: FriendshipRecord[];
  suggestions: FriendSuggestion[];
  liveProfiles: Record<string, DirectoryProfile>;
  cachedUid: string | null;
  isDrawerOpen: boolean;
  activeTab: InboxTab;
  listeningUid: string | null;

  openDrawer: (tab?: InboxTab) => void;
  closeDrawer: () => void;
  setActiveTab: (tab: InboxTab) => void;
  hydrateForUser: (uid?: string | null) => void;
  clearSocialState: (clearUid?: string | null) => void;
  setData: (
    patch: Partial<Pick<SocialStore, 'friendships' | 'suggestions' | 'liveProfiles'>>,
    uidOverride?: string | null
  ) => void;
}

const initialUid = getCachedActiveUid();
const initialCache = readSocialCache(initialUid);

export const useSocialStore = create<SocialStore>((set, get) => ({
  friendships: initialCache.friendships,
  suggestions: initialCache.suggestions,
  liveProfiles: initialCache.liveProfiles,
  cachedUid: initialUid,
  isDrawerOpen: false,
  activeTab: 'inbox',
  listeningUid: null,

  openDrawer: (tab = 'inbox') => set({ isDrawerOpen: true, activeTab: tab }),
  closeDrawer: () => set({ isDrawerOpen: false }),
  setActiveTab: (activeTab) => set({ activeTab }),

  hydrateForUser: (uid) => {
    if (!uid) return;
    if (get().cachedUid === uid) return;
    const snap = readSocialCache(uid);
    set({
      cachedUid: uid,
      friendships: snap.friendships,
      suggestions: snap.suggestions,
      liveProfiles: snap.liveProfiles,
    });
  },

  clearSocialState: (clearUid) => {
    const targetUid = clearUid || get().cachedUid || get().listeningUid;
    if (targetUid) {
      try {
        localStorage.removeItem(socialCacheKey(targetUid));
      } catch {
        // Ignore storage error
      }
    }
    set({
      friendships: [],
      suggestions: [],
      liveProfiles: {},
      cachedUid: null,
      isDrawerOpen: false,
      listeningUid: null,
    });
  },

  setData: (patch, uidOverride) =>
    set((state) => {
      const next: SocialCachePayload = {
        friendships: patch.friendships ?? state.friendships,
        suggestions: patch.suggestions ?? state.suggestions,
        liveProfiles: patch.liveProfiles ?? state.liveProfiles,
      };
      const targetUid = uidOverride || state.listeningUid || state.cachedUid || getCachedActiveUid();
      writeSocialCache(targetUid, next);
      return {
        ...next,
        cachedUid: targetUid || state.cachedUid,
      };
    }),
}));

let unsubFriendships: (() => void) | null = null;
let unsubSuggestions: (() => void) | null = null;
const profileUnsubs = new Map<string, () => void>();

function syncFriendProfileListeners(records: FriendshipRecord[], selfUid: string) {
  const neededEmails = new Set<string>();

  for (const record of records) {
    const otherUid = record.users.find((id) => id !== selfUid);
    const email = otherUid ? record.profiles?.[otherUid]?.email : '';
    const cleanEmail = (email || '').trim().toLowerCase();
    if (cleanEmail && cleanEmail.includes('@')) {
      neededEmails.add(cleanEmail);
    }
  }

  for (const [email, unsub] of profileUnsubs.entries()) {
    if (!neededEmails.has(email)) {
      unsub();
      profileUnsubs.delete(email);
    }
  }

  for (const email of neededEmails) {
    if (profileUnsubs.has(email)) continue;
    const unsub = onSnapshot(
      doc(db, 'userDirectory', email),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as DirectoryProfile;
        if (!data?.uid) return;
        const state = useSocialStore.getState();
        const nextProfiles = {
          ...state.liveProfiles,
          [data.uid]: data,
        };
        state.setData({ liveProfiles: nextProfiles }, selfUid);
      },
      () => {
        // Ignore transient offline/permission notices
      }
    );
    profileUnsubs.set(email, unsub);
  }
}

function toMillisSafe(ts: any): number {
  if (!ts) return Date.now();
  if (typeof ts?.toMillis === 'function') return ts.toMillis();
  if (typeof ts?.seconds === 'number') return ts.seconds * 1000;
  return Date.now();
}

function mapFriendshipsDocs(docs: any[], uid: string): FriendshipRecord[] {
  return docs
    .map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        users: data.users || [uid, uid],
        requesterUid: data.requesterUid || '',
        recipientUid: data.recipientUid || '',
        status: data.status || 'pending',
        removedByUid: data.removedByUid || null,
        profiles: data.profiles || {},
        createdAtMs: toMillisSafe(data.createdAt),
      } as FriendshipRecord;
    })
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

function mapSuggestionsDocs(docs: any[], uid: string): FriendSuggestion[] {
  return docs
    .map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        fromUid: data.fromUid || '',
        fromName: data.fromName || 'Friend',
        fromPhoto: data.fromPhoto || null,
        toUid: data.toUid || uid,
        media: data.media,
        note: data.note || '',
        seen: Boolean(data.seen),
        createdAtMs: toMillisSafe(data.createdAt),
      } as FriendSuggestion;
    })
    .filter((s) => Boolean(s.media && s.media.id))
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

function teardownListenersOnly() {
  if (unsubFriendships) {
    unsubFriendships();
    unsubFriendships = null;
  }
  if (unsubSuggestions) {
    unsubSuggestions();
    unsubSuggestions = null;
  }
  for (const unsub of profileUnsubs.values()) {
    unsub();
  }
  profileUnsubs.clear();
  useSocialStore.setState({ listeningUid: null });
}

export function startSocialListeners(uid: string) {
  if (!uid) return;
  useSocialStore.getState().hydrateForUser(uid);

  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  if (useSocialStore.getState().listeningUid === uid && unsubFriendships && unsubSuggestions) {
    return;
  }

  teardownListenersOnly();
  useSocialStore.setState({ listeningUid: uid });

  const fQuery = query(
    collection(db, 'friendships'),
    where('users', 'array-contains', uid),
    limit(150)
  );
  unsubFriendships = onSnapshot(
    fQuery,
    (snap) => {
      const records = mapFriendshipsDocs(snap.docs, uid);
      useSocialStore.getState().setData({ friendships: records }, uid);
      syncFriendProfileListeners(records, uid);
    },
    (err) => {
      console.warn('[Social] Friendships listener notice:', err?.code || err);
      useSocialStore.setState({ listeningUid: null });
    }
  );

  const sQuery = query(
    collection(db, 'suggestions'),
    where('toUid', '==', uid),
    limit(250)
  );
  unsubSuggestions = onSnapshot(
    sQuery,
    (snap) => {
      const items = mapSuggestionsDocs(snap.docs, uid);
      useSocialStore.getState().setData({ suggestions: items }, uid);
    },
    (err) => {
      console.warn('[Social] Suggestions listener notice:', err?.code || err);
      useSocialStore.setState({ listeningUid: null });
    }
  );
}

/**
 * Ensures listeners are active and performs a fresh Firestore sync
 * (keeping localStorage cache and all devices aligned).
 */
export async function refreshSocialData(uid?: string | null) {
  const targetUid = uid || auth.currentUser?.uid;
  if (!targetUid) return;
  useSocialStore.getState().hydrateForUser(targetUid);

  if (!auth.currentUser || auth.currentUser.uid !== targetUid) return;
  startSocialListeners(targetUid);

  try {
    const [fSnap, sSnap] = await Promise.all([
      getDocs(
        query(collection(db, 'friendships'), where('users', 'array-contains', targetUid), limit(150))
      ),
      getDocs(
        query(collection(db, 'suggestions'), where('toUid', '==', targetUid), limit(250))
      ),
    ]);
    const records = mapFriendshipsDocs(fSnap.docs, targetUid);
    const items = mapSuggestionsDocs(sSnap.docs, targetUid);
    useSocialStore.getState().setData({ friendships: records, suggestions: items }, targetUid);
    syncFriendProfileListeners(records, targetUid);
  } catch {
    // Ignore transient network errors; cached localStorage state remains intact and onSnapshot will sync
  }
}

export function stopSocialListeners(clearUid?: string | null) {
  teardownListenersOnly();
  useSocialStore.getState().clearSocialState(clearUid);
}
