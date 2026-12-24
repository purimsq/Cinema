import { create } from 'zustand';
import {
  auth,
  firebaseSignOut,
  onAuthStateChanged,
  updateProfile,
  FirebaseUser,
} from '../services/firebase';
import { cloudSync } from '../services/cloudSync';
import { accountService } from '../services/accountService';
import { socialService } from '../services/socialService';
import { resolveAvatarUrl, toPortableAvatarUrl } from '../utils/avatars';
import { useCinemaStore } from './useCinemaStore';
import { startSocialListeners, stopSocialListeners, useSocialStore } from './useSocialStore';

export interface CinemaUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  lastLoginAt?: string;
}

export type AuthModalView = 'login' | 'signup' | 'otp' | 'recovery';
export type SyncStatus = 'synced' | 'syncing' | 'idle' | 'error';

interface AuthStore {
  user: CinemaUser | null;
  isAuthModalOpen: boolean;
  authModalView: AuthModalView;
  syncStatus: SyncStatus;
  lastSyncedTime: number | null;

  // Staged data during OTP verification
  pendingEmail: string;
  pendingName: string;
  pendingPassword: string;

  // Actions
  openAuthModal: (view?: AuthModalView) => void;
  closeAuthModal: () => void;
  setAuthModalView: (view: AuthModalView) => void;
  setPendingSignup: (data: { email: string; name?: string; password?: string }) => void;
  clearPendingSignup: () => void;
  setUser: (user: CinemaUser | null) => void;
  updateAvatar: (photoURL: string) => Promise<void>;
  setSyncStatus: (status: SyncStatus) => void;
  signOut: () => Promise<void>;
  syncWithCloud: () => Promise<void>;
}

const LOCAL_USER_KEY = 'cinema_auth_user';
const PENDING_SIGNUP_KEY = 'cinema_pending_signup_v1';

// Safely restore cached user from local storage (instant login experience like Muse)
function getInitialUser(): CinemaUser | null {
  try {
    const raw = localStorage.getItem(LOCAL_USER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CinemaUser;
      return parsed
        ? {
            ...parsed,
            photoURL: resolveAvatarUrl(parsed.photoURL),
          }
        : null;
    }
  } catch (e) {
    console.warn('[AuthStore] Failed to restore cached user:', e);
  }
  return null;
}

