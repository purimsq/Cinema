import React, { useEffect, useState } from 'react';

interface LoginSuccessTransitionProps {
  title?: string;
  subtitle?: string;
  onComplete: () => void;
  durationMs?: number;
}

export const LoginSuccessTransition: React.FC<LoginSuccessTransitionProps> = ({
  title = 'Sign In Successful',
  subtitle = 'Loading homescreen...',
  onComplete,
  durationMs = 1500,
}) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setProgress(pct);

      if (elapsed >= durationMs) {
        clearInterval(interval);
        setTimeout(onComplete, 120);
      }
    }, 20);

    return () => clearInterval(interval);
  }, [durationMs, onComplete]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#000000] select-none animate-fade-in font-sans">
      {/* Background ambient crimson radial glow */}
      <div className="absolute w-[600px] h-[600px] rounded-full bg-red-600/10 blur-[120px] pointer-events-none" />

      {/* Main Container */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-md">
        {/* Animated SVG Circle with Dynamic Tick */}
        <div className="relative w-20 h-20 sm:w-24 sm:h-24 mb-6 flex items-center justify-center">
          {/* Ambient pulse ring */}
          <div className="absolute inset-0 rounded-full bg-emerald-500/15 blur-xl animate-pulse" />

          <svg
            className="w-full h-full drop-shadow-[0_0_25px_rgba(16,185,129,0.7)]"
            viewBox="0 0 80 80"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Background Circle Track */}
            <circle
              cx="40"
              cy="40"
              r="34"
              stroke="rgba(255, 255, 255, 0.1)"
              strokeWidth="4"
            />
            {/* Animated Emerald Circumference Ring */}
            <circle
              cx="40"
              cy="40"
              r="34"
              stroke="#10b981"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="214"
              strokeDashoffset="214"
              className="animate-draw-circle"
            />
            {/* Animated Dynamic SVG Checkmark / Tick */}
            <path
              d="M24 41.5L34.5 52L56 30"
              stroke="#10b981"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="50"
              strokeDashoffset="50"
              className="animate-draw-check"
            />
          </svg>
        </div>

        {/* Title */}
        <h2 className="text-2xl sm:text-3xl font-black font-syne text-white tracking-tight leading-tight">
          {title}
        </h2>

        {/* Subtitle / Loading homescreen */}
        <p className="text-xs sm:text-sm text-zinc-400 font-medium mt-2 flex items-center justify-center gap-1.5">
          <span>{subtitle}</span>
        </p>

        {/* Sleek Progress Bar */}
        <div className="w-56 sm:w-64 h-1 bg-zinc-800/80 rounded-full mt-6 overflow-hidden border border-white/5">
          <div
            className="h-full bg-gradient-to-r from-red-600 via-[#ff2a37] to-emerald-400 rounded-full transition-all duration-75 shadow-[0_0_12px_rgba(229,9,20,0.8)]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};

