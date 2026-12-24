import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Bookmark, Keyboard, Loader2 } from 'lucide-react';
import { MediaItem, WatchProgress, DiscoverFilters } from './types/cinema';
import { DEFAULT_FILTERS } from './utils/genres';
import { useCinemaStore } from './store/useCinemaStore';
import { tmdb } from './services/tmdb';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { TitleDetailPage } from './pages/TitleDetailPage';
import { SearchPage } from './pages/SearchPage';
import { VideoPlayer } from './components/VideoPlayer';

const PickForMePage = lazy(() => import('./pages/PickForMePage'));
const PersonDetailPage = lazy(() => import('./pages/PersonDetailPage'));

const RouteSpinner: React.FC = () => (
  <div className="min-h-[82vh] flex flex-col items-center justify-center gap-3 pt-16 animate-fade-in">
    <Loader2 className="w-7 h-7 text-red-500 animate-spin" />
    <p className="text-xs font-medium text-zinc-400">Loading...</p>
  </div>
);
import { SettingsModal } from './components/SettingsModal';
import { AuthModal } from './components/AuthModal';
import { MediaCard } from './components/MediaCard';
import { AuthPage } from './pages/AuthPage';
import { TitleBar } from './components/TitleBar';
import { useAuthStore, initAuthListener } from './store/useAuthStore';
import { refreshSocialData } from './store/useSocialStore';
import logoImg from './assets/logo.png';