// Safely restore pending signup data across browser refreshes
function getInitialPendingSignup(): { email: string; name: string; password: string } {
  try {
    const raw = sessionStorage.getItem(PENDING_SIGNUP_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {}
  return { email: '', name: '', password: '' };
}

const initialPending = getInitialPendingSignup();

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: getInitialUser(),
  isAuthModalOpen: false,
  authModalView: 'login',
  syncStatus: 'idle',
  lastSyncedTime: null,

  pendingEmail: initialPending.email || '',
  pendingName: initialPending.name || '',
  pendingPassword: initialPending.password || '',

  openAuthModal: (view = 'login') =>
    set({
      isAuthModalOpen: true,
      authModalView: view,
    }),

  closeAuthModal: () =>
    set({
      isAuthModalOpen: false,
      pendingPassword: '', // clear sensitive temporary password
    }),

  setAuthModalView: (view) =>
    set({
      authModalView: view,
    }),

  setPendingSignup: ({ email, name, password }) =>
    set((state) => {
      const updated = {
        pendingEmail: email,
        pendingName: name !== undefined ? name : state.pendingName,
        pendingPassword: password !== undefined ? password : state.pendingPassword,
      };
      try {
        sessionStorage.setItem(
          PENDING_SIGNUP_KEY,
          JSON.stringify({
            email: updated.pendingEmail,
            name: updated.pendingName,
            password: updated.pendingPassword,
          })
        );
      } catch (e) {}
      return updated;
    }),

  clearPendingSignup: () => {
    try {
      sessionStorage.removeItem(PENDING_SIGNUP_KEY);
    } catch (e) {}
    set({
      pendingEmail: '',
      pendingName: '',
      pendingPassword: '',
      authModalView: 'login',
    });
  },

  setUser: (user) => {
    if (user) {
      try {
        localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
      } catch (e) {}
      try {
        useSocialStore.getState().hydrateForUser(user.uid);
      } catch (e) {}
    } else {
      localStorage.removeItem(LOCAL_USER_KEY);
    }
    set({ user });
    if (user?.uid && auth.currentUser && auth.currentUser.uid === user.uid) {
      let transitioning = false;
      try {
        transitioning = sessionStorage.getItem('cinema_auth_transitioning') === 'true';
      } catch (e) {}
      if (!transitioning) {
        startSocialListeners(user.uid);
        cloudSync
          .syncOnLogin(user.uid, {
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
          })
          .catch(() => {});
      }
    }
  },

  updateAvatar: async (photoURL: string) => {
    const current = get().user;
    if (!current) return;
    const resolvedPhoto = resolveAvatarUrl(photoURL);
    const portablePhoto = toPortableAvatarUrl(photoURL) || resolvedPhoto;
    const updated: CinemaUser = {
      ...current,
      photoURL: resolvedPhoto,
    };
    get().setUser(updated);
    if (current.email) {
      try {
        accountService.updateUserAvatar(current.email, resolvedPhoto);
      } catch (e) {}
    }
    try {
      if (auth.currentUser && auth.currentUser.uid === current.uid && portablePhoto.length <= 2000) {
        updateProfile(auth.currentUser, { photoURL: portablePhoto }).catch(() => {});
      }
      cloudSync.queueCloudSave(current.uid);
      socialService
        .syncDirectoryProfile({
          uid: current.uid,
          email: current.email,
          displayName: current.displayName,
          photoURL: portablePhoto,
        })
        .catch(() => {});
    } catch (e) {}
  },

  setSyncStatus: (syncStatus) =>
    set({
      syncStatus,
      lastSyncedTime: syncStatus === 'synced' ? Date.now() : get().lastSyncedTime,
    }),

  signOut: async () => {
    const prevUid = get().user?.uid;
    try {
      await firebaseSignOut(auth);
    } catch (e) {
      console.warn('[AuthStore] Firebase signout error:', e);
    } finally {
      localStorage.removeItem(LOCAL_USER_KEY);
      sessionStorage.removeItem(PENDING_SIGNUP_KEY);
      try {
        sessionStorage.removeItem('cinema_auth_transitioning');
      } catch (e) {}
      try {
        useCinemaStore.getState().clearUserData();
      } catch (e) {}
      try {
        stopSocialListeners(prevUid);
      } catch (e) {}
      set({
        user: null,
        syncStatus: 'idle',
        authModalView: 'login',
        pendingEmail: '',
        pendingName: '',
        pendingPassword: '',
        isAuthModalOpen: false,
      });
    }
  },

  syncWithCloud: async () => {
    const currentUser = get().user;
    if (!currentUser?.uid) return;

    set({ syncStatus: 'syncing' });
    try {
      await cloudSync.syncOnLogin(currentUser.uid, {
        email: currentUser.email,
        displayName: currentUser.displayName,
        photoURL: currentUser.photoURL,
      });
      set({
        syncStatus: 'synced',
        lastSyncedTime: Date.now(),
      });
    } catch (e) {
      console.warn('[AuthStore] Manual cloud sync error:', e);
      set({ syncStatus: 'error' });
    }
  },
}));

let authListenerInitialized = false;

/**
 * Initializes Firebase auth state listener.
 * Handles automatic login restore, cloud sync, and account invalidation.
 * DOES NOT wipe local authenticated user if Firebase SDK returns null.
 */
export function initAuthListener() {
  if (authListenerInitialized) return () => {};
  authListenerInitialized = true;

  const unsubscribe = onAuthStateChanged(
    auth,
    async (firebaseUser: FirebaseUser | null) => {
      const store = useAuthStore.getState();

      if (firebaseUser) {
        // If an in-card transition (like the 3-second SVG animation) is currently active,
        // let the in-card transition complete cleanly before updating the user in store.
        try {
          if (sessionStorage.getItem('cinema_auth_transitioning') === 'true') {
            return;
          }
        } catch (e) {}

        const email = firebaseUser.email;
        const displayName =
          firebaseUser.displayName ||
          store.user?.displayName ||
          (email ? email.split('@')[0] : 'Cinema Member');

        const rawPhoto =
          firebaseUser.photoURL ||
          store.user?.photoURL ||
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80';
        const photoURL = resolveAvatarUrl(rawPhoto);

        const updatedUser: CinemaUser = {
          uid: firebaseUser.uid,
          email,
          displayName,
          photoURL,
          lastLoginAt: new Date().toISOString(),
        };

        store.setUser(updatedUser);
        store.setSyncStatus('syncing');
        startSocialListeners(firebaseUser.uid);

        // Automatically sync cloud watchlist & watch progress in background
        cloudSync
          .syncOnLogin(firebaseUser.uid, updatedUser)
          .then(() => {
            store.setSyncStatus('synced');
          })
          .catch((err) => {
            console.warn('[Auth] Cloud sync on auth state change failed:', err);
            store.setSyncStatus('error');
          });
      }
      // Note: If firebaseUser is null, we preserve store.user because user is authenticated
      // via the resilient offline-first account registry (Muse architecture).
    },
    (error: any) => {
      console.warn('[Auth] Auth state observer error:', error);
      // If user account is disabled or revoked
      if (error?.code === 'auth/user-disabled') {
        useAuthStore.getState().signOut();
      }
    }
  );

  return unsubscribe;
}
