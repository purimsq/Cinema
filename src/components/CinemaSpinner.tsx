import React from 'react';
import logoImg from '../assets/logo.png';

interface CinemaSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showText?: boolean;
  text?: string;
}

export const CinemaSpinner: React.FC<CinemaSpinnerProps> = ({
  size = 'md',
  className = '',
  showText = false,
  text = 'Authenticating...',
}) => {
  const dimensions = {
    sm: { box: 'w-6 h-6', logo: 'w-3 h-3', text: 'text-xs' },
    md: { box: 'w-10 h-10', logo: 'w-5 h-5', text: 'text-xs' },
    lg: { box: 'w-16 h-16', logo: 'w-8 h-8', text: 'text-sm' },
    xl: { box: 'w-24 h-24', logo: 'w-12 h-12', text: 'text-base' },
  }[size];

  return (
    <div className={`inline-flex flex-col items-center justify-center gap-3 ${className}`}>
      <div className={`relative ${dimensions.box} flex items-center justify-center shrink-0`}>
        {/* Outer Rotating Glowing Crimson Arc with White Comet Head */}
        <svg
          className="absolute inset-0 w-full h-full animate-spin"
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ animationDuration: '0.7s' }}
        >
          <defs>
            <linearGradient id="cinemaSpinnerGradV2" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="20%" stopColor="#ff2a37" stopOpacity="1" />
              <stop offset="70%" stopColor="#e50914" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#e50914" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Subtle Track */}
          <circle
            cx="50"
            cy="50"
            r="42"
            stroke="rgba(255, 255, 255, 0.15)"
            strokeWidth="5"
          />
          {/* Spinning Comet Arc */}
          <circle
            cx="50"
            cy="50"
            r="42"
            stroke="url(#cinemaSpinnerGradV2)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="160 100"
            className="drop-shadow-[0_0_10px_rgba(255,42,55,1)]"
          />
        </svg>

        {/* Pulsing Ambient Core */}
        <div className="absolute inset-1 rounded-full bg-red-600/25 blur-[5px] animate-pulse" />

        {/* Center Dragon Logo Badge */}
        <div className="relative z-10 flex items-center justify-center pointer-events-none">
          <img
            src={logoImg}
            alt="Cinema"
            className={`${dimensions.logo} object-contain drop-shadow-[0_0_8px_rgba(229,9,20,0.9)]`}
          />
        </div>
      </div>

      {showText && (
        <span className={`font-semibold text-white tracking-wide animate-pulse ${dimensions.text}`}>
          {text}
        </span>
      )}
    </div>
  );
};
