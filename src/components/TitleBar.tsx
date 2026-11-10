import React, { useState, useEffect } from 'react';
import { useCinemaStore } from '../store/useCinemaStore';

export const TitleBar: React.FC = () => {
  const [isMaximized, setIsMaximized] = useState(false);
  const { isPlayerOpen } = useCinemaStore();
  const isElectron = typeof window !== 'undefined' && Boolean(window.electronAPI?.isElectron);

  useEffect(() => {
    if (!isElectron || !window.electronAPI?.onMaximizedChange) return;

    window.electronAPI.isMaximized?.().then((max) => {
      setIsMaximized(Boolean(max));
    });

    const unsubscribe = window.electronAPI.onMaximizedChange((max) => {
      setIsMaximized(max);
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [isElectron]);

  // Hide window controls when video player is open and the window is maximized or in fullscreen mode
  const isEffectivelyMaximized =
    isMaximized ||
    (typeof window !== 'undefined' &&
      (window.innerWidth >= window.screen.availWidth - 20 ||
        window.innerHeight >= window.screen.availHeight - 20 ||
        Boolean(document.fullscreenElement)));

  if (isPlayerOpen && isEffectivelyMaximized) {
    return null;
  }

  const handleMinimize = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.electronAPI?.minimize();
  };

  const handleMaximize = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.electronAPI?.maximize();
  };

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.electronAPI?.close();
  };

  const handleDoubleClick = () => {
    if (isElectron) {
      window.electronAPI?.maximize();
    }
  };

  return (
    <>
      {/* Invisible Top Drag Strip across the top window edge */}
      <div
        onDoubleClick={handleDoubleClick}
        className="fixed top-0 left-0 right-36 h-7 z-[10000] select-none"
        style={{
          WebkitAppRegion: 'drag',
          appRegion: 'drag',
        } as React.CSSProperties}
      />

      {/* Floating Window Action Controls (Minimize, Maximize, Close - No line, No bar, Transparent) */}
      <div
        className="fixed top-0 right-0 z-[10001] h-8 flex items-center select-none bg-transparent"
        style={{
          WebkitAppRegion: 'no-drag',
          appRegion: 'no-drag',
        } as React.CSSProperties}
      >
        {/* Minimize Button */}
        <button
          type="button"
          onClick={handleMinimize}
          className="h-8 w-11 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-colors duration-150 cursor-pointer active:scale-95"
          title="Minimize"
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
            <path d="M14 9H2V8h12v1z" />
          </svg>
        </button>

        {/* Maximize / Restore Button */}
        <button
          type="button"
          onClick={handleMaximize}
          className="h-8 w-11 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-colors duration-150 cursor-pointer active:scale-95"
          title={isMaximized ? 'Restore' : 'Maximize'}
        >
          {isMaximized ? (
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
              <path d="M3 5v9h9V5H3zm8 8H4V6h7v7z" />
              <path d="M5 2h9v9h-2V3H5V2z" />
            </svg>
          ) : (
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
              <path d="M3 3v10h10V3H3zm9 9H4V4h8v8z" />
            </svg>
          )}
        </button>

        {/* Close Button (Signature Crimson Netflix Hover) */}
        <button
          type="button"
          onClick={handleClose}
          className="h-8 w-11 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-[#e50914] transition-colors duration-150 cursor-pointer active:bg-red-700"
          title="Close Cinema"
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
            <path d="M13.5 3.2L12.8 2.5 8 7.3 3.2 2.5 2.5 3.2 7.3 8 2.5 12.8 3.2 13.5 8 8.7 12.8 13.5 13.5 12.8 8.7 8z" />
          </svg>
        </button>
      </div>
    </>
  );
};
