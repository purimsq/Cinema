import logoAvatar from '../assets/logo.png';
import crimsonOni from '../assets/avatars/crimson-oni.png';
import neonRonin from '../assets/avatars/neon-ronin.png';
import valkyriePrime from '../assets/avatars/valkyrie-prime.png';
import ghostPhantom from '../assets/avatars/ghost-phantom.png';
import mechaCommander from '../assets/avatars/mecha-commander.png';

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
    url: logoAvatar,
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
    url: crimsonOni,
    category: 'Neon Demon',
  },
  {
    id: 'neon-ronin',
    name: 'Neon Ronin',
    url: neonRonin,
    category: 'Stealth Shinobi',
  },
  {
    id: 'valkyrie-prime',
    name: 'Valkyrie Prime',
    url: valkyriePrime,
    category: 'Cybernetic',
  },
  {
    id: 'ghost-phantom',
    name: 'Ghost Phantom',
    url: ghostPhantom,
    category: 'Shadow Specter',
  },
  {
    id: 'mecha-commander',
    name: 'Mecha Commander',
    url: mechaCommander,
    category: 'Dark Armor',
  },
  {
    id: 'shadow-blade',
    name: 'Shadow Blade',
    url: 'https://images.unsplash.com/photo-1614064641938-3bbee52942c7?auto=format&fit=crop&w=160&q=80',
    category: 'Tactical Operative',
  },
];

export const DEFAULT_AVATAR_URL = logoAvatar;


/**
 * Allocates a random cinematic avatar preset upon signup
 */
export function getRandomAvatar(): CinemaAvatar {
  const randomIndex = Math.floor(Math.random() * AVATAR_PRESETS.length);
  return AVATAR_PRESETS[randomIndex];
}
