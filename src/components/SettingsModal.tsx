import React, { useState, useEffect } from 'react';
import { X, Key, ExternalLink, Check, Zap, Info, PlayCircle } from 'lucide-react';
import { useCinemaStore } from '../store/useCinemaStore';
import { tmdb } from '../services/tmdb';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const {
    settings,
    updateSettings,
    watchHistory,
    watchlist,
    setWatchHistory,
    setWatchlist,
  } = useCinemaStore();

  const [tmdbKey, setTmdbKey] = useState(settings.tmdbApiKey);
  const [autoPlayNext, setAutoPlayNext] = useState(settings.autoPlayNext);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTmdbKey(settings.tmdbApiKey);
      setAutoPlayNext(settings.autoPlayNext);
      setSavedSuccess(false);
    }
  }, [isOpen, settings.tmdbApiKey, settings.autoPlayNext]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      tmdbApiKey: tmdbKey.trim(),
      autoPlayNext,
    });
    tmdb.setApiKey(tmdbKey.trim());
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleClearHistory = () => {
    if (confirm('Clear all your continue watching history?')) {
      setWatchHistory([]);
    }
  };

  const handleClearWatchlist = () => {
    if (confirm('Clear all items from your watchlist?')) {
      setWatchlist([]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl overflow-y-auto animate-fade-in font-sans"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#0a0a0f] rounded-2xl overflow-hidden shadow-2xl border border-white/10 p-5 sm:p-6 space-y-4 my-auto text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-red-600/10 text-red-500 border border-red-500/20">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Streaming & API Settings</h2>
              <p className="text-[11px] text-zinc-400">Configure your TMDB catalog key and playback behavior</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {/* TMDB API Key */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-300 font-mono flex items-center gap-1.5">
                <Key className="w-3 h-3 text-red-500" />
                TMDB API Key (Global Movie Catalog)
              </label>
              <a
                href="https://www.themoviedb.org/settings/api"
                target="_blank"
                rel="noreferrer"
                className="text-[10px] text-red-400 hover:underline flex items-center gap-1 font-semibold"
              >
                Get Free Key <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
            <input
              type="text"
              value={tmdbKey}
              onChange={(e) => setTmdbKey(e.target.value)}
              placeholder="Paste your 32-character TMDB API Key (optional)"
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-white/10 text-white placeholder-zinc-500 text-xs focus:outline-none focus:border-red-600 font-mono"
            />
            <p className="text-[10px] text-zinc-400">
              Unlocks search and metadata for 1,000,000+ movies, anime, and series.
            </p>
          </div>

          {/* Playback Preferences */}
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-300 font-mono flex items-center gap-1.5">
              <PlayCircle className="w-3 h-3 text-red-500" />
              Playback & Streaming Engine
            </label>

            <button
              type="button"
              onClick={() => setAutoPlayNext((v) => !v)}
              className="w-full p-3.5 rounded-xl bg-zinc-900/60 hover:bg-zinc-900 border border-white/10 flex items-center justify-between text-left transition cursor-pointer"
            >
              <div>
                <div className="text-xs font-bold text-white">Auto-Play Next Episode</div>
                <p className="text-[10px] text-zinc-400 mt-0.5">
                  Automatically start the next episode when the current episode finishes (supported on VidLink).
                </p>
              </div>
              <div
                className={`w-10 h-5 rounded-full transition-colors flex items-center px-0.5 shrink-0 ml-3 ${
                  autoPlayNext ? 'bg-red-600' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    autoPlayNext ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </div>
            </button>

            <div className="p-3 rounded-xl bg-zinc-900/40 border border-white/5 text-[11px] text-zinc-400">
              Active Streaming Servers: <span className="text-white font-semibold">VidLink HD</span> &amp;{' '}
              <span className="text-white font-semibold">VidSrc Pro</span>
            </div>
          </div>

          {/* Privacy Note */}
          <div className="p-3.5 rounded-2xl bg-zinc-900/50 border border-white/5 flex items-start gap-3 text-xs text-zinc-400">
            <Info className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <p>
              Your preferences are saved locally and synced with your Watchlist &amp; Continue Watching cloud profile.
            </p>
          </div>

          {/* Save & Reset Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-white/10">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClearHistory}
                disabled={watchHistory.length === 0}
                className="px-3.5 py-1.5 rounded-full bg-zinc-800 hover:bg-rose-950/40 text-zinc-400 hover:text-red-400 text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
              >
                Clear History ({watchHistory.length})
              </button>
              <button
                type="button"
                onClick={handleClearWatchlist}
                disabled={watchlist.length === 0}
                className="px-3.5 py-1.5 rounded-full bg-zinc-800 hover:bg-rose-950/40 text-zinc-400 hover:text-red-400 text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
              >
                Clear List ({watchlist.length})
              </button>
            </div>

            <div className="flex items-center gap-3">
              {savedSuccess && (
                <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Saved!
                </span>
              )}
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full btn-cinema-red text-white font-bold text-xs transition cursor-pointer"
              >
                Save Settings
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
