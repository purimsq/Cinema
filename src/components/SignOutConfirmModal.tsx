import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { LogOut } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { InCardSuccessLoader } from './InCardSuccessLoader';

interface SignOutConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const SignOutConfirmModal: React.FC<SignOutConfirmModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { signOut } = useAuthStore();
  const [isSigningOut, setIsSigningOut] = useState(false);

  // Reset state when opened/closed
  useEffect(() => {
    if (!isOpen) {
      setIsSigningOut(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSignOutComplete = async () => {
    await signOut();
    onClose();
    if (onSuccess) onSuccess();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md select-none pointer-events-auto animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSigningOut) {
          onClose();
        }
      }}
    >
      <div
        className="relative w-full max-w-sm rounded-2xl bg-[#0e0e16] border border-red-500/30 p-6 shadow-[0_20px_60px_rgba(229,9,20,0.35)] text-center transition-all duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {isSigningOut ? (
          <InCardSuccessLoader
            title="Signed Out"
            subtitle="Clearing local cache & returning to login..."
            durationMs={3000}
            onComplete={handleSignOutComplete}
          />
        ) : (
          <>
            {/* Glow & Warning Icon */}
            <div className="w-14 h-14 rounded-2xl bg-red-600/15 border border-red-500/40 flex items-center justify-center mx-auto mb-4 text-red-500 shadow-[0_0_25px_rgba(229,9,20,0.35)]">
              <LogOut className="w-7 h-7 stroke-[2.2]" />
            </div>

            <h3 className="text-xl font-black text-white tracking-tight font-syne">
              Sign Out of Cinema?
            </h3>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Your Watchlist and Continue Watching history are safely backed up to the cloud. All local cache and temporary session data on this device will be cleared.
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              {/* Black Button with 2px Red Margins / Border */}
              <button
                type="button"
                onClick={() => setIsSigningOut(true)}
                className="w-full py-2.5 sm:py-3 rounded-xl bg-black border-2 border-red-600 hover:border-red-500 hover:bg-zinc-950 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(229,9,20,0.35)] hover:shadow-[0_0_30px_rgba(229,9,20,0.65)] transition cursor-pointer active:scale-[0.98]"
              >
                <LogOut className="w-4 h-4 text-red-500" />
                <span>Confirm & Sign Out</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 border border-white/10 text-zinc-300 hover:text-white font-semibold text-xs sm:text-sm transition cursor-pointer"
              >
                Stay Signed In
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
};
