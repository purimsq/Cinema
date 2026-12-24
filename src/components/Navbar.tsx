import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, ChevronDown, Home, Film, Tv, TrendingUp, Bookmark, ArrowLeft, X, Wand2, Bell } from 'lucide-react';
import { useCinemaStore } from '../store/useCinemaStore';
import { useAuthStore } from '../store/useAuthStore';
import { useSocialStore, refreshSocialData } from '../store/useSocialStore';
import { ProfileDropdown } from './ProfileDropdown';
import { InboxDrawer } from './InboxDrawer';
import { FilterBar } from './FilterBar';
import { DiscoverFilters } from '../types/cinema';
import logoImg from '../assets/logo.png';

interface NavbarProps {
  onOpenSettings: () => void;
  activeCategory: 'home' | 'movies' | 'series' | 'trending' | 'mylist';
  setActiveCategory: (cat: 'home' | 'movies' | 'series' | 'trending' | 'mylist') => void;
  homeFilters?: DiscoverFilters;
  onHomeFiltersChange?: (next: DiscoverFilters) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenSettings,
  activeCategory,
  setActiveCategory,
  homeFilters,
  onHomeFiltersChange,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { watchlist } = useCinemaStore();
  const { user } = useAuthStore();
  const { friendships, suggestions, openDrawer } = useSocialStore();
  const pendingIncomingCount = friendships.filter(
    (f) => f.status === 'pending' && Boolean(user?.uid) && f.recipientUid === user?.uid
  ).length;
  const removedNoticeCount = friendships.filter(
    (f) => f.status === 'removed' && Boolean(user?.uid) && Boolean(f.removedByUid) && f.removedByUid !== user?.uid
  ).length;
  const unseenSuggestionCount = suggestions.filter((s) => !s.seen).length;
  const unreadCount = pendingIncomingCount + removedNoticeCount + unseenSuggestionCount;

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const lastNonSearchRouteRef = useRef<string>('/');

  const isTitlePage = location.pathname.startsWith('/title');
  const isPersonPage = location.pathname.startsWith('/person');
  const isSearchPage = location.pathname.startsWith('/search');
  const isPickPage = location.pathname.startsWith('/pick');
  const isHomePage = location.pathname === '/';
  const isNavCategoryHighlighted = !isSearchPage && !isPickPage && !isTitlePage && !isPersonPage;

  // Remember last non-search route so closing search returns cleanly in one click
  useEffect(() => {
    if (!isSearchPage) {
      lastNonSearchRouteRef.current = `${location.pathname}${location.search}`;
    }
  }, [location.pathname, location.search, isSearchPage]);

  // Close profile dropdown on navigation
  useEffect(() => {
    setIsProfileOpen(false);
  }, [location.pathname]);

  // Focus input when search opens
  useEffect(() => {
    if (isSearchOpen) {
      searchInputRef.current?.focus();
    }
  }, [isSearchOpen]);

