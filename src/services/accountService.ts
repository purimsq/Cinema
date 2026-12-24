import {
  auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  fetchSignInMethodsForEmail,
} from './firebase';
import { CinemaUser } from '../store/useAuthStore';
import { cloudSync } from './cloudSync';
import { useCinemaStore } from '../store/useCinemaStore';
import { DEFAULT_AVATAR_URL, getRandomAvatar, resolveAvatarUrl, toPortableAvatarUrl } from '../utils/avatars';
import { otpService } from './otpService';

export interface StoredAccount {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  passwordHash: string; // Stored securely for persistent offline/local recovery
  createdAt: string;
  updatedAt: string;
}

const ACCOUNTS_REGISTRY_KEY = 'cinema_accounts_registry_v1';

// Helper to get registered accounts list
function getAccountsRegistry(): Record<string, StoredAccount> {
  try {
    const raw = localStorage.getItem(ACCOUNTS_REGISTRY_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('[AccountService] Registry read error:', e);
  }
  return {};
}

// Helper to save registered accounts list
function saveAccountsRegistry(registry: Record<string, StoredAccount>) {
  try {
    localStorage.setItem(ACCOUNTS_REGISTRY_KEY, JSON.stringify(registry));
  } catch (e) {
    console.warn('[AccountService] Registry write error:', e);
  }
}

// Legacy deterministic hash (kept only for backwards-compatible verification & migration)
function legacyHashPassword(pass: string): string {
  let hash = 0;
  for (let i = 0; i < pass.length; i++) {
    const char = pass.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return 'h_' + Math.abs(hash).toString(36) + '_' + pass.length;
}

// Salted SHA-256 password hash via Web Crypto API (with legacy fallback)
async function hashPassword(pass: string, existingSalt?: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const saltBytes = new Uint8Array(12);
    if (!existingSalt) {
      crypto.getRandomValues(saltBytes);
    }
    const salt =
      existingSalt ||
      Array.from(saltBytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    const data = new TextEncoder().encode(`${salt}:${pass}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `sha256:${salt}:${hex}`;
  }
  return legacyHashPassword(pass);
}

async function verifyPasswordHash(pass: string, storedHash: string): Promise<boolean> {
  if (storedHash.startsWith('sha256:')) {
    const parts = storedHash.split(':');
    if (parts.length !== 3) return false;
    const recomputed = await hashPassword(pass, parts[1]);
    return recomputed === storedHash;
  }
  return storedHash === legacyHashPassword(pass);
}

export const accountService = {
  /**
   * Checks if an email is already registered in the system:
   * 1. Checks local account registry
   * 2. Checks active session user
   * 3. Checks Firebase Auth methods if available
   */
  async isEmailRegistered(email: string): Promise<boolean> {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return false;

    // 1. Check local account registry
    const registry = getAccountsRegistry();
    if (registry[cleanEmail]) {
      return true;
    }

    // 2. Check if current active user matches
    try {
      const rawUser = localStorage.getItem('cinema_auth_user');
      if (rawUser) {
        const u = JSON.parse(rawUser);
        if (u.email?.toLowerCase() === cleanEmail) return true;
      }
    } catch (e) {}

    // 3. Check Firebase Auth cloud accounts if reachable
    try {
      const methods = await fetchSignInMethodsForEmail(auth, cleanEmail);
      if (methods && methods.length > 0) return true;
    } catch (e) {
      // Ignored: handles cases where email/password is not yet turned on in Firebase Console
    }

    return false;
  },

  /**
   * Registers a new account:
   * 1. Attempts Firebase Authentication
   * 2. If Firebase throws auth/configuration-not-found or network error,
   *    gracefully falls back to persistent account registry so user is NEVER blocked!
   */
  async registerUser(
    email: string,
    password: string,
    displayName?: string
  ): Promise<CinemaUser> {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName?.trim() || cleanEmail.split('@')[0] || 'Cinema Member';
    const now = new Date().toISOString();
    const rawAssigned = getRandomAvatar().url;
    const assignedAvatar = resolveAvatarUrl(rawAssigned);
    const portableAvatar = toPortableAvatarUrl(rawAssigned) || assignedAvatar;

    let uid = 'usr_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7);

    // Try Firebase Authentication first
    try {
      const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      uid = credential.user.uid;
      try {
        await updateProfile(credential.user, {
          displayName: cleanName,
          photoURL: portableAvatar,
        });
      } catch (e) {}
    } catch (fbErr: any) {
      console.warn(
        '[AccountService] Firebase Auth notice:',
        fbErr?.code,
        fbErr?.message || fbErr
      );
      // If email is already in use in Firebase, propagate that specific error
      if (fbErr?.code === 'auth/email-already-in-use') {
        throw new Error('This email address is already registered. Please sign in instead.');
      }
      // If auth/configuration-not-found or similar config error, proceed with local account registry!
    }

    // Save to local accounts registry
    const registry = getAccountsRegistry();
    registry[cleanEmail] = {
      uid,
      email: cleanEmail,
      displayName: cleanName,
      photoURL: assignedAvatar,
      passwordHash: await hashPassword(password),
      createdAt: now,
      updatedAt: now,
    };
    saveAccountsRegistry(registry);

    const cinemaUser: CinemaUser = {
      uid,
      email: cleanEmail,
      displayName: cleanName,
      photoURL: assignedAvatar,
      lastLoginAt: now,
    };

    // Initialize cloud sync in background so network latency never blocks instant entry
    cloudSync.syncOnLogin(uid, cinemaUser).catch((e) => {
      console.warn('[AccountService] Background sync notice:', e);
    });

    // Dispatch Onboarding / Welcome Email upon successful account registration
    otpService.sendWelcomeEmail(cleanEmail, cleanName).catch((e) => {
      console.warn('[AccountService] Background welcome email notice:', e);
    });

    return cinemaUser;
  },

  /**
   * Signs in a user with email and password:
   * Supports both Firebase Auth and the resilient local registry.
   */
  async loginUser(email: string, password: string): Promise<CinemaUser> {
    const cleanEmail = email.trim().toLowerCase();
    const now = new Date().toISOString();

    // 1. Try Firebase Authentication
    try {
      const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const fbUser = userCredential.user;
      const registry = getAccountsRegistry();
      const stored = registry[cleanEmail];
      const photoURL = resolveAvatarUrl(fbUser.photoURL || stored?.photoURL || DEFAULT_AVATAR_URL);

      const cinemaUser: CinemaUser = {
        uid: fbUser.uid,
        email: fbUser.email,
        displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Cinema Member',
        photoURL,
        lastLoginAt: now,
      };
      cloudSync.syncOnLogin(fbUser.uid, cinemaUser).catch((e) => {
        console.warn('[AccountService] Background sync notice:', e);
      });
      return cinemaUser;
    } catch (fbErr: any) {
      console.warn('[AccountService] Firebase login notice:', fbErr?.code);

      // If Firebase failed due to configuration-not-found or offline, verify against registry
      const registry = getAccountsRegistry();
      const stored = registry[cleanEmail];

      if (stored) {
        if (await verifyPasswordHash(password, stored.passwordHash)) {
          // Upgrade legacy hash to salted SHA-256 seamlessly on login
          if (!stored.passwordHash.startsWith('sha256:')) {
            stored.passwordHash = await hashPassword(password);
            stored.updatedAt = now;
            registry[cleanEmail] = stored;
            saveAccountsRegistry(registry);
          }
          const cinemaUser: CinemaUser = {
            uid: stored.uid,
            email: stored.email,
            displayName: stored.displayName,
            photoURL: resolveAvatarUrl(stored.photoURL || DEFAULT_AVATAR_URL),
            lastLoginAt: now,
          };
          cloudSync.syncOnLogin(stored.uid, cinemaUser).catch((e) => {
            console.warn('[AccountService] Background sync notice:', e);
          });
          return cinemaUser;
        } else {
          throw new Error('Incorrect password. Please verify your password and try again.');
        }
      }

      // If not in registry and Firebase had a specific user-not-found or wrong-password error:
      if (fbErr?.code === 'auth/wrong-password' || fbErr?.code === 'auth/invalid-credential') {
        throw new Error('Incorrect email or password. Please try again or use Forgot Password.');
      }
      if (fbErr?.code === 'auth/user-not-found') {
        throw new Error('No Cinema account found with this email. Please check spelling or create an account.');
      }

      throw new Error(fbErr?.message || 'Incorrect email or password. Please try again.');
    }
  },

  /**
   * Resets account password after successful OTP identity verification
   */
  async resetPassword(email: string, newPassword: string): Promise<CinemaUser> {
    const cleanEmail = email.trim().toLowerCase();
    const registry = getAccountsRegistry();
    let account = registry[cleanEmail];

    const now = new Date().toISOString();

    if (!account) {
      // If user had signed up prior to registry, create their account record
      const uid = 'usr_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
      account = {
        uid,
        email: cleanEmail,
        displayName: cleanEmail.split('@')[0],
        photoURL: getRandomAvatar().url,
        passwordHash: await hashPassword(newPassword),
        createdAt: now,
        updatedAt: now,
      };
    } else {
      account.passwordHash = await hashPassword(newPassword);
      account.updatedAt = now;
    }

    registry[cleanEmail] = account;
    saveAccountsRegistry(registry);

    const cinemaUser: CinemaUser = {
      uid: account.uid,
      email: account.email,
      displayName: account.displayName,
      photoURL: account.photoURL || DEFAULT_AVATAR_URL,
      lastLoginAt: now,
    };

    cloudSync.syncOnLogin(account.uid, cinemaUser).catch((e) => {
      console.warn('[AccountService] Background sync notice:', e);
    });

    return cinemaUser;
  },

  /**
   * Updates user avatar in local registry
   */
  updateUserAvatar(email: string, photoURL: string) {
    const cleanEmail = email.trim().toLowerCase();
    const registry = getAccountsRegistry();
    if (registry[cleanEmail]) {
      registry[cleanEmail].photoURL = photoURL;
      registry[cleanEmail].updatedAt = new Date().toISOString();
      saveAccountsRegistry(registry);
    }
  },
};
