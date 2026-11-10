import React, { useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  X,
  FastForward,
  SkipForward,
  Film,
  Server,
  Tv,
  ChevronDown,
  Settings,
  Check,
  Maximize,
  Minimize,
} from 'lucide-react';
import { useCinemaStore } from '../store/useCinemaStore';
import { StreamSource, Episode } from '../types/cinema';
import { tmdb } from '../services/tmdb';
import { streamResolver, EMBED_SERVERS } from '../services/streamResolver';
import { SeasonDropdown } from './SeasonDropdown';
import Hls from 'hls.js';

export const VideoPlayer: React.FC = () => {
  const {
    activeItem,
    activeEpisode,
    activeStream,
    playerStartTime,
    isPlayerOpen,
    closePlayer,
    saveProgress,
    removeProgress,
    getProgress,
    setActiveStream,
    openPlayer,
    settings,
  } = useCinemaStore();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sourceMenuRef = useRef<HTMLDivElement | null>(null);
  const settingsMenuRef = useRef<HTMLDivElement | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const seekTimeoutRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showControls, setShowControls] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [showSettingsMenu, setShowSettingsMenu] = useState<boolean>(false);
  const [showSourceMenu, setShowSourceMenu] = useState<boolean>(false);
  const [showEpisodeDrawer, setShowEpisodeDrawer] = useState<boolean>(false);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [seasonEpisodes, setSeasonEpisodes] = useState<Episode[]>([]);
  const [seekFeedback, setSeekFeedback] = useState<'forward' | 'rewind' | null>(null);
  const [playPauseFeedback, setPlayPauseFeedback] = useState<'play' | 'pause' | null>(null);
  const [availableStreams, setAvailableStreams] = useState<StreamSource[]>([]);
  const [embedTimeOffset, setEmbedTimeOffset] = useState<number | null>(null);
  const [isWindowMaximized, setIsWindowMaximized] = useState<boolean>(false);

  useEffect(() => {
    if (!window.electronAPI?.onMaximizedChange) return;

    window.electronAPI.isMaximized?.().then((max) => {
      setIsWindowMaximized(Boolean(max));
    });

    const unsubscribe = window.electronAPI.onMaximizedChange((max) => {
      setIsWindowMaximized(max);
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const isEffectivelyMaximized =
    isWindowMaximized ||
    isFullscreen ||
    (typeof window !== 'undefined' &&
      (window.innerWidth >= window.screen.availWidth - 20 ||
        window.innerHeight >= window.screen.availHeight - 20 ||
        Boolean(document.fullscreenElement)));

  // HLS.js streaming & Quality state
  const hlsRef = useRef<Hls | null>(null);
  const [qualityLevels, setQualityLevels] = useState<{ id: number; height: number; bitrate: number }[]>([]);
  const [currentQualityIndex, setCurrentQualityIndex] = useState<number>(-1); // -1 = Auto
  const [settingsTab, setSettingsTab] = useState<'speed' | 'quality'>('speed');

  // Focus container immediately when player opens so keyboard events work without clicking first
  useEffect(() => {
    if (isPlayerOpen && containerRef.current) {
      containerRef.current.focus();
    }
  }, [isPlayerOpen]);

  // Lock body and html scrolling when player is open so page behind never scrolls
  useEffect(() => {
    if (isPlayerOpen) {
      const prevBodyOverflow = document.body.style.overflow;
      const prevHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevBodyOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
      };
    }
  }, [isPlayerOpen]);

  // Reset season and embed offset when opening new item
  useEffect(() => {
    if (activeItem && isPlayerOpen) {
      setSelectedSeason(1);
      setEmbedTimeOffset(playerStartTime || null);
    }
  }, [activeItem?.id, isPlayerOpen, playerStartTime]);

  // Set initial estimated duration based on TMDB metadata so timeline scrubber has accurate duration
  useEffect(() => {
    if (activeItem && isPlayerOpen) {
      const estimatedDuration = (activeEpisode?.runtime || activeItem.runtime || 110) * 60;
      setDuration((prev) => (prev > 0 ? prev : estimatedDuration));
      if (playerStartTime && playerStartTime > 0) {
        setCurrentTime(playerStartTime);
      }
    }
  }, [activeItem, activeEpisode, isPlayerOpen, playerStartTime]);

  // Fetch exact runtime from TMDB if not already present on activeItem (e.g. from trending or search lists)
  useEffect(() => {
    if (activeItem && !activeItem.runtime && !activeEpisode?.runtime && isPlayerOpen) {
      tmdb.getTitleDetails(activeItem.mediaType || 'movie', activeItem.id).then((details) => {
        if (details?.runtime && details.runtime > 0) {
          setDuration(details.runtime * 60);
        }
      });
    }
  }, [activeItem?.id, activeEpisode?.runtime, isPlayerOpen]);

  // Fetch season episodes if TV show so user can switch episodes inside the player
  useEffect(() => {
    if (activeItem && activeItem.mediaType !== 'movie' && isPlayerOpen) {
      tmdb.getSeasonEpisodes(activeItem.id, selectedSeason).then((eps) => {
        setSeasonEpisodes(eps);
      });
    }
  }, [activeItem, selectedSeason, isPlayerOpen]);

  // Resolve available streams when player opens
  useEffect(() => {
    if (activeItem && isPlayerOpen) {
      const epNum = activeEpisode?.episodeNumber || 1;
      const startTime = playerStartTime || undefined;
      streamResolver
        .resolveStreams(activeItem, settings, selectedSeason, epNum, startTime)
        .then((streams) => {
          setAvailableStreams(streams);
          if (!activeStream && streams.length > 0) {
            setActiveStream(streams[0]);
          }
        });
    }
  }, [activeItem, activeEpisode, isPlayerOpen, selectedSeason, settings, playerStartTime]);

  // Listen to VidLink & standard embed postMessage events to synchronize scrubber & play state
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PLAYER_EVENT' && event.data.data) {
        const { event: evt, currentTime: cur, duration: dur } = event.data.data;
        if (typeof cur === 'number' && !isNaN(cur)) {
          setCurrentTime(cur);
        }
        if (typeof dur === 'number' && dur > 0 && !isNaN(dur)) {
          setDuration(dur);
        }
        if (evt === 'play') {
          setIsPlaying(true);
        } else if (evt === 'pause') {
          setIsPlaying(false);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const currentStream = activeStream || availableStreams[0];
  const isEmbedMode =
    currentStream?.isEmbed ??
    (currentStream?.url ? /vidlink|vidsrc|embed\.su|autoembed|2embed/i.test(currentStream.url) : true);

  // Build stream URL with unmuted start parameters & direct seeking sync
  let currentStreamUrl =
    currentStream?.url ||
    (activeItem?.mediaType === 'movie'
      ? `https://vidlink.pro/movie/${activeItem?.id || ''}?primaryColor=e50914&autoplay=false`
      : `https://vidlink.pro/tv/${activeItem?.id || ''}/${selectedSeason}/${activeEpisode?.episodeNumber || 1}?primaryColor=e50914&autoplay=false`);

  const effectiveStartTime = embedTimeOffset !== null ? embedTimeOffset : (playerStartTime || null);

  if (effectiveStartTime && effectiveStartTime > 5 && currentStreamUrl.includes('vidlink.pro')) {
    if (currentStreamUrl.includes('startAt=')) {
      currentStreamUrl = currentStreamUrl.replace(/startAt=\d+/, `startAt=${Math.floor(effectiveStartTime)}`);
    } else {
      currentStreamUrl += `&startAt=${Math.floor(effectiveStartTime)}`;
    }
    // When seeking, ensure autoplay is set so stream resumes immediately
    if (embedTimeOffset !== null && !currentStreamUrl.includes('autoplay=true')) {
      currentStreamUrl = currentStreamUrl.replace('autoplay=false', 'autoplay=true');
    }
  }

  // Initialize HLS.js for direct .m3u8 streams with Quality Switching
  useEffect(() => {
    if (!isEmbedMode && videoRef.current && currentStreamUrl) {
      if (currentStreamUrl.includes('.m3u8')) {
        if (Hls.isSupported()) {
          if (hlsRef.current) {
            hlsRef.current.destroy();
          }
          const hls = new Hls({
            enableWorker: true,
            lowLatencyMode: true,
          });
          hls.loadSource(currentStreamUrl);
          hls.attachMedia(videoRef.current);
          hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
            const levels = data.levels.map((lvl, idx) => ({
              id: idx,
              height: lvl.height,
              bitrate: lvl.bitrate,
            }));
            setQualityLevels(levels);
            if (playerStartTime && playerStartTime > 10) {
              videoRef.current!.currentTime = playerStartTime;
            }
            videoRef.current?.play().catch(() => setIsPlaying(false));
          });
          hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
            setCurrentQualityIndex(data.level);
          });
          hlsRef.current = hls;
        } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
          videoRef.current.src = currentStreamUrl;
        }
      }
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [currentStreamUrl, isEmbedMode, playerStartTime]);

  // Real-time playback progress ticker when playing in embed mode
  useEffect(() => {
    if (!isPlaying || !isPlayerOpen) return;
    const tick = window.setInterval(() => {
      setCurrentTime((prev) => {
        const maxDur = duration || 7200;
        if (prev >= maxDur) return prev;
        return prev + 1;
      });
    }, 1000);

    return () => window.clearInterval(tick);
  }, [isPlaying, isPlayerOpen, duration]);

  // Netflix/YouTube Auto-hide controls timer (wakes up on mouse move, clicks, touch, scroll)
  const resetControlsTimeout = () => {
    setShowControls(true);
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => {
      if (!showSourceMenu && !showEpisodeDrawer && !showSettingsMenu) {
        setShowControls(false);
      }
    }, 2800);
  };

  // Scroll & Wheel wake-up: Scrolling anywhere on the screen reveals controls
  useEffect(() => {
    if (!isPlayerOpen) return;
    const handleActivity = () => {
      resetControlsTimeout();
    };

    window.addEventListener('wheel', handleActivity, { passive: true });
    window.addEventListener('scroll', handleActivity, { passive: true });
    window.addEventListener('mousemove', handleActivity, { passive: true });

    return () => {
      window.removeEventListener('wheel', handleActivity);
      window.removeEventListener('scroll', handleActivity);
      window.removeEventListener('mousemove', handleActivity);
    };
  }, [isPlayerOpen, showSourceMenu, showEpisodeDrawer, showSettingsMenu]);

  // Close server and settings dropdowns when clicking outside
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent | TouchEvent) => {
      if (
        showSourceMenu &&
        sourceMenuRef.current &&
        !sourceMenuRef.current.contains(e.target as Node)
      ) {
        setShowSourceMenu(false);
      }
      if (
        showSettingsMenu &&
        settingsMenuRef.current &&
        !settingsMenuRef.current.contains(e.target as Node)
      ) {
        setShowSettingsMenu(false);
      }
    };

    if (showSourceMenu || showSettingsMenu) {
      document.addEventListener('mousedown', handleGlobalClick);
      document.addEventListener('touchstart', handleGlobalClick);
    }

    return () => {
      document.removeEventListener('mousedown', handleGlobalClick);
      document.removeEventListener('touchstart', handleGlobalClick);
    };
  }, [showSourceMenu, showSettingsMenu]);

  // Prevent unauthorized popup windows from ads while player is active
  useEffect(() => {
    if (isPlayerOpen) {
      const originalOpen = window.open;
      window.open = function (...args) {
        console.warn('Blocked unauthorized popup/ad attempt during playback:', args);
        return null;
      };
      return () => {
        window.open = originalOpen;
      };
    }
  }, [isPlayerOpen]);

  const triggerSeekFeedback = (type: 'forward' | 'rewind') => {
    setSeekFeedback(type);
    if (seekTimeoutRef.current) window.clearTimeout(seekTimeoutRef.current);
    seekTimeoutRef.current = window.setTimeout(() => setSeekFeedback(null), 650);
  };

  const triggerPlayPauseFeedback = (state: 'play' | 'pause') => {
    setPlayPauseFeedback(state);
    setTimeout(() => setPlayPauseFeedback(null), 600);
  };

  // Play / Pause Toggle (Fully functional in both Embed and Native Video modes)
  const togglePlay = () => {
    resetControlsTimeout();
    const nextPlaying = !isPlaying;
    setIsPlaying(nextPlaying);
    triggerPlayPauseFeedback(nextPlaying ? 'play' : 'pause');

    if (isEmbedMode) {
      const iframe = iframeRef.current;
      if (iframe && iframe.contentWindow) {
        const action = nextPlaying ? 'play' : 'pause';
        iframe.contentWindow.postMessage({ context: 'vidlink', action }, '*');
        iframe.contentWindow.postMessage({ type: 'PLAYER_ACTION', action }, '*');
        iframe.contentWindow.postMessage(
          { event: 'command', func: nextPlaying ? 'playVideo' : 'pauseVideo' },
          '*'
        );
        iframe.contentWindow.postMessage({ method: action }, '*');
      }
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  // Direct Seeking Controller tied to the stream behind it
  const seekTo = (targetSeconds: number) => {
    resetControlsTimeout();
    const maxDur = duration || 7200;
    const clamped = Math.max(0, Math.min(maxDur, Math.round(targetSeconds)));
    setCurrentTime(clamped);

    if (videoRef.current) {
      videoRef.current.currentTime = clamped;
    }

    if (isEmbedMode) {
      // 1. Post message to player engine
      const iframe = iframeRef.current;
      if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage({ context: 'vidlink', action: 'seek', time: clamped }, '*');
        iframe.contentWindow.postMessage({ type: 'SEEK', time: clamped }, '*');
        iframe.contentWindow.postMessage({ event: 'command', func: 'seekTo', args: [clamped, true] }, '*');
      }

      // 2. Update offset state to re-position stream at exact timestamp
      setEmbedTimeOffset(clamped);
      setIsPlaying(true);
    }
  };

  // Keyboard Shortcuts (Captured in capture phase so Spacebar & Seeking ALWAYS work)
  useEffect(() => {
    if (!isPlayerOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept typing if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Spacebar ALWAYS works for play/pause
      if (e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        e.stopPropagation();
        togglePlay();
        return;
      }

      resetControlsTimeout();
      const video = videoRef.current;

      switch (e.key.toLowerCase()) {
        case 'k':
          e.preventDefault();
          togglePlay();
          break;
        case 'arrowleft':
          e.preventDefault();
          seekTo(currentTime - 10);
          triggerSeekFeedback('rewind');
          break;
        case 'arrowright':
          e.preventDefault();
          seekTo(currentTime + 10);
          triggerSeekFeedback('forward');
          break;
        case 'arrowup':
          e.preventDefault();
          setVolume((v) => {
            const nv = Math.min(1, v + 0.1);
            if (video) {
              video.volume = nv;
              video.muted = nv === 0;
            }
            setIsMuted(nv === 0);
            return nv;
          });
          break;
        case 'arrowdown':
          e.preventDefault();
          setVolume((v) => {
            const nv = Math.max(0, v - 0.1);
            if (video) {
              video.volume = nv;
              video.muted = nv === 0;
            }
            setIsMuted(nv === 0);
            return nv;
          });
          break;
        case 'f':
          e.preventDefault();
          toggleFullscreen();
          break;
        case 'm':
          e.preventDefault();
          toggleMute();
          break;
        case 's':
          e.preventDefault();
          skipIntro();
          break;
        case 'n':
          e.preventDefault();
          handlePlayNextEpisode();
          break;
        case 'escape':
          if (showEpisodeDrawer) {
            setShowEpisodeDrawer(false);
          } else if (showSourceMenu) {
            setShowSourceMenu(false);
          } else if (showSettingsMenu) {
            setShowSettingsMenu(false);
          } else if (!isFullscreen) {
            closePlayer();
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [
    isPlayerOpen,
    isPlaying,
    currentTime,
    duration,
    isFullscreen,
    seasonEpisodes,
    activeEpisode,
    showEpisodeDrawer,
    showSourceMenu,
    showSettingsMenu,
    isEmbedMode,
  ]);

  // Periodic Save Progress & Credits / Finish Detection
  useEffect(() => {
    if (!activeItem || !isPlayerOpen) return;

    saveProgress({
      mediaId: activeItem.id,
      mediaType: activeItem.mediaType,
      title: activeItem.title,
      posterPath: activeItem.posterPath,
      backdropPath: activeItem.backdropPath,
      currentTime: currentTime || (playerStartTime || 1),
      duration: duration || 7200,
      episode: activeEpisode?.episodeNumber,
      updatedAt: Date.now(),
    });

    const interval = window.setInterval(() => {
      if (duration > 0 && currentTime > 0) {
        if (currentTime >= duration * 0.9) {
          removeProgress(activeItem.id, activeEpisode?.episodeNumber);
        } else {
          saveProgress({
            mediaId: activeItem.id,
            mediaType: activeItem.mediaType,
            title: activeItem.title,
            posterPath: activeItem.posterPath,
            backdropPath: activeItem.backdropPath,
            currentTime,
            duration,
            episode: activeEpisode?.episodeNumber,
            updatedAt: Date.now(),
          });
        }
      }
    }, 4000);

    return () => window.clearInterval(interval);
  }, [activeItem, activeEpisode, isPlayerOpen, duration, currentTime, playerStartTime]);

  if (!isPlayerOpen || !activeItem) return null;

  const toggleMute = () => {
    const nextMuted = !isMuted;
    const video = videoRef.current;
    if (video) {
      video.muted = nextMuted;
    }
    if (isEmbedMode && iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage({ context: 'vidlink', action: nextMuted ? 'mute' : 'unmute' }, '*');
      iframeRef.current.contentWindow.postMessage({ event: 'command', func: nextMuted ? 'mute' : 'unMute' }, '*');
    }
    setIsMuted(nextMuted);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
    }
    if (isEmbedMode && iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage({ context: 'vidlink', action: 'volume', volume: val }, '*');
      iframeRef.current.contentWindow.postMessage({ event: 'command', func: 'setVolume', args: [val * 100] }, '*');
    }
    setIsMuted(val === 0);
  };

  const toggleFullscreen = () => {
    if (window.electronAPI?.toggleFullscreen) {
      window.electronAPI.toggleFullscreen();
      setIsFullscreen(!isFullscreen);
      return;
    }
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return '00:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) {
      return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    }
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const skipIntro = () => {
    seekTo(currentTime + 85);
    triggerSeekFeedback('forward');
  };

  const handleSelectEpisode = (ep: Episode) => {
    const updatedStreams = EMBED_SERVERS.map((server) => ({
      id: `${server.id}-${activeItem.id}-${selectedSeason}-${ep.episodeNumber}`,
      name: `${server.name}`,
      quality: '4K',
      url: server.buildTvUrl(activeItem.id, selectedSeason, ep.episodeNumber),
      provider: server.provider,
      size: server.badge,
      seeds: 9999,
      isCached: true,
      isEmbed: true,
    }));

    const matchedStream =
      updatedStreams.find((s) => s.provider === currentStream?.provider) || updatedStreams[0];
    openPlayer(activeItem, ep, matchedStream, null);
    setShowEpisodeDrawer(false);
  };

  const handlePlayNextEpisode = () => {
    if (!activeEpisode || seasonEpisodes.length === 0) return;
    const currentIndex = seasonEpisodes.findIndex((e) => e.episodeNumber === activeEpisode.episodeNumber);
    if (currentIndex >= 0 && currentIndex < seasonEpisodes.length - 1) {
      handleSelectEpisode(seasonEpisodes[currentIndex + 1]);
    }
  };

  const isNearEnd = duration > 30 && duration - currentTime <= 20;
  const isIntroRange = currentTime >= 10 && currentTime <= 95;
  const seasonsCount = activeItem.numberOfSeasons || 1;

  return createPortal(
    <div
      ref={containerRef}
      tabIndex={0}
      onMouseMove={resetControlsTimeout}
      onMouseDown={resetControlsTimeout}
      onTouchStart={resetControlsTimeout}
      onWheel={resetControlsTimeout}
      className={`fixed inset-0 w-screen h-screen max-w-full max-h-full z-[9999] bg-black flex items-center justify-center select-none overflow-hidden outline-none ${
        !showControls ? 'cursor-none' : 'cursor-default'
      }`}
      style={{
        width: '100vw',
        height: '100vh',
        maxWidth: '100vw',
        maxHeight: '100vh',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
      }}
    >
      {/* 1. ACTUAL STREAM PLAYBACK ENGINE */}
      {isEmbedMode ? (
        <div className="relative w-full h-full max-w-full max-h-full flex items-center justify-center bg-black overflow-hidden">
          {/* Multi-Server Embedded Stream Player (VidLink, VidSrc, EmbedSu, AutoEmbed, 2Embed) */}
          <iframe
            ref={iframeRef}
            key={`${currentStreamUrl}-${activeEpisode?.episodeNumber || 1}-${embedTimeOffset || 0}`}
            src={currentStreamUrl}
            title={activeItem.title}
            allow="autoplay *; fullscreen *; encrypted-media *; picture-in-picture *"
            allowFullScreen
            referrerPolicy="origin"
            className="w-full h-full max-w-full max-h-full border-0 bg-black pointer-events-auto object-contain"
          />
        </div>
      ) : (
        /* Native HTML5 Video Player (Unmuted by default, supports resume) */
        <video
          ref={videoRef}
          src={currentStreamUrl}
          autoPlay
          playsInline
          muted={false}
          onTimeUpdate={() => videoRef.current && setCurrentTime(videoRef.current.currentTime)}
          onLoadedMetadata={() => {
            if (videoRef.current) {
              setDuration(videoRef.current.duration);
              videoRef.current.volume = volume;
              videoRef.current.muted = false;
              if (playerStartTime && playerStartTime > 10) {
                videoRef.current.currentTime = playerStartTime;
              }
              videoRef.current.play().catch(() => setIsPlaying(false));
            }
          }}
          onEnded={() => {
            removeProgress(activeItem.id, activeEpisode?.episodeNumber);
            handlePlayNextEpisode();
          }}
          onClick={togglePlay}
          onDoubleClick={toggleFullscreen}
          className="w-full h-full max-w-full max-h-full object-contain cursor-pointer"
        />
      )}

      {/* On-screen Quick +10s / -10s UI Feedback */}
      {seekFeedback && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-40 animate-fade-in">
          <div className="flex items-center gap-3 px-6 py-4 rounded-3xl bg-black/90 border border-white/20 text-white backdrop-blur-2xl shadow-[0_0_50px_rgba(229,9,20,0.6)] transform scale-110 transition-all duration-300">
            {seekFeedback === 'forward' ? (
              <>
                <RotateCw className="w-7 h-7 text-red-500 animate-spin-fast" />
                <span className="text-xl font-black font-mono tracking-wider text-white">
                  +10s
                </span>
              </>
            ) : (
              <>
                <RotateCcw className="w-7 h-7 text-red-500 animate-spin-fast" />
                <span className="text-xl font-black font-mono tracking-wider text-white">
                  -10s
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {/* On-screen Play / Pause Pulse Ripple (Native Player only) */}
      {!isEmbedMode && playPauseFeedback && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
          <div className="p-6 rounded-full bg-black/85 border border-white/20 text-white backdrop-blur-xl flex items-center justify-center shadow-[0_0_50px_rgba(0,0,0,0.9)] animate-fade-in">
            {playPauseFeedback === 'play' ? (
              <Play className="w-10 h-10 fill-current text-red-500 ml-1" />
            ) : (
              <Pause className="w-10 h-10 fill-current text-white" />
            )}
          </div>
        </div>
      )}

      {/* Netflix Skip Intro Button (Native Player only) */}
      {!isEmbedMode && isIntroRange && (
        <button
          onClick={skipIntro}
          className="absolute bottom-28 right-8 z-40 px-4 py-2 rounded-lg bg-black/80 hover:bg-white hover:text-black text-white text-xs font-bold border border-white/30 backdrop-blur-md shadow-2xl transition transform hover:scale-105 flex items-center gap-2 cursor-pointer animate-fade-in"
        >
          <FastForward className="w-3.5 h-3.5 fill-current" />
          Skip Intro
        </button>
      )}

      {/* Next Episode Prompt when < 20s left (Native Player only) */}
      {!isEmbedMode && isNearEnd && activeItem.mediaType !== 'movie' && (
        <button
          onClick={handlePlayNextEpisode}
          className="absolute bottom-28 right-8 z-40 px-5 py-2.5 rounded-xl btn-cinema-red text-white text-xs font-bold shadow-2xl transition transform hover:scale-105 flex items-center gap-2 cursor-pointer animate-bounce"
        >
          <SkipForward className="w-3.5 h-3.5 fill-current" />
          Next Episode in {Math.max(1, Math.round(duration - currentTime))}s
        </button>
      )}

      {/* Sliding Episode Drawer from the RIGHT (Netflix Style) */}
      {/* Backdrop: Clicking outside closes drawer */}
      {showEpisodeDrawer && (
        <div
          onClick={() => setShowEpisodeDrawer(false)}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-40 transition-opacity animate-fade-in"
        />
      )}

      {/* Drawer Container (Smooth Slide-In From RIGHT) */}
      <div
        className={`fixed inset-y-0 right-0 w-80 sm:w-96 bg-[#0a0a0f]/98 backdrop-blur-2xl border-l border-red-600/30 shadow-[-15px_0_60px_rgba(0,0,0,0.95)] z-50 flex flex-col transform transition-transform duration-300 ease-out ${
          showEpisodeDrawer ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
      >
        {/* Drawer Header */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/60">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-red-500" />
            <h3 className="font-bold text-sm text-white font-sans">Episodes</h3>
          </div>

          <div className="flex items-center gap-2">
            {seasonsCount > 1 && (
              <SeasonDropdown
                seasonsCount={seasonsCount}
                selectedSeason={selectedSeason}
                onSelectSeason={setSelectedSeason}
                compact
                align="right"
              />
            )}
            <button
              onClick={() => setShowEpisodeDrawer(false)}
              className="p-1.5 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
              title="Close Drawer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Drawer Body - Scrollable */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar">
          {seasonEpisodes.map((ep) => {
            const isCurrent = (activeEpisode?.episodeNumber || 1) === ep.episodeNumber;
            const epProgress = getProgress(activeItem.id, undefined, ep.episodeNumber);
            const epProgressPct =
              epProgress && epProgress.duration > 0
                ? Math.min(100, Math.round((epProgress.currentTime / epProgress.duration) * 100))
                : 0;

            return (
              <button
                key={ep.episodeNumber}
                type="button"
                onClick={() => handleSelectEpisode(ep)}
                className={`w-full text-left p-2.5 rounded-xl transition cursor-pointer flex items-center gap-3 border ${
                  isCurrent
                    ? 'bg-red-600/20 border-red-500/80 text-white shadow-lg shadow-red-950/30'
                    : 'bg-zinc-900/60 hover:bg-zinc-900 text-zinc-300 hover:text-white border-white/5 hover:border-red-600/30'
                }`}
              >
                {/* Thumbnail */}
                <div className="relative w-20 h-12 rounded-lg overflow-hidden bg-zinc-800 flex-shrink-0">
                  <img
                    src={ep.stillPath || activeItem.backdropPath || activeItem.posterPath}
                    alt={ep.name}
                    className="w-full h-full object-cover"
                  />
                  {isCurrent && (
                    <div className="absolute inset-0 bg-red-600/60 flex items-center justify-center">
                      <Play className="w-4 h-4 fill-current text-white" />
                    </div>
                  )}
                  {epProgressPct > 0 && (
                    <div className="absolute bottom-0 inset-x-0 h-1 bg-black/60">
                      <div className="h-full bg-red-600" style={{ width: `${epProgressPct}%` }} />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="overflow-hidden flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold truncate">
                      EP {ep.episodeNumber}: {ep.name}
                    </span>
                    {ep.runtime && (
                      <span className="text-[10px] text-zinc-400 font-mono ml-2 flex-shrink-0">
                        {ep.runtime}m
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-zinc-400 line-clamp-1 mt-0.5">
                    {ep.overview || 'Stream this episode in 4K HDR.'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Overlay HUD Controls (Appears on Hover, Mousemove, Click, Scroll; Smoothly Fades Out) */}
      <div
        className={`fixed inset-0 w-full h-full max-w-full max-h-full flex flex-col justify-between pointer-events-none transition-opacity duration-300 z-30 ${
          showControls || showSourceMenu || showEpisodeDrawer || showSettingsMenu
            ? 'opacity-100'
            : 'opacity-0'
        } ${
          !isEmbedMode
            ? 'bg-gradient-to-b from-black/90 via-transparent to-black/90'
            : 'bg-gradient-to-b from-black/90 via-transparent to-transparent'
        }`}
      >
        {/* Top Compact Header Bar */}
        <div
          className={`p-4 sm:p-5 ${
            !isEffectivelyMaximized ? 'pr-36' : ''
          } flex items-center justify-between pointer-events-auto z-30 flex-shrink-0`}
        >
          {/* Left: Close Button + Server Pill (Next to Movie Name) + Movie Title */}
          <div className="flex items-center gap-3">
            <button
              onClick={closePlayer}
              className="p-2 rounded-full bg-zinc-900/90 hover:bg-red-600 text-white transition transform hover:scale-105 border border-white/10 shadow-lg cursor-pointer"
              title="Close Player (Esc)"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Server Pill Dropdown (Next to the movie name on the left!) */}
            <div ref={sourceMenuRef} className="relative inline-block">
              <button
                type="button"
                onClick={() => setShowSourceMenu(!showSourceMenu)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all duration-200 cursor-pointer select-none border shadow-md ${
                  showSourceMenu
                    ? 'btn-cinema-red text-white border-red-500 shadow-red-950/40'
                    : 'bg-[#121218]/95 hover:bg-[#1a1a24] text-zinc-200 hover:text-white border-white/10 hover:border-red-500/50'
                }`}
              >
                <Server className="w-3.5 h-3.5 text-red-500" />
                <span className="font-sans">{currentStream?.provider || 'Server 1'}</span>
                <ChevronDown
                  className={`w-3 h-3 text-zinc-400 transition-transform duration-200 ${
                    showSourceMenu ? 'rotate-180 text-red-500' : ''
                  }`}
                />
              </button>

              {/* Server Downward Dropdown Menu - Closes on click outside */}
              {showSourceMenu && (
                <div className="absolute top-full left-0 mt-2 w-64 bg-[#0a0a0f]/98 backdrop-blur-2xl rounded-2xl p-2 shadow-[0_16px_40px_rgba(0,0,0,0.95),0_0_20px_rgba(229,9,20,0.2)] border border-red-600/30 space-y-1 animate-fade-in origin-top z-50">
                  <div className="px-2.5 py-1.5 flex items-center justify-between border-b border-white/10 pb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 font-mono">
                      Streaming Servers
                    </span>
                    <span className="text-[9px] text-emerald-400 font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      Direct Stream
                    </span>
                  </div>

                  <div className="max-h-56 overflow-y-auto space-y-1 custom-scrollbar pt-1">
                    {availableStreams.map((source: StreamSource) => {
                      const isSelected = (activeStream?.id || availableStreams[0]?.id) === source.id;
                      return (
                        <button
                          key={source.id}
                          type="button"
                          onClick={() => {
                            setActiveStream(source);
                            setShowSourceMenu(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs flex flex-col gap-0.5 transition cursor-pointer ${
                            isSelected
                              ? 'btn-cinema-red text-white font-bold shadow-md shadow-red-950/40'
                              : 'hover:bg-zinc-800/80 text-zinc-300 hover:text-white border border-transparent'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs">{source.provider}</span>
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-black/50 font-mono text-zinc-300">
                              {source.quality}
                            </span>
                          </div>
                          <span className="text-[10px] opacity-75 truncate">{source.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Movie / Episode Title */}
            <h2 className="text-white text-sm sm:text-base font-bold tracking-tight font-sans truncate max-w-sm sm:max-w-md">
              {activeItem.title}
              {activeEpisode ? ` — S${selectedSeason}:E${activeEpisode.episodeNumber} ${activeEpisode.name}` : ''}
            </h2>
          </div>

          {/* Right: Episode Pill + Fullscreen */}
          <div className="flex items-center gap-2.5">

            {activeItem.mediaType !== 'movie' && (
              <button
                type="button"
                onClick={() => setShowEpisodeDrawer(true)}
                className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 border transition-all duration-200 cursor-pointer shadow-lg select-none ${
                  showEpisodeDrawer
                    ? 'btn-cinema-red text-white border-red-500 shadow-red-950/40'
                    : 'bg-[#121218]/95 hover:bg-[#1a1a24] text-white border-white/15 hover:border-red-600/60'
                }`}
              >
                <Film className="w-3.5 h-3.5 text-red-500" />
                <span>Episodes</span>
              </button>
            )}

            {/* When in embed mode, provide a clean Fullscreen button in the top bar */}
            {isEmbedMode && (
              <button
                onClick={toggleFullscreen}
                className="p-2 rounded-full bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-white transition border border-white/10 shadow-lg cursor-pointer"
                title="Fullscreen (F)"
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>

        {/* Bottom Playback Control Bar (Only for Direct Native Video Streams, Embeds have their own player) */}
        {!isEmbedMode && (
          <div className="p-4 sm:p-5 space-y-2 pointer-events-auto z-30 flex-shrink-0">
          {/* Progress Timeline Scrubber - Directly Controls & Synchronizes with Stream */}
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono text-zinc-300 font-bold w-12 text-right">
              {formatTime(currentTime)}
            </span>

            <div className="relative flex-1 group py-2">
              <input
                type="range"
                min={0}
                max={duration || 7200}
                value={currentTime}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setCurrentTime(val);
                }}
                onMouseUp={(e) => {
                  const val = parseFloat((e.target as HTMLInputElement).value);
                  seekTo(val);
                }}
                onTouchEnd={(e) => {
                  const val = parseFloat((e.target as HTMLInputElement).value);
                  seekTo(val);
                }}
                onKeyUp={() => seekTo(currentTime)}
                className="w-full h-1.5 group-hover:h-2.5 bg-zinc-700/80 rounded-lg appearance-none cursor-pointer accent-red-600 transition-all"
              />

              {/* Progress Line */}
              <div
                className="absolute left-0 top-1/2 -translate-y-1/2 h-1.5 group-hover:h-2.5 bg-gradient-to-r from-red-600 to-red-500 rounded-lg pointer-events-none transition-all"
                style={{
                  width: `${Math.min(100, Math.max(0, (currentTime / (duration || 7200)) * 100))}%`,
                }}
              />
            </div>

            <span className="text-[11px] font-mono text-zinc-400 font-medium w-12">
              {formatTime(duration || 7200)}
            </span>
          </div>

          <div className="flex items-center justify-between pt-0.5">
            {/* Left Controls: Play/Pause, Rewind 10s, Forward 10s, Volume */}
            <div className="flex items-center gap-3">
              <button
                onClick={togglePlay}
                className="p-2.5 rounded-full bg-white text-zinc-900 hover:scale-105 transition shadow-lg cursor-pointer"
                title="Play/Pause (Space)"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>

              <button
                onClick={() => {
                  seekTo(currentTime - 10);
                  triggerSeekFeedback('rewind');
                }}
                className="text-zinc-400 hover:text-white transition cursor-pointer p-1.5 rounded-full hover:bg-zinc-800/80"
                title="Rewind 10s (Left Arrow)"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  seekTo(currentTime + 10);
                  triggerSeekFeedback('forward');
                }}
                className="text-zinc-400 hover:text-white transition cursor-pointer p-1.5 rounded-full hover:bg-zinc-800/80"
                title="Forward 10s (Right Arrow)"
              >
                <RotateCw className="w-4 h-4" />
              </button>

              {/* Volume Slider */}
              <div className="flex items-center gap-2 group">
                <button
                  onClick={toggleMute}
                  className="text-zinc-400 hover:text-white transition cursor-pointer"
                  title="Mute / Unmute (M)"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4 text-red-500" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-16 h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-red-600"
                />
              </div>
            </div>

            {/* Right Controls: Speed/Settings, Fullscreen */}
            <div className="flex items-center gap-3">
              {/* Settings / Speed Dropdown Card */}
              <div ref={settingsMenuRef} className="relative">
                <button
                  onClick={() => setShowSettingsMenu(!showSettingsMenu)}
                  className="p-2 rounded-full bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300 hover:text-white transition border border-white/10 cursor-pointer"
                  title="Settings & Speed"
                >
                  <Settings className="w-4 h-4" />
                </button>

                {showSettingsMenu && (
                  <div className="absolute right-0 bottom-12 w-56 bg-[#0a0a0f]/98 backdrop-blur-2xl rounded-2xl p-2.5 shadow-[0_16px_40px_rgba(0,0,0,0.95),0_0_20px_rgba(229,9,20,0.2)] border border-red-600/30 space-y-2 animate-fade-in origin-bottom-right z-50">
                    {/* Header Tabs: Speed vs Quality */}
                    <div className="flex items-center gap-1 p-0.5 bg-zinc-900/80 rounded-xl border border-white/5">
                      <button
                        type="button"
                        onClick={() => setSettingsTab('speed')}
                        className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                          settingsTab === 'speed'
                            ? 'btn-cinema-red text-white shadow-md'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        Speed
                      </button>
                      <button
                        type="button"
                        onClick={() => setSettingsTab('quality')}
                        className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                          settingsTab === 'quality'
                            ? 'btn-cinema-red text-white shadow-md'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        Quality
                      </button>
                    </div>

                    {settingsTab === 'speed' ? (
                      <div className="space-y-1">
                        {[0.5, 0.75, 1, 1.25, 1.5, 2].map((speed) => (
                          <button
                            key={speed}
                            onClick={() => {
                              setPlaybackSpeed(speed);
                              if (videoRef.current) videoRef.current.playbackRate = speed;
                              if (isEmbedMode && iframeRef.current?.contentWindow) {
                                iframeRef.current.contentWindow.postMessage({ context: 'vidlink', action: 'setPlaybackRate', rate: speed }, '*');
                                iframeRef.current.contentWindow.postMessage({ event: 'command', func: 'setPlaybackRate', args: [speed] }, '*');
                              }
                              setShowSettingsMenu(false);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition flex items-center justify-between cursor-pointer ${
                              playbackSpeed === speed
                                ? 'btn-cinema-red text-white font-bold'
                                : 'hover:bg-zinc-800 text-zinc-300'
                            }`}
                          >
                            <span>{speed}x {speed === 1 ? '(Normal)' : ''}</span>
                            {playbackSpeed === speed && <Check className="w-3 h-3 text-white" />}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-1 max-h-48 overflow-y-auto custom-scrollbar">
                        {/* Auto (Adaptive) Option */}
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentQualityIndex(-1);
                            if (hlsRef.current) hlsRef.current.currentLevel = -1;
                            setShowSettingsMenu(false);
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition flex items-center justify-between cursor-pointer ${
                            currentQualityIndex === -1
                              ? 'btn-cinema-red text-white font-bold'
                              : 'hover:bg-zinc-800 text-zinc-300'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold">Auto</span>
                            <span className="text-[9px] text-zinc-400 font-mono">(Adaptive)</span>
                          </div>
                          {currentQualityIndex === -1 && <Check className="w-3 h-3 text-white" />}
                        </button>

                        {/* List HLS levels if available, or default streaming tiers */}
                        {qualityLevels.length > 0 ? (
                          qualityLevels.map((lvl) => (
                            <button
                              key={lvl.id}
                              type="button"
                              onClick={() => {
                                setCurrentQualityIndex(lvl.id);
                                if (hlsRef.current) hlsRef.current.currentLevel = lvl.id;
                                setShowSettingsMenu(false);
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition flex items-center justify-between cursor-pointer ${
                                currentQualityIndex === lvl.id
                                  ? 'btn-cinema-red text-white font-bold'
                                  : 'hover:bg-zinc-800 text-zinc-300'
                              }`}
                            >
                              <span>{lvl.height}p {lvl.height >= 1080 ? 'HD' : ''}</span>
                              {currentQualityIndex === lvl.id && <Check className="w-3 h-3 text-white" />}
                            </button>
                          ))
                        ) : (
                          ['4K Ultra HD', '1080p Full HD', '720p HD'].map((res, i) => (
                            <button
                              key={res}
                              type="button"
                              onClick={() => setShowSettingsMenu(false)}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition flex items-center justify-between cursor-pointer ${
                                i === 0 ? 'bg-red-600/20 text-red-400 font-semibold' : 'hover:bg-zinc-800 text-zinc-300'
                              }`}
                            >
                              <span>{res}</span>
                              {i === 0 && <span className="text-[9px] px-1.5 py-0.2 rounded bg-black/40 font-mono">Stream Auto</span>}
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Bottom Fullscreen Toggle */}
              <button
                onClick={toggleFullscreen}
                className="p-2 rounded-full bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300 hover:text-white transition border border-white/10 cursor-pointer"
                title="Fullscreen (F)"
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* Native Direct Stream Progress Bar Indicator when HUD controls are hidden */}
      {!isEmbedMode && !showControls && (
        <div className="absolute bottom-0 inset-x-0 h-1 bg-black/60 z-20 pointer-events-none">
          <div
            className="h-full bg-red-600 shadow-[0_0_8px_rgba(229,9,20,0.9)] transition-all duration-300"
            style={{
              width: `${Math.min(100, Math.max(0, (currentTime / (duration || 7200)) * 100))}%`,
            }}
          />
        </div>
      )}
    </div>,
    document.body
  );
};
