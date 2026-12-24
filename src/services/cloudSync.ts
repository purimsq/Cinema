import { db, doc, getDoc, setDoc, serverTimestamp } from './firebase';
import { MediaItem, WatchProgress } from '../types/cinema';
import { useCinemaStore } from '../store/useCinemaStore';
import { socialService } from './socialService';
import { toPortableAvatarUrl } from '../utils/avatars';

export interface CloudUserData {
  uid: string;
  email?: string | null;
  displayName?: string | null;
  photoURL?: string | null;
  watchlist: MediaItem[];
  watchHistory: WatchProgress[];
  updatedAt?: any;
}

let syncTimeout: any = null;

export const cloudSync = {
  /**
   * Fetches user's saved data from Firestore
   */
  async fetchUserData(uid: string): Promise<CloudUserData | null> {
    try {
      const userDocRef = doc(db, 'users', uid);
      const snap = await getDoc(userDocRef);
      if (snap.exists()) {
        return snap.data() as CloudUserData;
      }
      return null;
    } catch (err) {
      console.warn('[CloudSync] Failed to fetch remote user data:', err);
      return null;
    }
  },

  /**
   * Merges remote and local watchlist and watchHistory
   */
  mergeData(
    localWatchlist: MediaItem[],
    remoteWatchlist: MediaItem[],
    localHistory: WatchProgress[],
    remoteHistory: WatchProgress[]
  ): { mergedWatchlist: MediaItem[]; mergedHistory: WatchProgress[] } {
    // 1. Merge Watchlist (by media item ID)
    const watchlistMap = new Map<number, MediaItem>();
    // First insert remote
    (remoteWatchlist || []).forEach((item) => {
      if (item && item.id) watchlistMap.set(item.id, item);
    });
    // Then local (overwriting or keeping latest)
    (localWatchlist || []).forEach((item) => {
      if (item && item.id) watchlistMap.set(item.id, item);
    });
    const mergedWatchlist = Array.from(watchlistMap.values());

    // 2. Merge Continue Watching History (one latest entry per mediaId)
    const historyMap = new Map<string, WatchProgress>();
    const getKey = (p: WatchProgress) => `${p.mediaId}`;

    (remoteHistory || []).forEach((p) => {
      if (p && p.mediaId) historyMap.set(getKey(p), p);
    });

    (localHistory || []).forEach((p) => {
      if (p && p.mediaId) {
        const key = getKey(p);
        const existing = historyMap.get(key);
        if (!existing) {
          historyMap.set(key, p);
        } else {
          // Keep whichever was updated more recently
          if ((p.updatedAt || 0) >= (existing.updatedAt || 0)) {
            historyMap.set(key, p);
          }
        }
      }
    });

    const mergedHistory = Array.from(historyMap.values()).slice(0, 60);

    return { mergedWatchlist, mergedHistory };
  },

  /**
   * Performs a full sync on login or app start:
   * 1. Pulls remote Firestore document
   * 2. Merges with local store
   * 3. Updates local store
   * 4. Updates remote Firestore document
   */
  async syncOnLogin(
    uid: string,
    profile?: { email?: string | null; displayName?: string | null; photoURL?: string | null }
  ): Promise<{ watchlistCount: number; historyCount: number }> {
    try {
      const store = useCinemaStore.getState();
      const localWatchlist = store.watchlist || [];
      const localHistory = store.watchHistory || [];

      const remoteData = await this.fetchUserData(uid);

      if (remoteData) {
        const { mergedWatchlist, mergedHistory } = this.mergeData(
          localWatchlist,
          remoteData.watchlist || [],
          localHistory,
          remoteData.watchHistory || []
        );

        // Update local Zustand store
        store.mergeUserData(mergedWatchlist, mergedHistory);

        // Write merged back to Firestore
        const syncedPhoto =
          toPortableAvatarUrl(profile?.photoURL) ||
          toPortableAvatarUrl(remoteData.photoURL) ||
          null;
        await setDoc(
          doc(db, 'users', uid),
          {
            uid,
            email: profile?.email || remoteData.email || null,
            displayName: profile?.displayName || remoteData.displayName || null,
            photoURL: syncedPhoto,
            watchlist: mergedWatchlist,
            watchHistory: mergedHistory,
            lastSyncedAt: new Date().toISOString(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );

        // Publish safe friend-lookup directory entry in background
        socialService
          .syncDirectoryProfile({
            uid,
            email: profile?.email || remoteData.email || null,
            displayName: profile?.displayName || remoteData.displayName || null,
            photoURL: syncedPhoto,
          })
          .catch(() => {});

        return {
          watchlistCount: mergedWatchlist.length,
          historyCount: mergedHistory.length,
        };
      } else {
        const firstPhoto = toPortableAvatarUrl(profile?.photoURL);
        // First time cloud user: save local data to cloud
        await setDoc(
          doc(db, 'users', uid),
          {
            uid,
            email: profile?.email || null,
            displayName: profile?.displayName || null,
            photoURL: firstPhoto,
            watchlist: localWatchlist,
            watchHistory: localHistory,
            createdAt: serverTimestamp(),
            lastSyncedAt: new Date().toISOString(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );

        socialService
          .syncDirectoryProfile({
            uid,
            email: profile?.email || null,
            displayName: profile?.displayName || null,
            photoURL: firstPhoto,
          })
          .catch(() => {});

        return {
          watchlistCount: localWatchlist.length,
          historyCount: localHistory.length,
        };
      }
    } catch (err) {
      console.warn('[CloudSync] Sync error on login:', err);
      const store = useCinemaStore.getState();
      return {
        watchlistCount: store.watchlist?.length || 0,
        historyCount: store.watchHistory?.length || 0,
      };
    }
  },

  /**
   * Debounced push to cloud when user modifies watchlist or watch progress
   */
  queueCloudSave(uid: string) {
    if (!uid) return;
    if (syncTimeout) clearTimeout(syncTimeout);

    syncTimeout = setTimeout(async () => {
      try {
        const store = useCinemaStore.getState();
        const userDocRef = doc(db, 'users', uid);
        let photoURL: string | undefined;
        try {
          const raw = localStorage.getItem('cinema_auth_user');
          const parsedUrl = raw ? JSON.parse(raw)?.photoURL : undefined;
          const portable = toPortableAvatarUrl(parsedUrl);
          if (portable && portable.length <= 2000) {
            photoURL = portable;
          }
        } catch {}
        await setDoc(
          userDocRef,
          {
            ...(photoURL ? { photoURL } : {}),
            watchlist: store.watchlist || [],
            watchHistory: store.watchHistory || [],
            lastSyncedAt: new Date().toISOString(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        console.warn('[CloudSync] Debounced save failed:', err);
      }
    }, 1500);
  },
};

