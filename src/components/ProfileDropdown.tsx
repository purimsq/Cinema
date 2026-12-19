import React, { useRef, useEffect, useState } from 'react';
import {
  Settings,
  LogOut,
  LogIn,
  UserPlus,
  Cloud,
  CheckCircle2,
  RefreshCw,
  Bookmark,
  PlaySquare,
  Sparkles,
  ShieldCheck,
  ChevronRight,
  Camera,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useCinemaStore } from '../store/useCinemaStore';
import { AvatarPickerModal } from './AvatarPickerModal';
import { SignOutConfirmModal } from './SignOutConfirmModal';
import logoImg from '../assets/logo.png';

interface ProfileDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}

export const ProfileDropdown: React.FC<ProfileDropdownProps> = ({
  isOpen,
  onClose,
  onOpenSettings,
}) => {
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const { user, syncStatus, openAuthModal, syncWithCloud } = useAuthStore();
  const { watchlist, watchHistory } = useCinemaStore();

  const [isAvatarPickerOpen, setIsAvatarPickerOpen] = useState(false);
  const [isSignOutConfirmOpen, setIsSignOutConfirmOpen] = useState(false);

  // Close when clicking outside of the dropdown (unless modal is open)
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (isAvatarPickerOpen || isSignOutConfirmOpen) return;
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen, onClose, isAvatarPickerOpen, isSignOutConfirmOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isAvatarPickerOpen && !isSignOutConfirmOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, isAvatarPickerOpen, isSignOutConfirmOpen]);

  if (!isOpen) return null;

  return (
    <>
      <div
        ref={dropdownRef}
        className="absolute right-0 top-full mt-3 w-80 sm:w-88 rounded-2xl bg-[#0e0e14]/95 border border-white/15 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.85)] p-4 text-white z-50 animate-fade-in origin-top-right select-none"
      >
        {/* User Information Header */}
        {user ? (
          <div className="p-3 rounded-xl bg-zinc-900/60 border border-white/5 mb-3">
            <div className="flex items-center gap-3">
              {/* Interactive Avatar with Quick-Change Badge */}
              <div
                onClick={() => setIsAvatarPickerOpen(true)}
                className="relative group cursor-pointer"
                title="Click to change your avatar"
              >
                <div className="w-12 h-12 rounded-full overflow-hidden ring-2 ring-red-600/70 shadow-md bg-black">
                  <img
                    src={user.photoURL || logoImg}
                    alt={user.displayName || 'Cinema User'}
                    className="w-full h-full object-cover object-center group-hover:scale-110 transition duration-300"
                  />
                </div>
                {/* Online indicator */}
                <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-[#0e0e14]" />
                
                {/* Camera / Edit overlay on hover */}
                <div className="absolute inset-0 rounded-full bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition backdrop-blur-[1px]">
                  <Camera className="w-4 h-4 text-white drop-shadow" />
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-white truncate">
                    {user.displayName || 'Cinema Member'}
                  </span>
                  <button
                    onClick={() => setIsAvatarPickerOpen(true)}
                    className="text-[10px] text-red-400 hover:text-red-300 font-semibold flex items-center gap-1 transition cursor-pointer hover:underline"
                  >
                    <Sparkles className="w-2.5 h-2.5" />
                    <span>Change</span>
                  </button>
                </div>
                <p className="text-xs text-zinc-400 truncate mt-0.5">{user.email}</p>
              </div>
            </div>

            {/* Cloud Sync Status Indicator */}
            <div className="mt-3 pt-2.5 border-t border-white/5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-zinc-300">
                <Cloud className="w-3.5 h-3.5 text-red-500" />
                <span className="text-[11px]">
                  {syncStatus === 'syncing' ? (
                    <span className="text-amber-400">Syncing with Firestore...</span>
                  ) : syncStatus === 'synced' ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Cloud Synced
                    </span>
                  ) : (
                    <span>Cloud Active</span>
                  )}
                </span>
              </div>

              <button
                onClick={() => syncWithCloud()}
                className="text-[11px] text-zinc-400 hover:text-white flex items-center gap-1 transition cursor-pointer"
                title="Force Sync with Cloud"
              >
                <RefreshCw className={`w-3 h-3 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                <span>Sync</span>
              </button>
            </div>
          </div>
        ) : (
          /* Guest State Header */
          <div className="p-4 rounded-xl bg-gradient-to-b from-zinc-900/80 to-zinc-900/40 border border-white/5 mb-3 text-center">
            <div className="w-12 h-12 rounded-full bg-red-600/10 border border-red-600/30 flex items-center justify-center mx-auto mb-2 text-red-500 shadow-[0_0_15px_rgba(229,9,20,0.2)]">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-sm text-white">Guest Explorer</h3>
            <p className="text-[11px] text-zinc-400 mt-1 max-w-[220px] mx-auto leading-relaxed">
              Sign in to backup your Watchlist & Continue Watching to the cloud and recover your
              account anytime.
            </p>

            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={() => {
                  onClose();
                  openAuthModal('login');
                }}
                className="flex-1 py-2 rounded-xl btn-cinema-red text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>

              <button
                onClick={() => {
                  onClose();
                  openAuthModal('signup');
                }}
                className="flex-1 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border border-white/10"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Register</span>
              </button>
            </div>
          </div>
        )}

        {/* Quick Library Stats Strip */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="p-2.5 rounded-xl bg-zinc-900/40 border border-white/5 flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-red-600/10 text-red-500">
              <Bookmark className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">{watchlist.length}</div>
              <div className="text-[10px] text-zinc-400">In Watchlist</div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-zinc-900/40 border border-white/5 flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-red-600/10 text-red-500">
              <PlaySquare className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">{watchHistory.length}</div>
              <div className="text-[10px] text-zinc-400">In Progress</div>
            </div>
          </div>
        </div>

        <div className="h-px bg-white/10 my-2" />

        {/* Action Items */}
        <div className="space-y-1">
          {/* Settings Button */}
          <button
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="w-full p-2.5 rounded-xl hover:bg-white/10 flex items-center justify-between text-left transition cursor-pointer group"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-zinc-800 text-zinc-300 group-hover:text-red-500 group-hover:bg-red-500/10 transition">
                <Settings className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-white group-hover:text-red-400 transition">
                  Playback & Engine Settings
                </div>
                <div className="text-[10px] text-zinc-400">
                  TMDB API, auto-play next &amp; library
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-white transition" />
          </button>

          {/* Account Recovery item */}
          <button
            onClick={() => {
              onClose();
              openAuthModal('recovery');
            }}
            className="w-full p-2.5 rounded-xl hover:bg-white/10 flex items-center justify-between text-left transition cursor-pointer group"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-zinc-800 text-zinc-300 group-hover:text-red-500 group-hover:bg-red-500/10 transition">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-white group-hover:text-red-400 transition">
                  Account Recovery & Security
                </div>
                <div className="text-[10px] text-zinc-400">
                  Restore lost data & email OTP verification
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-white transition" />
          </button>

          {/* Sign Out item (2-Step confirmation process) */}
          {user && (
            <button
              onClick={() => setIsSignOutConfirmOpen(true)}
              className="w-full p-2.5 rounded-xl hover:bg-red-950/40 border border-transparent hover:border-red-900/40 flex items-center gap-2.5 text-left text-red-400 hover:text-red-300 transition cursor-pointer mt-1"
            >
              <div className="p-2 rounded-lg bg-red-950/50 text-red-400">
                <LogOut className="w-4 h-4" />
              </div>
              <div className="text-xs font-semibold">Sign Out of Cinema</div>
            </button>
          )}
        </div>
      </div>

      {/* Avatar Picker Modal */}
      <AvatarPickerModal
        isOpen={isAvatarPickerOpen}
        onClose={() => setIsAvatarPickerOpen(false)}
      />

      {/* 2-Step Sign Out Confirmation Modal */}
      <SignOutConfirmModal
        isOpen={isSignOutConfirmOpen}
        onClose={() => setIsSignOutConfirmOpen(false)}
        onSuccess={() => {
          setIsSignOutConfirmOpen(false);
          onClose();
        }}
      />
    </>
  );
};
