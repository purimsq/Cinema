import React, { useEffect, useRef } from 'react';

interface InCardSuccessLoaderProps {
  title?: string;
  subtitle?: string;
  onComplete: () => void;
  durationMs?: number;
}

export const InCardSuccessLoader: React.FC<InCardSuccessLoaderProps> = ({
  title = 'Verified!',
  subtitle = 'Loading homescreen...',
  onComplete,
  durationMs = 3000,
}) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    // Guaranteed single 3-second timer that never resets on re-renders
    const timer = setTimeout(() => {
      onCompleteRef.current();
    }, durationMs);

    return () => clearTimeout(timer);
  }, [durationMs]);

  return (
    <div className="py-10 px-3 flex flex-col items-center justify-center text-center animate-fade-in select-none min-h-[340px]">
      {/* Animated SVG Circle with Dynamic Checkmark */}
      <div className="relative w-16 h-16 sm:w-20 sm:h-20 mb-4 flex items-center justify-center">
        {/* Emerald ambient core glow */}
        <div className="absolute inset-0 rounded-full bg-emerald-500/25 blur-xl animate-pulse" />

        <svg
          className="w-full h-full drop-shadow-[0_0_22px_rgba(16,185,129,0.8)]"
          viewBox="0 0 80 80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Subtle Outer Track */}
          <circle
            cx="40"
            cy="40"
            r="34"
            stroke="rgba(255, 255, 255, 0.12)"
            strokeWidth="4"
          />
          {/* Animated Circumference Ring */}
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
      <h3 className="text-xl sm:text-2xl font-black font-syne text-white tracking-tight">
        {title}
      </h3>

      {/* Subtitle */}
      <p className="text-xs text-zinc-400 font-medium mt-2 animate-pulse">
        {subtitle}
      </p>
    </div>
  );
};