  // Keep search bar in sync with URL without clobbering spaces mid-typing
  useEffect(() => {
    if (isSearchPage) {
      setIsSearchOpen(true);
      const params = new URLSearchParams(location.search);
      const urlQ = params.get('q') || '';
      setSearchQuery((prev) => (prev.trim() === urlQ.trim() ? prev : urlQ));
    } else {
      setSearchQuery('');
      setIsSearchOpen(false);
    }
  }, [location.pathname, location.search, isSearchPage]);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    const params = isSearchPage ? new URLSearchParams(location.search) : new URLSearchParams();
    if (val.trim()) {
      params.set('q', val.trim());
    } else {
      params.delete('q');
    }
    const qs = params.toString();
    const target = qs ? `/search?${qs}` : '/search';
    // Use replace: true when already on /search so typing doesn't create one history entry per letter
    navigate(target, { replace: isSearchPage });
  };

  const handleCloseSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery('');
    if (isSearchPage) {
      navigate(lastNonSearchRouteRef.current || '/', { replace: true });
    }
  };

  return (
    <>
      {/* Top Floating Large Capsule Navbar */}
      <header className="fixed top-0 left-0 right-0 z-40 px-6 sm:px-12 py-3.5 sm:py-4 flex items-center justify-between pointer-events-none transition-all">
        {/* Brand Logo & Back Button (Left) */}
        <div className="pointer-events-auto flex items-center gap-3">
          {/* If on Title or Person Detail Page, show clean Back button */}
          {(isTitlePage || isPersonPage) && (
            <button
              onClick={() => {
                if (window.history.length > 1) {
                  navigate(-1);
                } else {
                  navigate('/');
                }
              }}
              className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-full bg-zinc-900/90 hover:bg-red-600 text-white border border-white/15 transition-all shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold cursor-pointer hover:scale-105"
              title="Return to previous page"
            >
              <ArrowLeft className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              <span>Back</span>
            </button>
          )}

          <button
            onClick={() => {
              setActiveCategory('home');
              navigate('/');
            }}
            className="flex items-center gap-2.5 group cursor-pointer focus:outline-none"
          >
            {/* Crimson Dragon Logo */}
            <div className="relative w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center">
              <img
                src={logoImg}
                alt="Cinema Logo"
                className="w-full h-full object-contain drop-shadow-[0_0_16px_rgba(229,9,20,0.85)] group-hover:scale-110 transition-transform duration-200"
              />
            </div>

            <span className="text-xl sm:text-2xl font-black tracking-tight text-white font-sans drop-shadow-md">
              Cinema
            </span>
          </button>
        </div>

        {/* Floating Frosted Glass Pill Navbar + Subtle Home Filter Trigger (Center) */}
        <div className="pointer-events-auto hidden md:flex items-center gap-2.5">
          <nav className="flex items-center gap-6 sm:gap-8 px-8 py-3 rounded-full frosted-glass-pill text-sm sm:text-[15px] font-semibold transition-all shadow-[0_8px_32px_rgba(0,0,0,0.65)] border border-white/15">
          <button
            onClick={() => setActiveCategory('home')}
            className={`relative transition cursor-pointer ${
              activeCategory === 'home' && isNavCategoryHighlighted
                ? 'text-white font-bold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Home
            {activeCategory === 'home' && isNavCategoryHighlighted && (
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-red-600 rounded-full shadow-[0_0_10px_#ef4444]" />
            )}
          </button>

          <button
            onClick={() => setActiveCategory('movies')}
            className={`relative transition cursor-pointer ${
              activeCategory === 'movies' && isNavCategoryHighlighted
                ? 'text-white font-bold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Movies
            {activeCategory === 'movies' && isNavCategoryHighlighted && (
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-red-600 rounded-full shadow-[0_0_10px_#ef4444]" />
            )}
          </button>

          <button
            onClick={() => setActiveCategory('series')}
            className={`relative transition cursor-pointer ${
              activeCategory === 'series' && isNavCategoryHighlighted
                ? 'text-white font-bold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Series
            {activeCategory === 'series' && isNavCategoryHighlighted && (
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-red-600 rounded-full shadow-[0_0_10px_#ef4444]" />
            )}
          </button>

          <button
            onClick={() => setActiveCategory('trending')}
            className={`relative transition cursor-pointer ${
              activeCategory === 'trending' && isNavCategoryHighlighted
                ? 'text-white font-bold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Trending
            {activeCategory === 'trending' && isNavCategoryHighlighted && (
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-red-600 rounded-full shadow-[0_0_10px_#ef4444]" />
            )}
          </button>

          <button
            onClick={() => setActiveCategory('mylist')}
            className={`relative transition flex items-center gap-1.5 cursor-pointer ${
              activeCategory === 'mylist' && isNavCategoryHighlighted
                ? 'text-white font-bold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            My List
            {watchlist.length > 0 && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 font-bold">
                {watchlist.length}
              </span>
            )}
            {activeCategory === 'mylist' && isNavCategoryHighlighted && (
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-red-600 rounded-full shadow-[0_0_10px_#ef4444]" />
            )}
          </button>

          {/* Netflix-Style Expanding Search in Navbar */}
          <div className="relative flex items-center pl-2 border-l border-white/15">
            {isSearchOpen ? (
              <div className="flex items-center gap-2.5 bg-black/90 px-3.5 py-1.5 rounded-full border border-red-600/50 shadow-lg animate-fade-in">
                <Search className="w-4 h-4 text-zinc-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Titles, people, genres..."
                  className="bg-transparent text-white text-sm placeholder-zinc-500 focus:outline-none w-44 sm:w-60 font-sans"
                />
                <button
                  type="button"
                  onClick={handleCloseSearch}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                  title="Close Search"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setIsSearchOpen(true);
                  if (!isSearchPage) navigate('/search');
                }}
                className="text-zinc-400 hover:text-red-500 transition pl-1 cursor-pointer"
                title="Search (Press /)"
              >
                <Search className="w-4 h-4" />
              </button>
            )}
          </div>
        </nav>

        {(isHomePage || isPickPage) && (
          <div className="flex items-center gap-2">
            {isHomePage && homeFilters && onHomeFiltersChange && (
              <FilterBar
                filters={homeFilters}
                onChange={onHomeFiltersChange}
                subtle
                align="right"
              />
            )}

            <button
              type="button"
              onClick={() => navigate('/pick')}
              className={`h-9 px-3.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition-all duration-200 cursor-pointer backdrop-blur-xl active:scale-95 ${
                isPickPage
                  ? 'bg-[#14141d]/95 border-red-500/60 text-white shadow-[0_0_20px_rgba(229,9,20,0.28)]'
                  : 'bg-zinc-900/35 hover:bg-zinc-900/80 border-white/10 hover:border-red-500/40 text-zinc-400 hover:text-white shadow-[0_8px_24px_rgba(0,0,0,0.35)]'
              }`}
              title="Help me pick a movie or series"
            >
              <Wand2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Pick</span>
            </button>
          </div>
        )}
        </div>

        {/* User Profile & Settings (Right - Padded from floating window controls) */}
        <div className="pointer-events-auto flex items-center gap-3 pr-24 sm:pr-28">
          {(isHomePage || isPickPage) && (
            <div className="md:hidden flex items-center gap-1.5">
              {isHomePage && homeFilters && onHomeFiltersChange && (
                <FilterBar
                  filters={homeFilters}
                  onChange={onHomeFiltersChange}
                  subtle
                  align="right"
                />
              )}
              <button
                type="button"
                onClick={() => navigate('/pick')}
                className={`h-9 px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition-all duration-200 cursor-pointer backdrop-blur-xl active:scale-95 ${
                  isPickPage
                    ? 'bg-[#14141d]/95 border-red-500/60 text-white'
                    : 'bg-zinc-900/35 hover:bg-zinc-900/80 border-white/10 text-zinc-400 hover:text-white'
                }`}
                title="Help me pick a movie or series"
              >
                <Wand2 className="w-3.5 h-3.5 text-amber-400" />
              </button>
            </div>
          )}
          {/* Mobile search trigger */}
          <button
            onClick={() => {
              if (isSearchPage) {
                navigate(lastNonSearchRouteRef.current || '/', { replace: true });
              } else {
                navigate('/search');
              }
            }}
            className="md:hidden p-2.5 rounded-full frosted-glass text-zinc-300 hover:text-white transition cursor-pointer"
            title="Search"
          >
            <Search className="w-4.5 h-4.5" />
          </button>

          {/* Friends & Suggestions Inbox */}
          {user && (
            <button
              onClick={() => {
                setIsProfileOpen(false);
                refreshSocialData(user?.uid);
                openDrawer();
              }}
              className="relative p-2.5 rounded-full frosted-glass text-zinc-300 hover:text-white transition cursor-pointer hover:scale-105 active:scale-95"
              title="Friends & Suggestions"
              aria-label="Friends and suggestions inbox"
            >
              <Bell className="w-4.5 h-4.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-red-600 text-[10px] font-bold text-white flex items-center justify-center ring-2 ring-[#07070a]">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          )}

          {/* Profile Avatar & Dropdown Card */}
          <div className="relative">
            <button
              onClick={() => setIsProfileOpen((prev) => !prev)}
              className="flex items-center gap-2 p-1.5 pl-1.5 pr-2.5 rounded-full frosted-glass text-zinc-300 hover:text-white transition cursor-pointer hover:scale-105 active:scale-95 group"
              title={user ? `${user.displayName} (Account & Settings)` : 'Account & Settings'}
            >
              <div className="relative">
                <img
                  src={
                    user?.photoURL ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80'
                  }
                  alt={user?.displayName || 'User profile'}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover ring-2 ring-red-600/60 shadow-sm"
                />
                {user && (
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-black" />
                )}
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-zinc-400 group-hover:text-white transition-transform duration-200 ${
                  isProfileOpen ? 'rotate-180 text-white' : ''
                }`}
              />
            </button>

            {/* Profile & Settings Dropdown Card with Click Outside */}
            <ProfileDropdown
              isOpen={isProfileOpen}
              onClose={() => setIsProfileOpen(false)}
              onOpenSettings={onOpenSettings}
            />
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar (Phones) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#07070a]/95 backdrop-blur-2xl border-t border-white/10 px-4 py-3 flex items-center justify-around shadow-2xl">
        <button
          onClick={() => {
            setActiveCategory('home');
            navigate('/');
          }}
          className={`flex flex-col items-center gap-1.5 text-xs font-medium transition ${
            activeCategory === 'home' && !isSearchPage ? 'text-red-500 font-bold scale-105' : 'text-zinc-400'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </button>

        <button
          onClick={() => {
            setActiveCategory('movies');
            navigate('/movies');
          }}
          className={`flex flex-col items-center gap-1.5 text-xs font-medium transition ${
            activeCategory === 'movies' ? 'text-red-500 font-bold scale-105' : 'text-zinc-400'
          }`}
        >
          <Film className="w-5 h-5" />
          <span>Movies</span>
        </button>

        <button
          onClick={() => {
            setActiveCategory('series');
            navigate('/series');
          }}
          className={`flex flex-col items-center gap-1.5 text-xs font-medium transition ${
            activeCategory === 'series' ? 'text-red-500 font-bold scale-105' : 'text-zinc-400'
          }`}
        >
          <Tv className="w-5 h-5" />
          <span>Series</span>
        </button>

        <button
          onClick={() => {
            setActiveCategory('trending');
            navigate('/trending');
          }}
          className={`flex flex-col items-center gap-1.5 text-xs font-medium transition ${
            activeCategory === 'trending' ? 'text-red-500 font-bold scale-105' : 'text-zinc-400'
          }`}
        >
          <TrendingUp className="w-5 h-5" />
          <span>Trending</span>
        </button>

        <button
          onClick={() => {
            setActiveCategory('mylist');
            navigate('/mylist');
          }}
          className={`relative flex flex-col items-center gap-1.5 text-xs font-medium transition ${
            activeCategory === 'mylist' ? 'text-red-500 font-bold scale-105' : 'text-zinc-400'
          }`}
        >
          <Bookmark className="w-5 h-5" />
          <span>My List</span>
          {watchlist.length > 0 && (
            <span className="absolute -top-1 right-2 w-2 h-2 rounded-full bg-red-600 ring-2 ring-[#07070a]" />
          )}
        </button>
      </nav>

      <InboxDrawer />
    </>
  );
};
