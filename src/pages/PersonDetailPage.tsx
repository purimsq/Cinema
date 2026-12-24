import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, Film, Loader2, Star } from 'lucide-react';
import { PersonDetails, WatchProgress } from '../types/cinema';
import { tmdb } from '../services/tmdb';
import { MediaCard } from '../components/MediaCard';
import { useCinemaStore } from '../store/useCinemaStore';

const PAGE_SIZE = 18;
type CreditFilter = 'all' | 'movie' | 'tv';

function formatBirthLabel(birthday?: string): string {
  if (!birthday) return '';
  try {
    const parts = birthday.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return birthday;
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    const formatted = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const now = new Date();
    let age = now.getFullYear() - parts[0];
    const mDiff = now.getMonth() - (parts[1] - 1);
    if (mDiff < 0 || (mDiff === 0 && now.getDate() < parts[2])) age--;
    return age > 0 && age < 120 ? `${formatted} (${age})` : formatted;
  } catch {
    return birthday;
  }
}

export const PersonDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { watchHistory } = useCinemaStore();

  const personId = Number(id);
  const [person, setPerson] = useState<PersonDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [expandBio, setExpandBio] = useState(false);
  const [creditTab, setCreditTab] = useState<CreditFilter>('all');

  const progressMap = useMemo(() => {
    const map: Record<number, WatchProgress> = {};
    watchHistory.forEach((p) => {
      if (!map[p.mediaId]) map[p.mediaId] = p;
    });
    return map;
  }, [watchHistory]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setVisibleCount(PAGE_SIZE);
    setExpandBio(false);
    setCreditTab('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    tmdb
      .getPersonDetails(personId)
      .then((data) => {
        if (isMounted) {
          setPerson(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [personId]);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const filteredCredits = useMemo(() => {
    if (!person) return [];
    if (creditTab === 'movie') return person.credits.filter((c) => c.mediaType === 'movie');
    if (creditTab === 'tv') return person.credits.filter((c) => c.mediaType !== 'movie');
    return person.credits;
  }, [person, creditTab]);

  const movieCount = useMemo(
    () => (person ? person.credits.filter((c) => c.mediaType === 'movie').length : 0),
    [person]
  );
  const seriesCount = useMemo(
    () => (person ? person.credits.filter((c) => c.mediaType !== 'movie').length : 0),
    [person]
  );

  if (loading) {
    return (
      <div className="min-h-[82vh] bg-[#07070a] flex flex-col items-center justify-center gap-3 pt-16 animate-fade-in">
        <Loader2 className="w-7 h-7 text-red-500 animate-spin" />
        <p className="text-xs font-medium text-zinc-400">Loading actor profile...</p>
      </div>
    );
  }

  if (!person) {
    return (
      <div className="max-w-5xl mx-auto px-6 sm:px-10 pt-28 pb-16 text-center space-y-4 animate-fade-in">
        <Film className="w-10 h-10 text-zinc-600 mx-auto" />
        <h2 className="text-xl font-bold text-white">Actor details unavailable</h2>
        <p className="text-xs text-zinc-400">We couldn&apos;t load this profile right now.</p>
        <button
          type="button"
          onClick={handleBack}
          className="px-5 py-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-2 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Go Back</span>
        </button>
      </div>
    );
  }

  // Pick crisp backdrop from the actor's top film/series (matching Home Hero style)
  const backdropPool = person.credits
    .map((c) => c.backdropPath)
    .filter((b): b is string => Boolean(b && b.length > 5 && !b.includes('unsplash.com/photo-1489599849927')));
  const primaryHeroBg = backdropPool[0] || person.profilePath;
  const knownFor = person.credits.slice(0, 3);

  const visibleCredits = filteredCredits.slice(0, visibleCount);
  const hasMore = visibleCount < filteredCredits.length;

  return (
    <div className="min-h-screen bg-[#07070a] font-sans pb-16 animate-fade-in">
      {/* Full-Bleed Slideshow-Style Hero Section (no enclosed card box) */}
      <div className="relative w-full min-h-[520px] sm:min-h-[580px] flex items-end overflow-hidden pt-28 sm:pt-32 pb-12">
        {/* Sharp Background Backdrop + Localized Scrims matching Home Slideshow */}
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
          {primaryHeroBg && (
            <img
              src={primaryHeroBg}
              alt=""
              className="w-full h-full object-cover object-[center_20%] filter brightness-[0.84] contrast-[1.06] saturate-[1.06]"
            />
          )}
          <div className="absolute inset-y-0 left-0 w-full md:w-[68%] lg:w-[62%] bg-[linear-gradient(90deg,rgba(7,7,10,0.94)_0%,rgba(7,7,10,0.72)_46%,rgba(7,7,10,0.22)_78%,transparent_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(0deg,#07070a_0%,rgba(7,7,10,0.52)_28%,transparent_64%)]" />
          <div className="absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-[#07070a]/70 to-transparent" />
        </div>

        {/* Direct Foreground Content (Portrait + Details on Open Canvas) */}
        <div className="relative z-10 max-w-7xl w-full mx-auto px-6 sm:px-12">
          <div className="flex flex-col md:flex-row md:items-end gap-6 sm:gap-8 lg:gap-10">
            {/* Actor Portrait */}
            <div className="w-40 sm:w-48 lg:w-52 aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-900 border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.9)] shrink-0 mx-auto md:mx-0">
              {person.profilePath ? (
                <img
                  src={person.profilePath}
                  alt={person.name}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-4xl font-black text-zinc-600">
                  {person.name.charAt(0)}
                </div>
              )}
            </div>

            {/* Details Directly Over Hero Background */}
            <div className="flex-1 flex flex-col justify-end gap-4 min-w-0">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  {person.knownForDepartment && (
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-600/20 border border-red-500/40 text-[10px] font-mono uppercase tracking-widest text-red-400 font-bold backdrop-blur-md">
                      {person.knownForDepartment}
                    </span>
                  )}
                  <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-none drop-shadow-xl">
                    {person.name}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 text-xs text-zinc-100 [text-shadow:0_2px_10px_rgba(0,0,0,0.9)]">
                  {person.birthday && (
                    <span className="inline-flex items-center gap-1.5 bg-black/55 backdrop-blur-md border border-white/12 px-2.5 py-1 rounded-full">
                      <Calendar className="w-3.5 h-3.5 text-red-400" />
                      <span>{formatBirthLabel(person.birthday)}</span>
                    </span>
                  )}
                  {person.placeOfBirth && (
                    <span className="inline-flex items-center gap-1.5 bg-black/55 backdrop-blur-md border border-white/12 px-2.5 py-1 rounded-full">
                      <MapPin className="w-3.5 h-3.5 text-zinc-300" />
                      <span className="truncate max-w-[260px]">{person.placeOfBirth}</span>
                    </span>
                  )}
                  <span className="px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/12 text-zinc-200 font-mono text-[11px] font-semibold">
                    {person.credits.length} {person.credits.length === 1 ? 'Credit' : 'Credits'}
                  </span>
                </div>

                {person.biography ? (
                  <div>
                    <p
                      className={`text-xs sm:text-sm text-zinc-200 leading-relaxed max-w-3xl [text-shadow:0_2px_14px_rgba(0,0,0,0.95)] ${
                        expandBio ? '' : 'line-clamp-3'
                      }`}
                    >
                      {person.biography}
                    </p>
                    {person.biography.length > 220 && (
                      <button
                        type="button"
                        onClick={() => setExpandBio((b) => !b)}
                        className="mt-1 text-xs font-semibold text-zinc-300 hover:text-white [text-shadow:0_1px_6px_rgba(0,0,0,0.9)] cursor-pointer"
                      >
                        {expandBio ? 'Show less' : 'Read full biography'}
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm text-zinc-400 [text-shadow:0_2px_10px_rgba(0,0,0,0.9)]">
                    No biography available for {person.name}.
                  </p>
                )}
              </div>

              {/* Known For Strip */}
              {knownFor.length > 0 && (
                <div className="pt-2 space-y-2 max-w-3xl">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-300 font-bold [text-shadow:0_1px_8px_rgba(0,0,0,0.9)]">
                    Known For
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {knownFor.map((kf) => (
                      <button
                        type="button"
                        key={`kf-${kf.mediaType}-${kf.id}`}
                        onClick={() => navigate(`/title/${kf.mediaType || 'movie'}/${kf.id}`)}
                        className="group flex items-center gap-3 p-2 rounded-xl bg-black/55 hover:bg-black/80 backdrop-blur-md border border-white/12 hover:border-red-500/50 transition text-left cursor-pointer"
                      >
                        <img
                          src={kf.posterPath}
                          alt={kf.title}
                          className="w-10 h-14 rounded-lg object-cover shrink-0 shadow"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-white group-hover:text-red-400 transition truncate">
                            {kf.title}
                          </p>
                          <div className="flex items-center gap-1.5 text-[11px] text-zinc-300 mt-0.5">
                            {kf.voteAverage > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-amber-400 font-semibold">
                                <Star className="w-2.5 h-2.5 fill-current" />
                                {kf.voteAverage}
                              </span>
                            )}
                            {kf.releaseDate && kf.releaseDate !== 'N/A' && (
                              <span>· {kf.releaseDate.slice(0, 4)}</span>
                            )}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Filmography / Acted Titles Grid */}
      <section className="max-w-7xl mx-auto px-6 sm:px-12 space-y-5 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/8 pb-3">
          <div className="flex items-center gap-3">
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Filmography
            </h2>
            <span className="text-xs font-mono text-zinc-400">
              Showing {visibleCredits.length} of {filteredCredits.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                { value: 'all', label: `All (${person.credits.length})` },
                { value: 'movie', label: `Movies (${movieCount})` },
                { value: 'tv', label: `Series (${seriesCount})` },
              ] as { value: CreditFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setCreditTab(tab.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  creditTab === tab.value
                    ? 'bg-white text-black border-white'
                    : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-zinc-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {visibleCredits.length > 0 ? (
          <div className="space-y-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {visibleCredits.map((item) => (
                <MediaCard
                  key={`${item.mediaType}-${item.id}`}
                  media={item}
                  progress={progressMap[item.id]}
                />
              ))}
            </div>

            <div className="flex justify-center pt-2">
              {hasMore ? (
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="px-7 py-2.5 rounded-full bg-zinc-900 hover:bg-red-600 border border-white/15 hover:border-red-500 text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
                >
                  Load More ({Math.min(PAGE_SIZE, filteredCredits.length - visibleCount)} more)
                </button>
              ) : (
                <p className="text-xs font-medium text-zinc-500 py-2">
                  No more titles to load &mdash; showing all {filteredCredits.length}{' '}
                  {filteredCredits.length === 1 ? 'title' : 'titles'}.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#0d0d13] border border-white/8 py-12 text-center text-xs text-zinc-400">
            No {creditTab === 'movie' ? 'movies' : creditTab === 'tv' ? 'series' : 'titles'} found for this actor.
          </div>
        )}
      </section>
    </div>
  );
};

export default PersonDetailPage;
