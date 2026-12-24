import logoAvatar from '../assets/logo.png';
import crimsonOni from '../assets/avatars/crimson-oni.png';
import neonRonin from '../assets/avatars/neon-ronin.png';
import valkyriePrime from '../assets/avatars/valkyrie-prime.png';
import ghostPhantom from '../assets/avatars/ghost-phantom.png';
import mechaCommander from '../assets/avatars/mecha-commander.png';
import auroraMystic from '../assets/avatars/aurora-mystic.png';
import lunaNova from '../assets/avatars/luna-nova.png';
import scarletNeko from '../assets/avatars/scarlet-neko.png';
import kawaiiKitty from '../assets/avatars/kawaii-kitty.png';
import kawaiiBunny from '../assets/avatars/kawaii-bunny.png';
import chibiSakura from '../assets/avatars/chibi-sakura.png';

export type AvatarGroup = 'girls' | 'heroes';

export interface CinemaAvatar {
  id: string;
  name: string;
  url: string;
  category: string;
  group: AvatarGroup;
}

export const AVATAR_PRESETS: CinemaAvatar[] = [
  {
    id: 'kawaii-kitty',
    name: 'Kitty Ribbon',
    url: kawaiiKitty,
    category: 'Kawaii Plush',
    group: 'girls',
  },
  {
    id: 'kawaii-bunny',
    name: 'Mochi Bunny',
    url: kawaiiBunny,
    category: 'Kawaii Pastel',
    group: 'girls',
  },
  {
    id: 'chibi-sakura',
    name: 'Sakura Chibi',
    url: chibiSakura,
    category: 'Cute Cartoon',
    group: 'girls',
  },
  {
    id: 'aurora-mystic',
    name: 'Aurora Mystic',
    url: auroraMystic,
    category: 'Anime Fantasy',
    group: 'girls',
  },
  {
    id: 'luna-nova',
    name: 'Luna Nova',
    url: lunaNova,
    category: 'Anime Girl',
    group: 'girls',
  },
  {
    id: 'scarlet-neko',
    name: 'Scarlet Neko',
    url: scarletNeko,
    category: 'Anime Crimson',
    group: 'girls',
  },
  {
    id: 'valkyrie-prime',
    name: 'Valkyrie',
    url: valkyriePrime,
    category: 'Cyber Heroine',
    group: 'heroes',
  },
  {
    id: 'cinema-dragon',
    name: 'Cinema Dragon',
    url: logoAvatar,
    category: 'Official',
    group: 'heroes',
  },
  {
    id: 'crimson-oni',
    name: 'Crimson Oni',
    url: crimsonOni,
    category: 'Neon Demon',
    group: 'heroes',
  },
  {
    id: 'neon-ronin',
    name: 'Neon Ronin',
    url: neonRonin,
    category: 'Stealth Shinobi',
    group: 'heroes',
  },
  {
    id: 'ghost-phantom',
    name: 'Ghost Phantom',
    url: ghostPhantom,
    category: 'Shadow Specter',
    group: 'heroes',
  },
  {
    id: 'mecha-commander',
    name: 'Mecha Knight',
    url: mechaCommander,
    category: 'Dark Armor',
    group: 'heroes',
  },
];

export const DEFAULT_AVATAR_URL = logoAvatar;

const PRESET_FILESTEMS: Array<{ id: string; stem: string }> = [
  ...AVATAR_PRESETS.filter((p) => p.id !== 'cinema-dragon').map((p) => ({
    id: p.id,
    stem: p.id,
  })),
  { id: 'cinema-dragon', stem: 'logo' },
];

export function matchAvatarPreset(rawUrl?: string | null): CinemaAvatar | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('preset:')) {
    const id = trimmed.slice('preset:'.length);
    return AVATAR_PRESETS.find((p) => p.id === id) || null;
  }

  const exact = AVATAR_PRESETS.find((p) => p.url === trimmed);
  if (exact) return exact;

  // Match dev, web (/assets/...), or Electron (file:///.../assets/...) bundled filenames
  const filePart = trimmed.split('?')[0].split('#')[0].split('/').pop() || '';
  const match = PRESET_FILESTEMS.find(
    ({ stem }) => filePart === `${stem}.png` || filePart.startsWith(`${stem}-`)
  );
  if (match) {
    return AVATAR_PRESETS.find((p) => p.id === match.id) || null;
  }

  return null;
}

/**
 * Converts local Vite preset avatar URLs into portable `preset:<id>` tokens
 * so desktop Electron and web users always see the same shared preset avatars.
 */
export function toPortableAvatarUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const preset = matchAvatarPreset(trimmed);
  if (preset) return `preset:${preset.id}`;
  return trimmed.length <= 2000 ? trimmed : null;
}

/**
 * Resolves stored or portable `preset:<id>` avatar URLs back to a usable image URL.
 */
export function resolveAvatarUrl(rawUrl?: string | null): string {
  if (!rawUrl || typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return DEFAULT_AVATAR_URL;
  }
  const preset = matchAvatarPreset(rawUrl);
  if (preset) return preset.url;
  return rawUrl;
}

/**
 * Allocates a random cinematic avatar preset upon signup
 */
export function getRandomAvatar(): CinemaAvatar {
  const randomIndex = Math.floor(Math.random() * AVATAR_PRESETS.length);
  return AVATAR_PRESETS[randomIndex];
}
