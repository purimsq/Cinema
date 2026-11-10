export interface CinemaAvatar {
  id: string;
  name: string;
  url: string;
  category: string;
}

export const AVATAR_PRESETS: CinemaAvatar[] = [
  {
    id: 'cinema-dragon',
    name: 'Crimson Dragon',
    url: '/logo.png',
    category: 'Official',
  },
  {
    id: 'cyber-samurai',
    name: 'Cyber Samurai',
    url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=160&q=80',
    category: 'Cyber Warrior',
  },
  {
    id: 'crimson-oni',
    name: 'Crimson Oni',
    url: '/avatars/crimson-oni.png',
    category: 'Neon Demon',
  },
  {
    id: 'neon-ronin',
    name: 'Neon Ronin',
    url: '/avatars/neon-ronin.png',
    category: 'Stealth Shinobi',
  },
  {
    id: 'valkyrie-prime',
    name: 'Valkyrie Prime',
    url: '/avatars/valkyrie-prime.png',
    category: 'Cybernetic',
  },
  {
    id: 'ghost-phantom',
    name: 'Ghost Phantom',
    url: '/avatars/ghost-phantom.png',
    category: 'Shadow Specter',
  },
  {
    id: 'mecha-commander',
    name: 'Mecha Commander',
    url: '/avatars/mecha-commander.png',
    category: 'Dark Armor',
  },
  {
    id: 'shadow-blade',
    name: 'Shadow Blade',
    url: 'https://images.unsplash.com/photo-1614064641938-3bbee52942c7?auto=format&fit=crop&w=160&q=80',
    category: 'Tactical Operative',
  },
];

export const DEFAULT_AVATAR_URL = '/logo.png';

/**
 * Allocates a random cinematic avatar preset upon signup
 */
export function getRandomAvatar(): CinemaAvatar {
  const randomIndex = Math.floor(Math.random() * AVATAR_PRESETS.length);
  return AVATAR_PRESETS[randomIndex];
}
