import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Check } from 'lucide-react';
import { AVATAR_PRESETS, AvatarGroup, CinemaAvatar } from '../utils/avatars';
import { useAuthStore } from '../store/useAuthStore';
import logoImg from '../assets/logo.png';

interface AvatarPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type FilterTab = 'all' | AvatarGroup;

const TABS: { value: FilterTab; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'girls', label: 'Girls' },
  { value: 'heroes', label: 'Heroes' },
];

export const AvatarPickerModal: React.FC<AvatarPickerModalProps> = ({ isOpen, onClose }) => {
  const { user, updateAvatar } = useAuthStore();
  const [activeTab, setActiveTab] = useState<FilterTab>('all');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentAvatar = user?.photoURL || logoImg;
  const visibleAvatars =
    activeTab === 'all'
      ? AVATAR_PRESETS
      : AVATAR_PRESETS.filter((a) => a.group === activeTab);

  const handleSelect = (avatar: CinemaAvatar) => {
    updateAvatar(avatar.url);
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in select-none pointer-events-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Choose profile picture"
        className="relative w-full sm:max-w-2xl max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#0d0d14] border border-white/12 shadow-[0_24px_70px_rgba(0,0,0,0.95)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-white/8 flex items-start justify-between gap-4 shrink-0">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Choose Profile Picture
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Tap any avatar to update your profile right away
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.14] text-zinc-400 hover:text-white flex items-center justify-center transition shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Simple Filter Tabs */}
        <div className="px-5 sm:px-6 pt-3.5 pb-1 flex items-center gap-2 shrink-0">
          {TABS.map((tab) => {
            const active = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setActiveTab(tab.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-white text-black border-white'
                    : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-zinc-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Responsive Scrollable Grid */}
        <div className="px-5 sm:px-6 py-4 overflow-y-auto scrollbar-none">
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 sm:gap-4">
            {visibleAvatars.map((avatar) => {
              const isSelected = currentAvatar === avatar.url;
              return (
                <button
                  type="button"
                  key={avatar.id}
                  onClick={() => handleSelect(avatar)}
                  className={`group flex flex-col items-center gap-2 p-2.5 sm:p-3 rounded-2xl border transition-all duration-150 cursor-pointer active:scale-95 ${
                    isSelected
                      ? 'bg-red-600/12 border-red-500/60'
                      : 'bg-white/[0.02] hover:bg-white/[0.06] border-white/8 hover:border-white/20'
                  }`}
                >
                  <div className="relative">
                    <div
                      className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden bg-zinc-900 transition ${
                        isSelected
                          ? 'ring-2 ring-red-500 ring-offset-2 ring-offset-[#0d0d14]'
                          : 'ring-1 ring-white/12 group-hover:ring-white/35'
                      }`}
                    >
                      <img
                        src={avatar.url}
                        alt={avatar.name}
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-200"
                      />
                    </div>
                    {isSelected && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-red-600 border-2 border-[#0d0d14] flex items-center justify-center shadow">
                        <Check className="w-3 h-3 text-white stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] sm:text-xs font-medium text-zinc-200 group-hover:text-white text-center truncate w-full">
                    {avatar.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-white/8 flex items-center justify-between gap-3 text-xs text-zinc-400 shrink-0 bg-[#0b0b11]">
          <span className="truncate">Syncs automatically to your account</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white font-semibold transition cursor-pointer shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
