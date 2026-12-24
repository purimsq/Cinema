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

interface SocialStore {
  friendships: FriendshipRecord[];
  suggestions: FriendSuggestion[];
  liveProfiles: Record<string, DirectoryProfile>;
  isDrawerOpen: boolean;
  activeTab: InboxTab;
  listeningUid: string | null;

  openDrawer: (tab?: InboxTab) => void;
  closeDrawer: () => void;
  setActiveTab: (tab: InboxTab) => void;
  clearSocialState: () => void;
  setData: (
    patch: Partial<Pick<SocialStore, 'friendships' | 'suggestions' | 'liveProfiles'>>
  ) => void;
}

export const useSocialStore = create<SocialStore>((set) => ({
  friendships: [],
  suggestions: [],
  liveProfiles: {},
  isDrawerOpen: false,
  activeTab: 'inbox',
  listeningUid: null,

  openDrawer: (tab = 'inbox') => set({ isDrawerOpen: true, activeTab: tab }),
  closeDrawer: () => set({ isDrawerOpen: false }),
  setActiveTab: (activeTab) => set({ activeTab }),
  clearSocialState: () =>
    set({
      friendships: [],
      suggestions: [],
      liveProfiles: {},
      isDrawerOpen: false,
      listeningUid: null,
    }),
  setData: (patch) => set((state) => ({ ...state, ...patch })),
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
        useSocialStore.setState((state) => ({
          liveProfiles: {
            ...state.liveProfiles,
            [data.uid]: data,
          },
        }));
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
  if (!uid || !auth.currentUser || auth.currentUser.uid !== uid) return;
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
      useSocialStore.getState().setData({ friendships: records });
      syncFriendProfileListeners(records, uid);
    },
    (err) => {
      console.warn('[Social] Friendships listener notice:', err?.code || err);
      // Allow future startSocialListeners/refreshSocialData calls to recover cleanly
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
      useSocialStore.getState().setData({ suggestions: items });
    },
    (err) => {
      console.warn('[Social] Suggestions listener notice:', err?.code || err);
      useSocialStore.setState({ listeningUid: null });
    }
  );
}

/**
 * Ensures listeners are active and performs a quick fresh read (recovers seamlessly
 * after OS sleep, temporary network drops, or delayed auth restoration).
 */
export async function refreshSocialData(uid?: string | null) {
  const targetUid = uid || auth.currentUser?.uid;
  if (!targetUid || !auth.currentUser || auth.currentUser.uid !== targetUid) return;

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
    useSocialStore.getState().setData({ friendships: records, suggestions: items });
    syncFriendProfileListeners(records, targetUid);
  } catch {
    // Ignore transient network errors; onSnapshot remains primary
  }
}

export function stopSocialListeners() {
  teardownListenersOnly();
  useSocialStore.getState().clearSocialState();
}
