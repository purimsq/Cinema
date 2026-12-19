import React from 'react';
import { createPortal } from 'react-dom';
import { X, Check, Sparkles } from 'lucide-react';
import { AVATAR_PRESETS, CinemaAvatar } from '../utils/avatars';
import { useAuthStore } from '../store/useAuthStore';
import logoImg from '../assets/logo.png';

interface AvatarPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AvatarPickerModal: React.FC<AvatarPickerModalProps> = ({ isOpen, onClose }) => {
  const { user, updateAvatar } = useAuthStore();

  if (!isOpen) return null;

  const currentAvatar = user?.photoURL || logoImg;

  const handleSelect = (avatar: CinemaAvatar) => {
    updateAvatar(avatar.url);
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in select-none pointer-events-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl bg-[#0d0d14] border border-white/15 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-red-600/15 border border-red-500/30 text-red-500">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white tracking-tight">Choose Your Avatar</h3>
              <p className="text-xs text-zinc-400">Select a cinematic identity for your profile</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Avatars Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 py-6">
          {AVATAR_PRESETS.map((avatar) => {
            const isSelected = currentAvatar === avatar.url;
            return (
              <button
                type="button"
                key={avatar.id}
                onClick={() => handleSelect(avatar)}
                className={`group relative flex flex-col items-center gap-2 p-3 rounded-2xl border transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'bg-red-950/40 border-red-500 shadow-[0_0_20px_rgba(229,9,20,0.4)] scale-105'
                    : 'bg-zinc-900/50 border-white/10 hover:border-white/25 hover:bg-zinc-900/80 hover:scale-[1.02]'
                }`}
              >
                <div className="relative w-16 h-16 rounded-full overflow-hidden ring-2 ring-white/10 group-hover:ring-red-500/50 transition">
                  <img
                    src={avatar.url}
                    alt={avatar.name}
                    className="w-full h-full object-cover object-center group-hover:scale-110 transition duration-300"
                  />
                  {isSelected && (
                    <div className="absolute inset-0 bg-red-600/40 flex items-center justify-center backdrop-blur-[1px]">
                      <Check className="w-6 h-6 text-white drop-shadow-md stroke-[3]" />
                    </div>
                  )}
                </div>
                <div className="text-center">
                  <p className="text-xs font-bold text-white truncate max-w-[90px]">{avatar.name}</p>
                  <p className="text-[10px] text-zinc-500">{avatar.category}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
          <span>Synced to your Cinema cloud account</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white font-medium transition cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