// My List (Watchlist) Component (Compact)
const MyListPage: React.FC<{ onOpenModal: (item: MediaItem) => void }> = ({ onOpenModal }) => {
  const { watchlist, watchHistory } = useCinemaStore();
  const navigate = useNavigate();

  const progressMap = useMemo(() => {
    const map: Record<number, WatchProgress> = {};
    watchHistory.forEach((item) => {
      map[item.mediaId] = item;
    });
    return map;
  }, [watchHistory]);

  return (
    <div className="max-w-7xl mx-auto px-6 sm:px-12 pt-20 pb-16 animate-fade-in font-sans">
      <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-3">
        <div className="p-2.5 rounded-xl btn-cinema-red text-white shadow-md">
          <Bookmark className="w-5 h-5 fill-current" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">My List</h1>
          <p className="text-[11px] text-zinc-400">
            Your saved movies, anime and TV series ({watchlist.length} {watchlist.length === 1 ? 'title' : 'titles'})
          </p>
        </div>
      </div>

      {watchlist.length === 0 ? (
        <div className="py-20 text-center rounded-2xl frosted-glass border border-white/10 space-y-2.5">
          <Bookmark className="w-10 h-10 text-zinc-600 mx-auto" />
          <p className="text-base font-bold text-zinc-200">Your list is currently empty</p>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            Click the plus icon on any movie or series card to add it to your private list.
          </p>
          <button
            onClick={() => navigate('/')}
            className="mt-3 px-5 py-2 rounded-full btn-cinema-red text-white text-xs font-bold transition cursor-pointer"
          >
            Explore Catalog
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5">
          {watchlist.map((item) => (
            <MediaCard
              key={item.id}
              media={item}
              progress={progressMap[item.id]}
              onSelect={onOpenModal}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { settings, isPlayerOpen } = useCinemaStore();
  const { user } = useAuthStore();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [homeFilters, setHomeFilters] = useState<DiscoverFilters>(DEFAULT_FILTERS);

  // Initialize Firebase Auth listener & cloud sync
  useEffect(() => {
    const unsubscribe = initAuthListener();
    return () => {
      unsubscribe();
    };
  }, []);

  // Re-sync friends & suggestions whenever window regains focus or network reconnects
  useEffect(() => {
    if (!user?.uid) return;
    refreshSocialData(user.uid);
    const onFocusOrOnline = () => refreshSocialData(user.uid);
    window.addEventListener('focus', onFocusOrOnline);
    window.addEventListener('online', onFocusOrOnline);
    return () => {
      window.removeEventListener('focus', onFocusOrOnline);
      window.removeEventListener('online', onFocusOrOnline);
    };
  }, [user?.uid]);

  // Initialize TMDB key if saved
  useEffect(() => {
    if (settings.tmdbApiKey) {
      tmdb.setApiKey(settings.tmdbApiKey);
    }
  }, [settings.tmdbApiKey]);

  // Scroll to top and reset filters on route change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setHomeFilters(DEFAULT_FILTERS);
  }, [location.pathname]);

  // Determine active category based on URL path
  const activeCategory = useMemo<'home' | 'movies' | 'series' | 'trending' | 'mylist'>(() => {
    const p = location.pathname;
    if (p === '/movies') return 'movies';
    if (p === '/series') return 'series';
    if (p === '/trending') return 'trending';
    if (p === '/mylist') return 'mylist';
    return 'home';
  }, [location.pathname]);

  // Switch category by navigating
  const handleCategoryChange = (cat: 'home' | 'movies' | 'series' | 'trending' | 'mylist') => {
    switch (cat) {
      case 'movies':
        navigate('/movies');
        break;
      case 'series':
        navigate('/series');
        break;
      case 'trending':
        navigate('/trending');
        break;
      case 'mylist':
        navigate('/mylist');
        break;
      case 'home':
      default:
        navigate('/');
        break;
    }
  };

  // Navigating to Title Details Page
  const handleOpenTitle = (item: MediaItem) => {
    navigate(`/title/${item.mediaType || 'movie'}/${item.id}`);
  };

  // Global Keyboard Shortcuts (Press / to search)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isPlayerOpen) return;

      if (e.key === '/' && !location.pathname.startsWith('/search') && !isSettingsOpen) {
        e.preventDefault();
        navigate('/search');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlayerOpen, isSettingsOpen, location.pathname, navigate]);

  // Whether current page is a Title Detail page
  const isTitleDetailPage = location.pathname.startsWith('/title');

  // Compulsory Authentication Gate: Unauthenticated users must authenticate first
  if (!user) {
    return (
      <div className="relative h-screen w-screen overflow-hidden bg-black select-none">
        <TitleBar />
        <AuthPage />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07070a] text-[#f1f5f9] flex flex-col justify-between selection:bg-red-600 selection:text-white font-sans">
      <TitleBar />

      {/* Floating Compact Capsule Navbar */}
      <Navbar
        onOpenSettings={() => setIsSettingsOpen(true)}
        activeCategory={activeCategory}
        setActiveCategory={handleCategoryChange}
        homeFilters={homeFilters}
        onHomeFiltersChange={setHomeFilters}
      />

      {/* Main Routed Content */}
      <main className="flex-1 pb-12 animate-page-roll-in">
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                activeCategory="home"
                onOpenModal={handleOpenTitle}
                filters={homeFilters}
                onFiltersChange={setHomeFilters}
              />
            }
          />
          <Route
            path="/movies"
            element={
              <HomePage
                activeCategory="movies"
                onOpenModal={handleOpenTitle}
                filters={homeFilters}
                onFiltersChange={setHomeFilters}
              />
            }
          />
          <Route
            path="/series"
            element={
              <HomePage
                activeCategory="series"
                onOpenModal={handleOpenTitle}
                filters={homeFilters}
                onFiltersChange={setHomeFilters}
              />
            }
          />
          <Route
            path="/trending"
            element={
              <HomePage
                activeCategory="trending"
                onOpenModal={handleOpenTitle}
                filters={homeFilters}
                onFiltersChange={setHomeFilters}
              />
            }
          />
          <Route
            path="/mylist"
            element={<MyListPage onOpenModal={handleOpenTitle} />}
          />
          <Route path="/search" element={<SearchPage />} />
          <Route
            path="/pick"
            element={
              <Suspense fallback={<RouteSpinner />}>
                <PickForMePage />
              </Suspense>
            }
          />
          <Route
            path="/person/:id"
            element={
              <Suspense fallback={<RouteSpinner />}>
                <PersonDetailPage />
              </Suspense>
            }
          />
          <Route path="/title/:type/:id" element={<TitleDetailPage />} />
          <Route path="/title/:id" element={<TitleDetailPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Compact Cinema Footer (Hidden on Title Detail Page) */}
      {!isTitleDetailPage && (
        <footer className="border-t border-white/5 bg-[#050507] py-6 text-xs text-zinc-500">
          <div className="max-w-7xl mx-auto px-6 sm:px-12 flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <img src={logoImg} alt="Cinema Logo" className="w-5 h-5 object-contain" />
              <span className="font-bold text-white">Cinema</span>
              <span>— Ad-Free High Speed Streaming Engine</span>
            </div>

            <div className="flex items-center gap-3.5 text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Keyboard className="w-3 h-3 text-zinc-500" />
                <kbd className="px-1.5 py-0.2 rounded bg-zinc-800 border border-zinc-700 font-mono text-[10px] text-zinc-300">
                  /
                </kbd>{' '}
                Search
              </span>
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.2 rounded bg-zinc-800 border border-zinc-700 font-mono text-[10px] text-zinc-300">
                  Space
                </kbd>{' '}
                Play/Pause
              </span>
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.2 rounded bg-zinc-800 border border-zinc-700 font-mono text-[10px] text-zinc-300">
                  F
                </kbd>{' '}
                Fullscreen
              </span>
            </div>
          </div>
        </footer>
      )}

      {/* Fullscreen Video Player */}
      <VideoPlayer />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* Authentication & Account Recovery Modal */}
      <AuthModal />
    </div>
  );
};

export default App;
