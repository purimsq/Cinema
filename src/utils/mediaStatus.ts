const UNRELEASED_STATUSES = new Set([
  'rumored',
  'planned',
  'in production',
  'post production',
  'upcoming',
]);

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTomorrowIsoDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Returns the number of calendar days elapsed since dateStr (negative if in the future).
 */
export function daysSinceDate(dateStr?: string | null): number | null {
  if (!dateStr || dateStr === 'N/A') return null;
  const trimmed = dateStr.trim();
  if (!/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return null;

  const [y, m, d] = trimmed.slice(0, 10).split('-').map(Number);
  const target = new Date(y, m - 1, d).setHours(0, 0, 0, 0);
  const now = new Date().setHours(0, 0, 0, 0);
  return Math.floor((now - target) / (1000 * 60 * 60 * 24));
}

/**
 * Returns true if a release/air date string is strictly in the future relative to today.
 */
export function isUnreleasedDate(dateStr?: string | null): boolean {
  if (!dateStr || dateStr === 'N/A') return false;
  const trimmed = dateStr.trim();

  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10) > getTodayIsoDate();
  }

  if (/^\d{4}$/.test(trimmed)) {
    return Number(trimmed) > new Date().getFullYear();
  }

  return false;
}

export interface ComingSoonCheckInput {
  mediaType?: 'movie' | 'tv' | 'anime';
  releaseDate?: string;
  status?: string;
  hasDigitalRelease?: boolean;
  digitalReleaseDate?: string | null;
}

/**
 * Determines whether a movie, TV series, or anime is NOT yet streamable:
 * - Unreleased TMDB status (Rumored, Planned, In Production, Post Production)
 * - Future release/air date (> today)
 * - Recent movie still in theatrical window without Digital/Physical release yet
 */
export function isComingSoon(item?: ComingSoonCheckInput | null): boolean {
  if (!item) return false;
  if (item.status && UNRELEASED_STATUSES.has(item.status.trim().toLowerCase())) {
    return true;
  }
  if (isUnreleasedDate(item.releaseDate)) {
    return true;
  }

  if (item.mediaType === 'movie') {
    if (item.hasDigitalRelease === true) {
      return isUnreleasedDate(item.digitalReleaseDate);
    }
    const elapsed = daysSinceDate(item.releaseDate);
    if (item.hasDigitalRelease === false) {
      // Recently in theaters with no Digital/Physical release on TMDB yet
      return elapsed === null || elapsed < 90;
    }
    // Unenriched movie list item released in the last 35 days (conservatively treat as theatrical until detail check)
    if (elapsed !== null && elapsed < 35) {
      return true;
    }
  }

  return false;
}

/**
 * Formats a release date for badges/buttons (e.g. "Dec 18, 2026").
 */
export function formatReleaseDateLabel(dateStr?: string | null): string {
  if (!dateStr || dateStr === 'N/A') return 'TBA';
  const trimmed = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    const [y, m, d] = trimmed.slice(0, 10).split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  return trimmed;
}

/**
 * Formats a compact release date for card pills (e.g. "May 2027" or "Dec 25").
 */
export function formatShortReleaseDate(dateStr?: string | null): string {
  if (!dateStr || dateStr === 'N/A') return 'Soon';
  const trimmed = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    const [y, m, d] = trimmed.slice(0, 10).split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const currentYear = new Date().getFullYear();
    if (y === currentYear) {
      return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
    return dt.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  }
  return trimmed;
}

/**
 * Descriptive label for Coming Soon / In Theaters detail button.
 */
export function getComingSoonLabel(item?: ComingSoonCheckInput | null): string {
  if (!item) return 'Coming Soon';
  if (isUnreleasedDate(item.releaseDate)) {
    return `Coming ${formatReleaseDateLabel(item.releaseDate)}`;
  }
  if (item.digitalReleaseDate && isUnreleasedDate(item.digitalReleaseDate)) {
    return `Streaming ${formatReleaseDateLabel(item.digitalReleaseDate)}`;
  }
  if (item.mediaType === 'movie') {
    return 'In Theaters • Streaming Soon';
  }
  return 'Coming Soon';
}

/**
 * Short card pill label.
 */
export function getComingSoonPillLabel(item?: ComingSoonCheckInput | null): string {
  if (!item) return 'Soon';
  if (isUnreleasedDate(item.releaseDate)) {
    return formatShortReleaseDate(item.releaseDate);
  }
  if (item.digitalReleaseDate && isUnreleasedDate(item.digitalReleaseDate)) {
    return formatShortReleaseDate(item.digitalReleaseDate);
  }
  if (item.mediaType === 'movie') {
    return 'In Theaters';
  }
  return 'Soon';
}
