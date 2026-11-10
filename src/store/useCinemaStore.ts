import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { MediaItem, WatchProgress, AppSettings, StreamSource, Episode } from '../types/cinema';
import { cloudSync } from '../services/cloudSync';

const triggerCloudSync = () => {
  try {
    const raw = localStorage.getItem('cinema_auth_user');
    if (raw) {
      const u = JSON.parse(raw);
      if (u?.uid) {
        cloudSync.queueCloudSave(u.uid);
      }
    }
  } catch (e) {
    // Ignore storage parse error
  }
};

interface CinemaStore {
  // Watchlist & History
  watchlist: MediaItem[];
  watchHistory: WatchProgress[];
  
  // Settings
  settings: AppSettings;
  updateSettings: (newSettings: Partial<AppSettings>) => void;

  // Actions for Watchlist
  addToWatchlist: (item: MediaItem) => void;
  removeFromWatchlist: (id: number) => void;
  isInWatchlist: (id: number) => boolean;
  setWatchlist: (items: MediaItem[]) => void;

  // Actions for Watch Progress (Continue Watching)
  saveProgress: (progress: WatchProgress) => void;
  getProgress: (mediaId: number, season?: number, episode?: number) => WatchProgress | undefined;
  removeProgress: (mediaId: number, episode?: number) => void;
  setWatchHistory: (history: WatchProgress[]) => void;

  // Cloud sync helper
  mergeUserData: (watchlist: MediaItem[], watchHistory: WatchProgress[]) => void;
  clearUserData: () => void;

  // Active Playback State
  activeItem: MediaItem | null;
  activeEpisode: Episode | null;
  activeStream: StreamSource | null;
  playerStartTime: number | null;
  isPlayerOpen: boolean;
  
  // Player control actions
  openPlayer: (
    item: MediaItem,
    episode?: Episode | null,
    stream?: StreamSource | null,
    startTime?: number | null
  ) => void;
  closePlayer: () => void;
  setActiveStream: (stream: StreamSource) => void;

  // Active Media Detail Modal
  modalItem: MediaItem | null;
  openModal: (item: MediaItem) => void;
  closeModal: () => void;
}

export const useCinemaStore = create<CinemaStore>()(
  persist(
    (set, get) => ({
      watchlist: [],
      watchHistory: [],
      
      settings: {
        tmdbApiKey: '',
        debridProvider: 'torbox',
        debridApiKey: '',
        autoPlayNext: true,
        defaultQuality: '1080p',
        preferredAudioLanguage: 'en',
      },

      updateSettings: (newSettings) =>
        set((state) => ({
          settings: { ...state.settings, ...newSettings },
        })),

      addToWatchlist: (item) => {
        set((state) => {
          if (state.watchlist.some((i) => i.id === item.id)) return state;
          return { watchlist: [item, ...state.watchlist] };
        });
        triggerCloudSync();
      },

      removeFromWatchlist: (id) => {
        set((state) => ({
          watchlist: state.watchlist.filter((i) => i.id !== id),
        }));
        triggerCloudSync();
      },

      isInWatchlist: (id) => {
        return get().watchlist.some((i) => i.id === id);
      },

      setWatchlist: (watchlist) => {
        set({ watchlist });
        triggerCloudSync();
      },

      saveProgress: (progress) => {
        set((state) => {
          // If user reached the credits (>= 90% watched) or barely started, don't keep in continue watching
          const isFinished = progress.duration > 0 && progress.currentTime >= progress.duration * 0.90;
          if (isFinished) {
            return {
              watchHistory: state.watchHistory.filter(
                (p) => !(p.mediaId === progress.mediaId && p.episode === progress.episode)
              ),
            };
          }

          const filtered = state.watchHistory.filter(
            (p) => !(p.mediaId === progress.mediaId && p.episode === progress.episode)
          );
          return {
            watchHistory: [progress, ...filtered].slice(0, 50),
          };
        });
        triggerCloudSync();
      },

      getProgress: (mediaId, season, episode) => {
        const history = get().watchHistory;
        if (episode !== undefined) {
          return history.find(
            (p) => p.mediaId === mediaId && p.episode === episode
          );
        }
        return history.find((p) => p.mediaId === mediaId);
      },

      removeProgress: (mediaId, episode) => {
        set((state) => ({
          watchHistory: state.watchHistory.filter(
            (p) => !(p.mediaId === mediaId && (episode === undefined || p.episode === episode))
          ),
        }));
        triggerCloudSync();
      },

      setWatchHistory: (watchHistory) => {
        set({ watchHistory });
        triggerCloudSync();
      },

      mergeUserData: (watchlist, watchHistory) =>
        set({
          watchlist,
          watchHistory,
        }),

      clearUserData: () =>
        set({
          watchlist: [],
          watchHistory: [],
        }),

      activeItem: null,
      activeEpisode: null,
      activeStream: null,
      playerStartTime: null,
      isPlayerOpen: false,

      openPlayer: (item, episode = null, stream = null, startTime = null) => {
        // If no explicit startTime passed, check if we have saved progress
        const savedTime =
          startTime !== null && startTime !== undefined
            ? startTime
            : get().getProgress(item.id, undefined, episode?.episodeNumber)?.currentTime || null;

        set({
          activeItem: item,
          activeEpisode: episode,
          activeStream: stream,
          playerStartTime: savedTime,
          isPlayerOpen: true,
        });
      },

      closePlayer: () =>
        set({
          isPlayerOpen: false,
          playerStartTime: null,
        }),

      setActiveStream: (stream) =>
        set({
          activeStream: stream,
        }),

      modalItem: null,
      openModal: (item) => set({ modalItem: item }),
      closeModal: () => set({ modalItem: null }),
    }),
    {
      name: 'cinesphere_storage_v1',
      partialize: (state) => ({
        watchlist: state.watchlist,
        watchHistory: state.watchHistory,
        settings: state.settings,
      }),
    }
  )
);
