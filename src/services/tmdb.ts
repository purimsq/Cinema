import { MediaItem, CastMember, Episode, DiscoverFilters, TrailerVideo, PersonDetails } from '../types/cinema';
import {
  isComingSoon,
  daysSinceDate,
  getTodayIsoDate,
  getTomorrowIsoDate,
} from '../utils/mediaStatus';
import { GENRE_MAP_BY_KEY, matchesFilters, sortMediaItems } from '../utils/genres';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

export const getImageUrl = (path: string | null | undefined, size: 'w500' | 'original' | 'w780' | 'w185' = 'w500'): string => {
  if (!path) {
    return 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80';
  }
  if (path.startsWith('http')) return path;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
};

// Curated Hero Slides
export const HERO_SLIDES: MediaItem[] = [
  {
    id: 9901,
    tmdbId: 9901,
    title: 'The Odyssey',
    overview: 'Odysseus, the legendary King of Ithaca, embarks on a long and perilous journey home following the Trojan War. Throughout his voyage, he is forced to confront mythical monsters, wrathful gods, and the test of his own endurance.',
    posterPath: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80',
    backdropPath: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=2400&q=85',
    mediaType: 'movie',
    releaseDate: '2026-03-15',
    voteAverage: 8.0,
    genres: ['Adventure', 'Action', 'Drama'],
    tagline: '#01 - TRENDING NOW',
  },
  {
    id: 693134,
    tmdbId: 693134,
    title: 'Dune: Part Two',
    overview: 'Follow the mythic journey of Paul Atreides as he unites with Chani and the Fremen while on a warpath of revenge against the conspirators who destroyed his family.',
    posterPath: '/czembW0Rk1Ke7lCJGahbOhdCuhV.jpg',
    backdropPath: '/xOMo8BRK7PfcJv9JCnx7s5200bm.jpg',
    mediaType: 'movie',
    releaseDate: '2024-02-27',
    voteAverage: 8.4,
    genres: ['Science Fiction', 'Adventure', 'Action'],
    tagline: '#02 - CRITICS CHOICE',
  },
  {
    id: 157336,
    tmdbId: 157336,
    title: 'Interstellar',
    overview: 'The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.',
    posterPath: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    backdropPath: '/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
    mediaType: 'movie',
    releaseDate: '2014-11-05',
    voteAverage: 8.6,
    genres: ['Adventure', 'Drama', 'Science Fiction'],
    tagline: '#03 - MASTERPIECE',
  },
  {
    id: 94605,
    tmdbId: 94605,
    title: 'Arcane',
    overview: 'Amid the stark discord of twin cities Piltover and Zaun, two sisters fight on rival sides of a war between magic technologies and incompatible convictions.',
    posterPath: '/fqldf2t8ztc9aiwn397rHumwfqv.jpg',
    backdropPath: '/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg',
    mediaType: 'anime',
    releaseDate: '2024-11-09',
    voteAverage: 8.9,
    genres: ['Animation', 'Action', 'Sci-Fi'],
    tagline: '#04 - POPULAR NOW',
  },
  {
    id: 414906,
    tmdbId: 414906,
    title: 'The Batman',
    overview: 'In his second year of fighting crime, Batman uncovers corruption in Gotham City that connects to his own family while facing a serial killer known as the Riddler.',
    posterPath: '/74xTEgt7R36Fpooo50r9T25onhq.jpg',
    backdropPath: '/5P8SmMzSNYikXpxil6BYz9G660E.jpg',
    mediaType: 'movie',
    releaseDate: '2022-03-01',
    voteAverage: 7.7,
    genres: ['Crime', 'Mystery', 'Action'],
    tagline: '#05 - DARK THRILLER',
  },
];

// Top 10 This Week - Blockbuster Hits with Real TMDB IDs
export const TOP_10_THIS_WEEK: MediaItem[] = [
  {
    id: 693134,
    rank: 1,
    title: 'Dune: Part Two',
    overview: 'Follow the mythic journey of Paul Atreides as he unites with Chani and the Fremen while on a warpath of revenge against the conspirators who destroyed his family.',
    posterPath: '/czembW0Rk1Ke7lCJGahbOhdCuhV.jpg',
    backdropPath: '/xOMo8BRK7PfcJv9JCnx7s5200bm.jpg',
    mediaType: 'movie',
    releaseDate: '2024-02-27',
    voteAverage: 8.4,
    genres: ['Sci-Fi', 'Adventure', 'Action'],
  },
  {
    id: 414906,
    rank: 2,
    title: 'The Batman',
    overview: 'In his second year of fighting crime, Batman uncovers corruption in Gotham City that connects to his own family while facing a serial killer known as the Riddler.',
    posterPath: '/74xTEgt7R36Fpooo50r9T25onhq.jpg',
    backdropPath: '/5P8SmMzSNYikXpxil6BYz9G660E.jpg',
    mediaType: 'movie',
    releaseDate: '2022-03-01',
    voteAverage: 7.7,
    genres: ['Crime', 'Mystery', 'Action'],
  },
  {
    id: 157336,
    rank: 3,
    title: 'Interstellar',
    overview: 'The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel.',
    posterPath: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    backdropPath: '/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
    mediaType: 'movie',
    releaseDate: '2014-11-05',
    voteAverage: 8.6,
    genres: ['Adventure', 'Drama', 'Sci-Fi'],
  },
  {
    id: 872585,
    rank: 4,
    title: 'Oppenheimer',
    overview: 'The story of J. Robert Oppenheimer’s role in the development of the atomic bomb during World War II.',
    posterPath: '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    backdropPath: '/nb3xI8XI3w4pMVZ38VijbsyBqP4.jpg',
    mediaType: 'movie',
    releaseDate: '2023-07-19',
    voteAverage: 8.1,
    genres: ['Drama', 'History'],
  },
  {
    id: 94605,
    rank: 5,
    title: 'Arcane',
    overview: 'Amid the stark discord of twin cities Piltover and Zaun, two sisters fight on rival sides of a war between magic technologies and incompatible convictions.',
    posterPath: '/fqldf2t8ztc9aiwn397rHumwfqv.jpg',
    backdropPath: '/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg',
    mediaType: 'anime',
    releaseDate: '2024-11-09',
    voteAverage: 8.9,
    genres: ['Animation', 'Action', 'Sci-Fi'],
  },
  {
    id: 93405,
    rank: 6,
    title: 'Squid Game',
    overview: 'Hundreds of cash-strapped players accept a strange invitation to compete in children’s games for a tempting prize with deadly stakes.',
    posterPath: '/dDlGnu17jH62117q4q8p6001221.jpg',
    backdropPath: '/oaGvjB0DvdurWhf967FAGbrr5i4.jpg',
    mediaType: 'tv',
    releaseDate: '2021-09-17',
    voteAverage: 7.8,
    genres: ['Action', 'Mystery', 'Drama'],
  },
  {
    id: 66732,
    rank: 7,
    title: 'Stranger Things',
    overview: 'When a young boy vanishes, a small town uncovers a mystery involving secret experiments, terrifying supernatural forces and one strange little girl.',
    posterPath: '/49WJfeN0moxb9IPfGn8AIqMGskD.jpg',
    backdropPath: '/56v2KjBlU4XaOv9rVYEQypROD7P.jpg',
    mediaType: 'tv',
    releaseDate: '2016-07-15',
    voteAverage: 8.6,
    genres: ['Sci-Fi', 'Drama', 'Mystery'],
  },
  {
    id: 100088,
    rank: 8,
    title: 'The Last of Us',
    overview: 'Twenty years after modern civilization has been destroyed, Joel is hired to smuggle Ellie out of an oppressive quarantine zone.',
    posterPath: '/uKvVjHNqB5VmOrdxqAt2V7JMrRI.jpg',
    backdropPath: '/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg',
    mediaType: 'tv',
    releaseDate: '2023-01-15',
    voteAverage: 8.6,
    genres: ['Drama', 'Sci-Fi', 'Action'],
  },
  {
    id: 1396,
    rank: 9,
    title: 'Breaking Bad',
    overview: 'A chemistry teacher diagnosed with inoperable lung cancer turns to manufacturing and selling methamphetamine with a former student.',
    posterPath: '/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg',
    backdropPath: '/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg',
    mediaType: 'tv',
    releaseDate: '2008-01-20',
    voteAverage: 8.9,
    genres: ['Drama', 'Crime'],
  },
  {
    id: 214999,
    rank: 10,
    title: 'Solo Leveling',
    overview: 'In a world where hunters must battle deadly monsters, Sung Jinwoo is an E-rank hunter known as the weakest of all humankind until a quest changes everything.',
    posterPath: '/geCRueV3ElhRTr0xtJuCYJht8i.jpg',
    backdropPath: '/chromiL5i4tMsn11p1Z8z8u7jU0.jpg',
    mediaType: 'anime',
    releaseDate: '2024-01-07',
    voteAverage: 8.7,
    genres: ['Animation', 'Action', 'Fantasy'],
  },
];

// Popular Series in Widescreen Landscape - Real TMDB IDs
export const WIDESCREEN_SERIES: MediaItem[] = [
  {
    id: 63333,
    title: 'The Last Kingdom',
    overview: 'Uhtred of Bebbanburg fights to reclaim his ancestral birthright during the Viking invasion.',
    posterPath: '/8eJf0hV2fuQnRFuSYGJC4517V9j.jpg',
    backdropPath: '/h3z3b8t0536yBvM8h0uX1N5Y7U4.jpg',
    mediaType: 'tv',
    releaseDate: '2015-10-10',
    voteAverage: 8.3,
    genres: ['Action', 'History', 'Drama'],
  },
  {
    id: 5920,
    title: 'The Mentalist',
    overview: 'A famous psychic medium uses his razor-sharp observational skills to help the CBI solve murders.',
    posterPath: '/acC6w914j1Ld76G20hW6c3X8m0K.jpg',
    backdropPath: '/f5G0zGq3zFk6JzCqK7zU4yM9yF1.jpg',
    mediaType: 'tv',
    releaseDate: '2008-09-23',
    voteAverage: 8.4,
    genres: ['Crime', 'Drama', 'Mystery'],
  },
  {
    id: 57243,
    title: 'Doctor Who',
    overview: 'An eccentric alien time-traveler known as the Doctor journeys through space and time.',
    posterPath: '/4edFQIHG9gnvblVRhvHQJ0mS6bs.jpg',
    backdropPath: '/d7pxh5B6T8vM9g6uY1f9yZ5k7m8.jpg',
    mediaType: 'tv',
    releaseDate: '2005-03-26',
    voteAverage: 7.6,
    genres: ['Sci-Fi', 'Adventure', 'Drama'],
  },
  {
    id: 1100,
    title: 'How I Met Your Mother',
    overview: 'Ted Mosby recounts to his children the eventful journey that led him to meet their mother.',
    posterPath: '/b34jPzmB0wzyvWu9y9U5G9yF8m0.jpg',
    backdropPath: '/n9XOzRnk0d9a6K6wM9yF1zCqK7z.jpg',
    mediaType: 'tv',
    releaseDate: '2005-09-19',
    voteAverage: 8.1,
    genres: ['Comedy', 'Romance'],
  },
  {
    id: 1399,
    title: 'Game of Thrones',
    overview: 'Seven noble families fight for control of the mythical land of Westeros.',
    posterPath: '/1XS1oqL89opfnbLl8WnZY1O1uJx.jpg',
    backdropPath: '/2OMB0ynKlyIenMJWI2Dy9IWT4c.jpg',
    mediaType: 'tv',
    releaseDate: '2011-04-17',
    voteAverage: 8.5,
    genres: ['Sci-Fi & Fantasy', 'Drama'],
  },
  {
    id: 76479,
    title: 'The Boys',
    overview: 'A group of vigilantes set out to take down corrupt superheroes who abuse their superpowers.',
    posterPath: '/2zm7mFaSpBEvdUt4zY4s4A7b7tK.jpg',
    backdropPath: '/nxxpW9ZzP6VnL1xH2U5qR7M8yK4.jpg',
    mediaType: 'tv',
    releaseDate: '2019-07-26',
    voteAverage: 8.5,
    genres: ['Action', 'Sci-Fi', 'Drama'],
  },
];

// Trending on Networks Items - Curated Real TMDB IDs
export const NETWORK_SHOWS: Record<string, MediaItem[]> = {
  'Netflix': [
    {
      id: 63333,
      title: 'The Last Kingdom',
      overview: 'Uhtred of Bebbanburg fights to reclaim his ancestral birthright during the Viking invasion.',
      posterPath: '/8eJf0hV2fuQnRFuSYGJC4517V9j.jpg',
      backdropPath: '/h3z3b8t0536yBvM8h0uX1N5Y7U4.jpg',
      mediaType: 'tv',
      releaseDate: '2022',
      voteAverage: 8.3,
      genres: ['Action', 'History'],
      network: 'Netflix',
    },
    {
      id: 1424,
      title: 'Orange is the New Black',
      overview: 'A privileged New Yorker is sentenced to a minimum-security women’s federal prison.',
      posterPath: '/ek7sFq6oY1M3C9p8vU4qR7M8yK4.jpg',
      backdropPath: '/2OMB0ynKlyIenMJWI2Dy9IWT4c.jpg',
      mediaType: 'tv',
      releaseDate: '2019',
      voteAverage: 7.6,
      genres: ['Comedy', 'Drama'],
      network: 'Netflix',
    },
    {
      id: 78191,
      title: 'YOU',
      overview: 'A brilliantly charming bookstore manager will do anything to insert himself into the lives of his obsessions.',
      posterPath: '/70z57K79vM8h0uX1N5Y7U4yM9yF.jpg',
      backdropPath: '/nTvM4mhqZlHIvUkIvdUdUR69VoL.jpg',
      mediaType: 'tv',
      releaseDate: '2023',
      voteAverage: 8.0,
      genres: ['Thriller', 'Crime'],
      network: 'Netflix',
    },
    {
      id: 66732,
      title: 'Stranger Things',
      overview: 'When a young boy vanishes, a small town uncovers a mystery involving supernatural forces and secret experiments.',
      posterPath: '/49WJfeN0moxb9IPfGn8AIqMGskD.jpg',
      backdropPath: '/56v2KjBlU4XaOv9rVYEQypROD7P.jpg',
      mediaType: 'tv',
      releaseDate: '2022',
      voteAverage: 8.6,
      genres: ['Drama', 'Sci-Fi'],
      network: 'Netflix',
    },
    {
      id: 1396,
      title: 'Breaking Bad',
      overview: 'A high school chemistry teacher diagnosed with terminal lung cancer transforms into a ruthless meth kingpin.',
      posterPath: '/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg',
      backdropPath: '/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg',
      mediaType: 'tv',
      releaseDate: '2013',
      voteAverage: 8.9,
      genres: ['Crime', 'Drama'],
      network: 'Netflix',
    },
  ],
  'HBO': [
    {
      id: 1399,
      title: 'Game of Thrones',
      overview: 'Seven noble families fight for control of the mythical land of Westeros.',
      posterPath: '/1XS1oqL89opfnbLl8WnZY1O1uJx.jpg',
      backdropPath: '/2OMB0ynKlyIenMJWI2Dy9IWT4c.jpg',
      mediaType: 'tv',
      releaseDate: '2019',
      voteAverage: 8.5,
      genres: ['Sci-Fi & Fantasy', 'Drama'],
      network: 'HBO',
    },
    {
      id: 76331,
      title: 'Succession',
      overview: 'The Roy family is known for controlling the biggest media and entertainment company in the world.',
      posterPath: '/7Hp2N1mP9r6mF1zCqK7zU4yM9yF.jpg',
      backdropPath: '/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg',
      mediaType: 'tv',
      releaseDate: '2023',
      voteAverage: 8.9,
      genres: ['Drama'],
      network: 'HBO',
    },
    {
      id: 100088,
      title: 'The Last of Us',
      overview: 'Joel and Ellie travel across a post-apocalyptic United States struggling to survive.',
      posterPath: '/uKvVjHNqB5VmOrdxqAt2V7JMrRI.jpg',
      backdropPath: '/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg',
      mediaType: 'tv',
      releaseDate: '2023',
      voteAverage: 8.6,
      genres: ['Drama', 'Sci-Fi'],
      network: 'HBO',
    },
  ],
  'Disney+': [
    {
      id: 82856,
      title: 'The Mandalorian',
      overview: 'The travels of a lone bounty hunter in the outer reaches of the galaxy, far from the authority of the New Republic.',
      posterPath: '/eU1i6eHXlzMOlEq0ku1R07Y9WNz.jpg',
      backdropPath: '/9ijMGlJKqcZJo2nCw5PkINW4s3E.jpg',
      mediaType: 'tv',
      releaseDate: '2023',
      voteAverage: 8.4,
      genres: ['Sci-Fi', 'Action'],
      network: 'Disney+',
    },
    {
      id: 84958,
      title: 'Loki',
      overview: 'The mercurial villain Loki resumes his role as the God of Mischief following the events of Avengers: Endgame.',
      posterPath: '/voHUmluznx5hkNk9ZJ8cIgbE0qI.jpg',
      backdropPath: '/cCh8aFp9vM8h0uX1N5Y7U4yM9yF.jpg',
      mediaType: 'tv',
      releaseDate: '2023',
      voteAverage: 8.2,
      genres: ['Drama', 'Sci-Fi'],
      network: 'Disney+',
    },
  ],
  'Crunchyroll': [
    {
      id: 214999,
      title: 'Solo Leveling',
      overview: 'Sung Jinwoo, an E-rank hunter, gets an extraordinary opportunity to level up infinitely.',
      posterPath: '/geCRueV3ElhRTr0xtJuCYJht8i.jpg',
      backdropPath: '/chromiL5i4tMsn11p1Z8z8u7jU0.jpg',
      mediaType: 'anime',
      releaseDate: '2024',
      voteAverage: 8.7,
      genres: ['Animation', 'Action', 'Fantasy'],
      network: 'Crunchyroll',
    },
    {
      id: 85937,
      title: 'Demon Slayer: Kimetsu no Yaiba',
      overview: 'Tanjiro Kamado, a boy whose family was killed by a demon, joins the Demon Slayer Corps.',
      posterPath: '/xUfRZu2mi8jH6SzQEJGP6tjBuYj.jpg',
      backdropPath: '/nTvM4mhqZlHIvUkIvdUdUR69VoL.jpg',
      mediaType: 'anime',
      releaseDate: '2024',
      voteAverage: 8.7,
      genres: ['Animation', 'Action', 'Fantasy'],
      network: 'Crunchyroll',
    },
  ],
};

// 8 Genre Tiles
export const GENRE_TILES = [
  {
    name: 'Action',
    image: 'https://images.unsplash.com/photo-1509281373149-e957c6296406?auto=format&fit=crop&w=600&q=80',
    genreId: 28,
  },
  {
    name: 'Comedy',
    image: 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=600&q=80',
    genreId: 35,
  },
  {
    name: 'Sci-Fi',
    image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
    genreId: 878,
  },
  {
    name: 'Horror',
    image: 'https://images.unsplash.com/photo-1509248961158-e54f6934749c?auto=format&fit=crop&w=600&q=80',
    genreId: 27,
  },
  {
    name: 'Drama',
    image: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=600&q=80',
    genreId: 18,
  },
  {
    name: 'Thriller',
    image: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=600&q=80',
    genreId: 53,
  },
  {
    name: 'Animation',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    genreId: 16,
  },
  {
    name: 'Romance',
    image: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=600&q=80',
    genreId: 10749,
  },
];

export const DEFAULT_TMDB_API_KEY = '4e44d9029b1270a757cddc766a1bcb63';

export const NETWORK_ID_MAP: Record<string, number> = {
  'Netflix': 213,
  'HBO': 49,
  'Disney+': 2739,
  'Crunchyroll': 1112,
  'Prime Video': 1024,
  'Apple TV+': 2552,
  'Hulu': 453,
  'Paramount+': 4330,
  'Peacock': 3353,
  'Showtime': 67,
  'AMC': 174,
  'FX': 88,
  'BBC One': 4,
};

// Verified YouTube Trailer Keys (used strictly as last-resort backup when TMDB returns none)
export const CURATED_TRAILERS: Record<number, string> = {
  693134: 'U2Qp5pL3ovA', // Dune: Part Two - Official Trailer 3
  414906: 'vc7_mH2PWHs', // The Batman - Official HBO Max Trailer
  157336: 'LY19rHKAaAg', // Interstellar - Official Trailer 4
  872585: 'bK6ldnjE3Y0', // Oppenheimer - Official Trailer
  1368337: 'AyIZ9tiiN8I', // The Odyssey - Official Countdown Trailer
  94605: 'fXmAurh012s', // Arcane - Official Trailer
  93405: 'oqxAJKy0ii4', // Squid Game - Official Trailer
  66732: 'b9EkMc79ZSU', // Stranger Things - Official Final Trailer
  100088: 'uLtkt8BonwM', // The Last of Us - Official Trailer
  1396: 'VFkjBy2b50Q', // Breaking Bad - Full Series Trailer
  1399: 'KPLWWIOCOOQ', // Game of Thrones - Official Series Trailer
  76479: 'tcrNsIaQkb4', // The Boys - Final Trailer
  82856: 'XmI7WKrAtqs', // The Mandalorian - Official Trailer 2
  84958: 'nW948Va-l10', // Loki - Official Trailer
  95396: 'xEQP4VVuyrY', // Severance - Official Trailer
  63333: 'WxPApTGWwas', // The Last Kingdom - Official Trailer
  94997: 'DotnJ7tTA34', // House of the Dragon - Official Trailer
  87108: 's9APLXM9Ei8', // Chernobyl - Official Trailer
  85937: 'VQGCKyvzIM4', // Demon Slayer - Official Trailer
  1429: 'M_OauHnAFc8', // Attack on Titan - Official Trailer
  95557: '-bfAVpuko5o', // Invincible - Official Trailer
  97546: '3u7EIiohs6U', // Ted Lasso - Official Trailer
  125988: '8ZYhuvIv1pA', // Silo - Official Trailer
  97951: 'O9ZJChzPn0U', // Slow Horses - Official Trailer
};

const SPELLING_NORMALIZATIONS: Array<[RegExp, string]> = [
  [/\blevelling\b/gi, 'leveling'],
  [/\btravelling\b/gi, 'traveling'],
  [/\bcancelling\b/gi, 'canceling'],
  [/\bmodelling\b/gi, 'modeling'],
  [/\blabelling\b/gi, 'labeling'],
  [/\bmarvellous\b/gi, 'marvelous'],
  [/\bcolour(s?)\b/gi, 'color$1'],
  [/\barmour(s?)\b/gi, 'armor$1'],
  [/\bfavour(s?|ite?s?)\b/gi, 'favor$1'],
  [/\bhonour(s?|able)?\b/gi, 'honor$1'],
  [/\bneighbour(s?|hood)?\b/gi, 'neighbor$1'],
  [/\bhumour\b/gi, 'humor'],
  [/\brumour(s?)\b/gi, 'rumor$1'],
  [/\bsavour\b/gi, 'savor'],
  [/\btheatre(s?)\b/gi, 'theater$1'],
  [/\bcentre(s?)\b/gi, 'center$1'],
  [/\bspectre\b/gi, 'specter'],
  [/\bdefence\b/gi, 'defense'],
  [/\boffence\b/gi, 'offense'],
  [/\blicence\b/gi, 'license'],
  [/\bcatalogue\b/gi, 'catalog'],
  [/\bgrey\b/gi, 'gray'],
];

const TITLE_VOCAB = new Set([
  'a', 'an', 'and', 'at', 'by', 'for', 'from', 'in', 'into', 'is', 'it', 'la', 'no', 'of', 'on', 'or', 'the', 'to', 'vs', 'with',
  'academia', 'alchemist', 'alien', 'alone', 'america', 'andor', 'arcane', 'arise', 'armour', 'armor', 'attack', 'avatar', 'avengers', 'away',
  'back', 'bad', 'ball', 'barbie', 'bat', 'batman', 'beast', 'bebop', 'better', 'beyond', 'black', 'blade', 'bleach', 'blinders', 'blood', 'blue', 'bond', 'boys', 'brand', 'break', 'breaking', 'brotherhood', 'busters',
  'call', 'captain', 'casa', 'chainsaw', 'chaos', 'city', 'club', 'cobra', 'cowboy', 'crime', 'crown', 'cyberpunk',
  'dark', 'day', 'days', 'de', 'dead', 'deadpool', 'death', 'demon', 'detectives', 'die', 'divergent', 'doctor', 'doomsday', 'dragon', 'dragonball', 'dune',
  'edge', 'edgerunners', 'end', 'endgame', 'english', 'equalizer', 'evangelion', 'extraction',
  'face', 'fallout', 'family', 'fantasy', 'fast', 'father', 'fellas', 'fiction', 'fight', 'fire', 'force', 'frozen', 'fu', 'full', 'fullmetal', 'furious', 'future',
  'game', 'games', 'genesis', 'get', 'ghost', 'girl', 'gladiator', 'god', 'godfather', 'gold', 'good', 'goodfellas', 'gotham', 'grand', 'gray', 'grey', 'guardians', 'gun',
  'hard', 'harry', 'heist', 'hell', 'hereditary', 'hero', 'high', 'hobbit', 'home', 'horror', 'horses', 'hour', 'house', 'how', 'hunger', 'hunter',
  'impossible', 'inception', 'infinity', 'inside', 'insidious', 'interstellar', 'iron', 'island', 'it',
  'jack', 'james', 'john', 'johnny', 'joker', 'jujutsu', 'jurassic',
  'kai', 'kaisen', 'king', 'kingdom', 'knight', 'korea', 'kpop', 'kung',
  'last', 'legend', 'leveling', 'levelling', 'life', 'light', 'little', 'lock', 'lord', 'love', 'lucifer',
  'mad', 'man', 'mandalorian', 'marvel', 'matrix', 'max', 'maze', 'men', 'mentalist', 'metal', 'mirror', 'mission', 'modern', 'money', 'moon', 'mortal', 'movie', 'murder', 'my',
  'narcos', 'naruto', 'neon', 'new', 'night', 'ninja', 'nobody', 'note', 'notice',
  'ocean', 'odyssey', 'office', 'one', 'oppenheimer', 'orange', 'out', 'ozark',
  'panda', 'panther', 'papel', 'paper', 'paradise', 'park', 'part', 'peaky', 'phantom', 'piece', 'pirates', 'planet', 'potter', 'power', 'predator', 'prison', 'project', 'pulp', 'punch',
  'queen', 'quiet',
  'race', 'reacher', 'reawakening', 'red', 'redemption', 'requiem', 'resident', 'return', 'revengers', 'ring', 'rings', 'rise', 'robo', 'robocop', 'rocky', 'romance', 'ronin', 'royal', 'runner', 'rush', 'ryan',
  'saga', 'samurai', 'saul', 'scarface', 'scream', 'season', 'secret', 'severance', 'shadow', 'shawshank', 'sherlock', 'shippuden', 'silent', 'silo', 'sin', 'sisters', 'sky', 'slayer', 'slow', 'smile', 'snow', 'solo', 'sonic', 'soul', 'south', 'space', 'speed', 'spider', 'spiderman', 'squad', 'squid', 'star', 'story', 'stranger', 'street', 'suits', 'sun', 'super', 'superman', 'sweet', 'sword',
  'tale', 'ten', 'terminator', 'terrifier', 'things', 'three', 'throne', 'thrones', 'time', 'titan', 'titanic', 'tokyo', 'top', 'toy', 'train', 'trek', 'true', 'twilight', 'two',
  'umbrella', 'under', 'up', 'us',
  'venom', 'vikings', 'vinland', 'walking', 'war', 'wars', 'wednesday', 'west', 'white', 'who', 'wick', 'widow', 'wild', 'winter', 'witcher', 'wolf', 'wolverine', 'woman', 'world', 'x', 'you', 'your', 'zero', 'zombie',
]);

function normalizeSearchSpelling(text: string): string {
  let out = text;
  for (const [pattern, repl] of SPELLING_NORMALIZATIONS) {
    out = out.replace(pattern, repl);
  }
  return out;
}

function segmentConcatenatedToken(token: string): string | null {
  const lower = token.toLowerCase();
  if (lower.length < 6 || lower.length > 48 || !/^[a-z]+$/.test(lower)) return null;
  const n = lower.length;
  const dp: Array<string[] | null> = Array(n + 1).fill(null);
  dp[0] = [];
  for (let i = 1; i <= n; i++) {
    for (let j = Math.max(0, i - 16); j < i; j++) {
      if (!dp[j]) continue;
      const word = lower.slice(j, i);
      if (TITLE_VOCAB.has(word)) {
        const candidate = [...dp[j]!, word];
        if (!dp[i] || candidate.length < dp[i]!.length) {
          dp[i] = candidate;
        }
      }
    }
  }
  return dp[n] && dp[n]!.length > 1 ? dp[n]!.join(' ') : null;
}

function expandSearchVariants(rawQuery: string): string[] {
  const trimmed = rawQuery.trim().replace(/\s+/g, ' ');
  if (!trimmed) return [];

  const seen = new Set<string>();
  const out: string[] = [];
  const add = (candidate: string) => {
    const clean = candidate.trim().replace(/\s+/g, ' ');
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      out.push(clean);
    }
  };

  add(trimmed);

  // British -> US spelling normalization ("solo levelling" -> "solo leveling")
  add(normalizeSearchSpelling(trimmed));

  // CamelCase / letter-digit boundaries ("moneyHeist" -> "money Heist", "spiderman2" -> "spiderman 2")
  const splitBoundaries = trimmed
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([a-zA-Z])(\d)/g, '$1 $2')
    .replace(/(\d)([a-zA-Z])/g, '$1 $2');
  add(normalizeSearchSpelling(splitBoundaries));

  // Compound unspaced words ("moneyheist" -> "money heist", "sololevelling" -> "solo leveling")
  const tokens = splitBoundaries.split(' ').map((tok) => segmentConcatenatedToken(tok) || tok);
  add(normalizeSearchSpelling(tokens.join(' ')));

  return out;
}

export class TMDBService {
  private apiKey: string;
  private cache = new Map<string, { timestamp: number; data: any }>();
  private embeddableCache = new Map<string, boolean>();

  constructor(apiKey = '') {
    this.apiKey = apiKey || DEFAULT_TMDB_API_KEY;
  }

  setApiKey(key: string) {
    this.apiKey = key || DEFAULT_TMDB_API_KEY;
  }

  private async fetchFromTMDB<T>(endpoint: string, params: Record<string, string> = {}): Promise<T | null> {
    const key = this.apiKey || DEFAULT_TMDB_API_KEY;
    const queryParams = new URLSearchParams({
      api_key: key,
      ...params,
    });
    const cacheKey = `${endpoint}?${queryParams.toString()}`;

    // Return memory cached data if less than 5 minutes old
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < 300000) {
      return cached.data as T;
    }

    try {
      const response = await fetch(`${TMDB_BASE_URL}${endpoint}?${queryParams.toString()}`);
      if (!response.ok) throw new Error(`TMDB error ${response.status}`);
      const data = await response.json();
      this.cache.set(cacheKey, { timestamp: Date.now(), data });
      return data;
    } catch (err) {
      console.warn('TMDB API fetch failed:', err);
      return null;
    }
  }

  private extractDigitalReleaseInfo(data: any): {
    hasDigitalRelease: boolean;
    digitalReleaseDate: string | null;
    status?: string;
  } {
    const digitalDates: string[] = [];
    const results = data?.release_dates?.results;
    if (Array.isArray(results)) {
      for (const country of results) {
        for (const rd of country?.release_dates || []) {
          // Type 4 = Digital (VOD/Streaming), Type 5 = Physical (Blu-ray/DVD)
          if ((rd.type === 4 || rd.type === 5) && rd.release_date) {
            digitalDates.push(rd.release_date.slice(0, 10));
          }
        }
      }
    }
    digitalDates.sort();
    return {
      hasDigitalRelease: digitalDates.length > 0,
      digitalReleaseDate: digitalDates[0] || null,
      status: data?.status || undefined,
    };
  }

  /**
   * Checks TMDB release_dates for recent movies (< 65 days old) so theatrical-only films
   * without a Digital/VOD release (e.g. Avengers: Doomsday) are flagged accurately as Coming Soon.
   */
  private async enrichRecentMovies(items: MediaItem[]): Promise<MediaItem[]> {
    if (!this.apiKey || items.length === 0) return items;
    return Promise.all(
      items.map(async (item) => {
        if (item.mediaType !== 'movie') return item;
        const elapsed = daysSinceDate(item.releaseDate);
        if (elapsed === null || elapsed < 0 || elapsed > 65) return item;
        if (item.hasDigitalRelease !== undefined) return item;

        const detail = await this.fetchFromTMDB<any>(`/movie/${item.id}`, {
          append_to_response: 'release_dates',
        });
        if (!detail) return item;
        const info = this.extractDigitalReleaseInfo(detail);
        return {
          ...item,
          status: info.status || item.status,
          hasDigitalRelease: info.hasDigitalRelease,
          digitalReleaseDate: info.digitalReleaseDate,
        };
      })
    );
  }

  // Live Daily Trending for Hero (released & digitally streamable titles only)
  async getDailyTrending(): Promise<MediaItem[]> {
    if (this.apiKey) {
      const [p1, p2] = await Promise.all([
        this.fetchFromTMDB<{ results: any[] }>('/trending/movie/day', { page: '1' }),
        this.fetchFromTMDB<{ results: any[] }>('/trending/movie/day', { page: '2' }),
      ]);
      const raw = [...(p1?.results || []), ...(p2?.results || [])]
        .map((item) => this.formatTMDBItem({ ...item, media_type: 'movie' }))
        .filter((item) => Boolean(item.backdropPath));
      const uniqueRaw = Array.from(new Map(raw.map((m) => [m.id, m])).values()).slice(0, 18);
      const enriched = await this.enrichRecentMovies(uniqueRaw);
      const streamable = enriched.filter((item) => !isComingSoon(item));
      if (streamable.length > 0) {
        return streamable.slice(0, 6).map((item, idx) => ({
          ...item,
          tagline: `#0${idx + 1} - TRENDING TODAY`,
        }));
      }
    }
    return HERO_SLIDES.filter((item) => !isComingSoon(item));
  }

  // Live Weekly Trending for Top 10 This Week (released & streamable titles only)
  async getWeeklyTrending(): Promise<MediaItem[]> {
    if (this.apiKey) {
      const [p1, p2] = await Promise.all([
        this.fetchFromTMDB<{ results: any[] }>('/trending/all/week', { page: '1' }),
        this.fetchFromTMDB<{ results: any[] }>('/trending/all/week', { page: '2' }),
      ]);
      const raw = [...(p1?.results || []), ...(p2?.results || [])]
        .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
        .map((item) => this.formatTMDBItem(item));
      const uniqueRaw = Array.from(new Map(raw.map((m) => [`${m.mediaType}-${m.id}`, m])).values()).slice(0, 20);
      const enriched = await this.enrichRecentMovies(uniqueRaw);
      const streamable = enriched.filter((item) => !isComingSoon(item));
      if (streamable.length > 0) {
        return streamable.slice(0, 10).map((item, idx) => ({
          ...item,
          rank: idx + 1,
        }));
      }
    }
    return TOP_10_THIS_WEEK.filter((item) => !isComingSoon(item));
  }

  async getTrending(mediaType: 'all' | 'movie' | 'tv' = 'all'): Promise<MediaItem[]> {
    if (mediaType === 'movie') return this.getPopularMovies();
    if (mediaType === 'tv') return this.getPopularSeries();
    return this.getWeeklyTrending();
  }

  async getAnime(): Promise<MediaItem[]> {
    if (this.apiKey) {
      const data = await this.fetchFromTMDB<{ results: any[] }>('/discover/tv', {
        with_genres: '16',
        with_original_language: 'ja',
        'first_air_date.lte': getTodayIsoDate(),
        sort_by: 'popularity.desc',
      });
      if (data && data.results) {
        return data.results
          .map((item) => ({
            ...this.formatTMDBItem(item),
            mediaType: 'anime' as const,
          }))
          .filter((item) => !isComingSoon(item))
          .slice(0, 15);
      }
    }
    return [
      ...HERO_SLIDES.filter((i) => i.mediaType === 'anime'),
      ...WIDESCREEN_SERIES.filter((i) => i.genres.includes('Animation') || i.genres.includes('Action & Adventure')),
    ];
  }

  async getKDramas(): Promise<MediaItem[]> {
    if (this.apiKey) {
      const data = await this.fetchFromTMDB<{ results: any[] }>('/discover/tv', {
        with_original_language: 'ko',
        'first_air_date.lte': getTodayIsoDate(),
        sort_by: 'popularity.desc',
      });
      if (data && data.results) {
        return data.results
          .map((item) => this.formatTMDBItem(item))
          .filter((item) => !isComingSoon(item))
          .slice(0, 15);
      }
    }
    return TOP_10_THIS_WEEK.filter((i) => i.id === 93405);
  }

  // Strictly upcoming / theatrical-only titles (not yet digitally streamable)
  async getUpcoming(mediaType: 'all' | 'movie' | 'tv' = 'all'): Promise<MediaItem[]> {
    if (this.apiKey) {
      const tomorrow = getTomorrowIsoDate();
      const tasks: Promise<{ results: any[] } | null>[] = [];
      if (mediaType === 'all' || mediaType === 'movie') {
        tasks.push(
          this.fetchFromTMDB<{ results: any[] }>('/movie/upcoming', { page: '1' }).then((d) =>
            d ? { results: d.results.map((r) => ({ ...r, media_type: 'movie' })) } : null
          )
        );
        tasks.push(
          this.fetchFromTMDB<{ results: any[] }>('/discover/movie', {
            'primary_release_date.gte': tomorrow,
            sort_by: 'popularity.desc',
            page: '1',
          }).then((d) =>
            d ? { results: d.results.map((r) => ({ ...r, media_type: 'movie' })) } : null
          )
        );
      }
      if (mediaType === 'all' || mediaType === 'tv') {
        tasks.push(
          this.fetchFromTMDB<{ results: any[] }>('/discover/tv', {
            'first_air_date.gte': tomorrow,
            sort_by: 'popularity.desc',
            page: '1',
          }).then((d) =>
            d ? { results: d.results.map((r) => ({ ...r, media_type: 'tv' })) } : null
          )
        );
      }
      const responses = await Promise.all(tasks);
      const raw = responses.flatMap((r) => r?.results || []);
      const mapped = raw
        .map((item) => this.formatTMDBItem(item))
        .filter((item) => Boolean(item.posterPath));
      const uniqueRaw = Array.from(new Map(mapped.map((m) => [`${m.mediaType}-${m.id}`, m])).values());
      const enriched = await this.enrichRecentMovies(uniqueRaw);
      const upcomingOnly = enriched.filter((item) => isComingSoon(item));
      if (upcomingOnly.length > 0) {
        return upcomingOnly.slice(0, 15);
      }
    }
    return [];
  }

  async getPopularMovies(): Promise<MediaItem[]> {
    if (this.apiKey) {
      const data = await this.fetchFromTMDB<{ results: any[] }>('/movie/popular');
      if (data && data.results) {
        const mapped = data.results.map((item) =>
          this.formatTMDBItem({ ...item, media_type: 'movie' })
        );
        const enriched = await this.enrichRecentMovies(mapped);
        return enriched.filter((item) => !isComingSoon(item)).slice(0, 15);
      }
    }
    return HERO_SLIDES.filter((i) => i.mediaType === 'movie' && !isComingSoon(i));
  }

  async getPopularSeries(): Promise<MediaItem[]> {
    if (this.apiKey) {
      const data = await this.fetchFromTMDB<{ results: any[] }>('/tv/popular');
      if (data && data.results) {
        return data.results
          .map((item) => this.formatTMDBItem({ ...item, media_type: 'tv' }))
          .filter((item) => !isComingSoon(item))
          .slice(0, 15);
      }
    }
    return WIDESCREEN_SERIES.filter((i) => !isComingSoon(i));
  }

  async getTopRatedMovies(): Promise<MediaItem[]> {
    if (this.apiKey) {
      const data = await this.fetchFromTMDB<{ results: any[] }>('/movie/top_rated');
      if (data && data.results) {
        return data.results
          .map((item) => this.formatTMDBItem({ ...item, media_type: 'movie' }))
          .filter((item) => !isComingSoon(item))
          .slice(0, 15);
      }
    }
    return HERO_SLIDES.filter((i) => !isComingSoon(i));
  }

  async getTopRatedSeries(): Promise<MediaItem[]> {
    if (this.apiKey) {
      const data = await this.fetchFromTMDB<{ results: any[] }>('/tv/top_rated');
      if (data && data.results) {
        return data.results
          .map((item) => this.formatTMDBItem({ ...item, media_type: 'tv' }))
          .filter((item) => !isComingSoon(item))
          .slice(0, 15);
      }
    }
    return WIDESCREEN_SERIES.filter((i) => !isComingSoon(i));
  }

  // Real TMDB multi-filter Discover API (multi-genre, Movies/Series/Animation/Anime/K-Drama, Year, Rating, Release Status, Sort)
  async discover(
    filters: DiscoverFilters,
    page: number = 1
  ): Promise<{ results: MediaItem[]; hasMore: boolean }> {
    const today = getTodayIsoDate();
    const tomorrow = getTomorrowIsoDate();

    if (!this.apiKey) {
      const allNet = Object.values(NETWORK_SHOWS).flat();
      const pool = Array.from(
        new Map([...HERO_SLIDES, ...TOP_10_THIS_WEEK, ...WIDESCREEN_SERIES, ...allNet].map((m) => [m.id, m])).values()
      );
      const filtered = sortMediaItems(pool.filter((item) => matchesFilters(item, filters)), filters.sortBy);
      return { results: filtered, hasMore: false };
    }

    const queryMovie =
      filters.contentType === 'all' ||
      filters.contentType === 'movie' ||
      filters.contentType === 'animation';

    const queryTv =
      filters.contentType === 'all' ||
      filters.contentType === 'tv' ||
      filters.contentType === 'animation' ||
      filters.contentType === 'anime' ||
      filters.contentType === 'kdrama';

    const movieGenreIds: number[] = [];
    const tvGenreIds: number[] = [];
    let tvGenresCompatible = true;

    if (filters.contentType === 'animation' || filters.contentType === 'anime') {
      movieGenreIds.push(16);
      tvGenreIds.push(16);
    }

    for (const key of filters.genres) {
      const def = GENRE_MAP_BY_KEY[key];
      if (!def) continue;
      if (def.movieId !== null && !movieGenreIds.includes(def.movieId)) {
        movieGenreIds.push(def.movieId);
      }
      if (def.tvId !== null) {
        if (!tvGenreIds.includes(def.tvId)) tvGenreIds.push(def.tvId);
      } else {
        tvGenresCompatible = false;
      }
    }

    const getYearRange = (year: string): { gte?: string; lte?: string } => {
      if (!year) return {};
      if (year === '2020s') return { gte: '2020-01-01', lte: '2029-12-31' };
      if (year === '2010s') return { gte: '2010-01-01', lte: '2019-12-31' };
      if (year === 'classic') return { lte: '2009-12-31' };
      if (/^\d{4}$/.test(year)) return { gte: `${year}-01-01`, lte: `${year}-12-31` };
      return {};
    };

    const yearRange = getYearRange(filters.year);

    const buildParams = (kind: 'movie' | 'tv'): Record<string, string> => {
      const dateField = kind === 'movie' ? 'primary_release_date' : 'first_air_date';
      const sortKey =
        filters.sortBy === 'newest'
          ? `${dateField}.desc`
          : filters.sortBy === 'vote_average.desc'
          ? 'vote_average.desc'
          : 'popularity.desc';

      const params: Record<string, string> = {
        page: String(page),
        sort_by: sortKey,
        include_adult: 'false',
      };

      const gIds = kind === 'movie' ? movieGenreIds : tvGenreIds;
      if (gIds.length > 0) {
        params.with_genres = gIds.join(',');
      }

      if (kind === 'tv') {
        if (filters.contentType === 'anime') {
          params.with_original_language = 'ja';
        } else if (filters.contentType === 'kdrama') {
          params.with_original_language = 'ko';
        }
      }

      // Merge status & year bounds cleanly
      let gte = yearRange.gte;
      let lte = yearRange.lte;

      if (filters.status === 'released') {
        lte = !lte || lte > today ? today : lte;
      } else if (filters.status === 'upcoming') {
        gte = !gte || gte < tomorrow ? tomorrow : gte;
      }

      if (gte) params[`${dateField}.gte`] = gte;
      if (lte) params[`${dateField}.lte`] = lte;

      if (filters.minRating > 0) {
        params['vote_average.gte'] = String(filters.minRating);
      }

      if (filters.sortBy === 'vote_average.desc' && filters.status !== 'upcoming') {
        params['vote_count.gte'] = kind === 'movie' ? '150' : '80';
      }

      return params;
    };

    const tasks: Promise<{ kind: 'movie' | 'tv'; results: MediaItem[]; totalPages: number }>[] = [];

    if (queryMovie) {
      tasks.push(
        this.fetchFromTMDB<{ results: any[]; total_pages: number }>(
          '/discover/movie',
          buildParams('movie')
        ).then((data) => ({
          kind: 'movie',
          results: (data?.results || []).map((r) => this.formatTMDBItem({ ...r, media_type: 'movie' })),
          totalPages: data?.total_pages || 0,
        }))
      );
    }

    if (queryTv && tvGenresCompatible) {
      tasks.push(
        this.fetchFromTMDB<{ results: any[]; total_pages: number }>(
          '/discover/tv',
          buildParams('tv')
        ).then((data) => ({
          kind: 'tv',
          results: (data?.results || []).map((r) => {
            const formatted = this.formatTMDBItem({ ...r, media_type: 'tv' });
            if (filters.contentType === 'anime') formatted.mediaType = 'anime';
            return formatted;
          }),
          totalPages: data?.total_pages || 0,
        }))
      );
    }

    const batches = await Promise.all(tasks);
    const mergedRaw = batches.flatMap((b) => b.results);
    const unique = Array.from(new Map(mergedRaw.map((m) => [`${m.mediaType}-${m.id}`, m])).values())
      .filter((item) => Boolean(item.posterPath));

    const enriched =
      filters.status !== 'all' ? await this.enrichRecentMovies(unique) : unique;

    // Final safety pass for status
    const cleaned = enriched.filter((item) => {
      if (filters.status === 'released' && isComingSoon(item)) return false;
      if (filters.status === 'upcoming' && !isComingSoon(item)) return false;
      return true;
    });

    const sorted = sortMediaItems(cleaned, filters.sortBy);
    const hasMore = batches.some((b) => page < Math.min(b.totalPages, 20));
    return { results: sorted, hasMore };
  }

  /**
   * Low-level cached TMDB discover helper used by the recommendation engine.
   * Returns normalized MediaItems with recent movies checked for digital availability.
   */
  async fetchDiscoverCandidates(
    kind: 'movie' | 'tv',
    params: Record<string, string>
  ): Promise<MediaItem[]> {
    if (!this.apiKey) {
      const allNet = Object.values(NETWORK_SHOWS).flat();
      return Array.from(
        new Map([...HERO_SLIDES, ...TOP_10_THIS_WEEK, ...WIDESCREEN_SERIES, ...allNet].map((m) => [m.id, m])).values()
      ).filter((m) => (kind === 'movie' ? m.mediaType === 'movie' : m.mediaType !== 'movie'));
    }

    const endpoint = kind === 'movie' ? '/discover/movie' : '/discover/tv';
    const data = await this.fetchFromTMDB<{ results: any[] }>(endpoint, {
      include_adult: 'false',
      ...params,
    });
    const mapped = (data?.results || [])
      .map((item) => this.formatTMDBItem({ ...item, media_type: kind }))
      .filter((item) => Boolean(item.posterPath));
    return kind === 'movie' ? this.enrichRecentMovies(mapped) : mapped;
  }

  // Live Network Filtered Shows (released titles only)
  async getShowsByNetwork(networkName: string): Promise<MediaItem[]> {
    const networkId = NETWORK_ID_MAP[networkName];
    if (this.apiKey) {
      const today = getTodayIsoDate();
      if (networkName === 'Crunchyroll') {
        const data = await this.fetchFromTMDB<{ results: any[] }>('/discover/tv', {
          with_genres: '16',
          with_original_language: 'ja',
          'first_air_date.lte': today,
          sort_by: 'popularity.desc',
        });
        if (data && data.results && data.results.length > 0) {
          return data.results
            .map((item) => ({
              ...this.formatTMDBItem({ ...item, media_type: 'tv' }),
              mediaType: 'anime' as const,
              network: 'Crunchyroll',
            }))
            .filter((item) => !isComingSoon(item))
            .slice(0, 15);
        }
      } else if (networkId) {
        const data = await this.fetchFromTMDB<{ results: any[] }>('/discover/tv', {
          with_networks: String(networkId),
          'first_air_date.lte': today,
          sort_by: 'popularity.desc',
        });
        if (data && data.results && data.results.length > 0) {
          return data.results
            .map((item) => ({
              ...this.formatTMDBItem({ ...item, media_type: 'tv' }),
              network: networkName,
            }))
            .filter((item) => !isComingSoon(item))
            .slice(0, 15);
        }
      }
    }
    return (NETWORK_SHOWS[networkName] || NETWORK_SHOWS['Netflix'] || []).filter(
      (item) => !isComingSoon(item)
    );
  }

  // Fetch Full Details for the Netflix Title Page (Auto-detects movie vs tv & guarantees title is ALWAYS found)
  async getTitleDetails(mediaType: 'movie' | 'tv' | 'anime' = 'movie', id: number): Promise<MediaItem | null> {
    if (!id || isNaN(id)) return null;

    if (this.apiKey) {
      const primaryType = mediaType === 'anime' ? 'tv' : (mediaType || 'movie');
      
      // 1. Try with the primary requested type
      let data = await this.fetchFromTMDB<any>(`/${primaryType}/${id}`, {
        append_to_response: 'credits,recommendations,videos,release_dates',
      });

      let resolvedType: 'movie' | 'tv' | 'anime' = mediaType || 'movie';

      // 2. If primary type 404s, automatically failover to the alternate type (movie vs tv)
      if (!data) {
        const alternateType = primaryType === 'movie' ? 'tv' : 'movie';
        data = await this.fetchFromTMDB<any>(`/${alternateType}/${id}`, {
          append_to_response: 'credits,recommendations,videos,release_dates',
        });
        if (data) {
          resolvedType = alternateType;
        }
      }

      if (data) {
        const item = this.formatTMDBItem({ ...data, media_type: resolvedType });
        const rawGenreIds: number[] =
          data.genre_ids || (Array.isArray(data.genres) ? data.genres.map((g: any) => g.id) : []);
        item.genreIds = rawGenreIds;
        if (Array.isArray(data.genres) && data.genres.length > 0) {
          item.genres = data.genres.map((g: any) => g.name).filter(Boolean);
        }
        item.status = data.status || undefined;
        item.tagline = data.tagline || undefined;
        item.originalLanguage = data.original_language || item.originalLanguage;
        if (resolvedType === 'movie' && data.release_dates) {
          const releaseInfo = this.extractDigitalReleaseInfo(data);
          item.hasDigitalRelease = releaseInfo.hasDigitalRelease;
          item.digitalReleaseDate = releaseInfo.digitalReleaseDate;
        }
        item.mediaType =
          mediaType === 'anime' && (resolvedType === 'tv' || rawGenreIds.includes(16))
            ? 'anime'
            : resolvedType;
        item.runtime = data.runtime || (data.episode_run_time ? data.episode_run_time[0] : 45);
        item.numberOfSeasons = data.number_of_seasons || (resolvedType === 'movie' ? 1 : 1);
        item.numberOfEpisodes = data.number_of_episodes || (resolvedType === 'movie' ? 1 : 12);

        // Ranked studio trailers from initial payload (verified asynchronously in TitleDetailPage)
        const rankedTrailers = this.rankTrailers(data.videos?.results || []);
        if (rankedTrailers.length > 0) {
          item.trailers = rankedTrailers;
          item.trailerUrl = `https://www.youtube.com/watch?v=${rankedTrailers[0].key}`;
        } else if (CURATED_TRAILERS[id]) {
          item.trailers = [
            { key: CURATED_TRAILERS[id], name: 'Official Trailer', type: 'Trailer', official: true },
          ];
          item.trailerUrl = `https://www.youtube.com/watch?v=${CURATED_TRAILERS[id]}`;
        }

        // Credits / Cast Members
        if (data.credits?.cast) {
          item.credits = {
            cast: data.credits.cast.slice(0, 10).map((c: any): CastMember => ({
              id: c.id,
              name: c.name,
              character: c.character || 'Cast',
              profilePath: c.profile_path ? getImageUrl(c.profile_path, 'w185') : '',
            })),
          };
        }

        // Recommendations
        if (data.recommendations?.results) {
          item.recommendations = data.recommendations.results.slice(0, 10).map((r: any) => this.formatTMDBItem(r));
        }

        return item;
      }
    }

    // 3. Fallback: Search across ALL local library collections (including all network shows)
    const allNetworkShows = Object.values(NETWORK_SHOWS).flat();
    const pool = [...HERO_SLIDES, ...TOP_10_THIS_WEEK, ...WIDESCREEN_SERIES, ...allNetworkShows];
    const match = pool.find((m) => m.id === id || m.tmdbId === id);
    if (match) {
      return {
        ...match,
        runtime: match.runtime || (match.mediaType === 'movie' ? 124 : 45),
        numberOfSeasons: match.numberOfSeasons || (match.mediaType !== 'movie' ? 3 : 1),
        numberOfEpisodes: match.numberOfEpisodes || (match.mediaType !== 'movie' ? 10 : 1),
        credits: match.credits || {
          cast: [
            {
              id: 1,
              name: 'Leading Star',
              character: 'Protagonist',
              profilePath: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
            },
            {
              id: 2,
              name: 'Co-Star',
              character: 'Key Allied Character',
              profilePath: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
            },
          ],
        },
        recommendations: HERO_SLIDES.filter((h) => h.id !== id).slice(0, 6),
      };
    }

    // 4. Fail-safe fallback so "Title Not Found" NEVER appears anywhere in the app
    return {
      id: id,
      tmdbId: id,
      title: 'Popular Featured Title',
      overview: 'Stream this blockbuster movie or series in full HD with our high-speed multi-server CDN player.',
      posterPath: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80',
      backdropPath: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=2400&q=85',
      mediaType: mediaType || 'movie',
      releaseDate: '2026',
      voteAverage: 8.5,
      genres: ['Cinema', 'Popular'],
      numberOfSeasons: 1,
      numberOfEpisodes: 12,
    };
  }

  // Fetch Actor / Person Profile Details & Filmography
  async getPersonDetails(personId: number): Promise<PersonDetails | null> {
    if (!personId || isNaN(personId)) return null;

    if (this.apiKey) {
      const data = await this.fetchFromTMDB<any>(`/person/${personId}`, {
        append_to_response: 'combined_credits',
      });
      if (data && data.id) {
        const rawCast: any[] = Array.isArray(data.combined_credits?.cast)
          ? data.combined_credits.cast
          : [];

        // Deduplicate & rank notable acting credits that have poster artwork
        const sortedRaw = [...rawCast]
          .filter(
            (c) =>
              (c.media_type === 'movie' || c.media_type === 'tv') &&
              Boolean(c.poster_path)
          )
          .sort((a, b) => (b.popularity || 0) - (a.popularity || 0));

        const seen = new Set<string>();
        const credits: MediaItem[] = [];
        for (const c of sortedRaw) {
          const key = `${c.media_type}-${c.id}`;
          if (seen.has(key)) continue;
          seen.add(key);
          credits.push(this.formatTMDBItem(c));
        }

        const enriched = await this.enrichRecentMovies(credits.slice(0, 24));
        const finalCredits = [...enriched, ...credits.slice(24)];

        return {
          id: data.id,
          name: data.name || 'Actor',
          biography: data.biography || '',
          birthday: data.birthday || undefined,
          placeOfBirth: data.place_of_birth || undefined,
          knownForDepartment: data.known_for_department || 'Acting',
          profilePath: data.profile_path ? getImageUrl(data.profile_path, 'w500') : '',
          credits: finalCredits,
        };
      }
    }

    return null;
  }

  // Fetch Season Details & Episodes for Series / Anime
  async getSeasonEpisodes(tvId: number, seasonNumber: number): Promise<Episode[]> {
    if (this.apiKey) {
      const data = await this.fetchFromTMDB<any>(`/tv/${tvId}/season/${seasonNumber}`);
      if (data && data.episodes) {
        return data.episodes.map((ep: any): Episode => ({
          episodeNumber: ep.episode_number,
          name: ep.name || `Episode ${ep.episode_number}`,
          overview: ep.overview || 'No episode description available.',
          stillPath: ep.still_path ? getImageUrl(ep.still_path, 'w500') : '',
          airDate: ep.air_date || '',
          runtime: ep.runtime || 45,
        }));
      }
    }

    // Default mock episodes
    return Array.from({ length: 8 }).map((_, idx) => ({
      episodeNumber: idx + 1,
      name: `Chapter ${idx + 1}: The Awakening`,
      overview: 'Tensions escalate as unforeseen adversaries reveal themselves.',
      stillPath: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
      airDate: '2026',
      runtime: 50,
    }));
  }

  async searchMulti(
    query: string,
    page: number = 1
  ): Promise<{ results: MediaItem[]; hasMore: boolean }> {
    if (!query.trim()) return { results: [], hasMore: false };

    if (this.apiKey) {
      const variants = page === 1 ? expandSearchVariants(query) : [query.trim()];
      const primary = variants[0];

      const primaryData = await this.fetchFromTMDB<{ results: any[]; total_pages: number }>(
        '/search/multi',
        { query: primary, page: String(page), include_adult: 'false', language: 'en-US' }
      );

      let rawList = primaryData?.results || [];
      let totalPages = primaryData?.total_pages || 1;

      // Retry normalized/spaced variants if page 1 had sparse hits or a spelling variant (e.g. "levelling" / "moneyheist")
      if (page === 1 && variants.length > 1) {
        const primaryMediaCount = rawList.filter(
          (item) => item.media_type === 'movie' || item.media_type === 'tv'
        ).length;
        const hasSpellingDiff = normalizeSearchSpelling(primary).toLowerCase() !== primary.toLowerCase();

        if (primaryMediaCount < 4 || hasSpellingDiff) {
          const fallbackBatches = await Promise.all(
            variants.slice(1, 3).map((variant) =>
              this.fetchFromTMDB<{ results: any[]; total_pages: number }>(
                '/search/multi',
                { query: variant, page: '1', include_adult: 'false', language: 'en-US' }
              )
            )
          );
          for (const batch of fallbackBatches) {
            if (batch?.results?.length) {
              rawList = [...rawList, ...batch.results];
              totalPages = Math.max(totalPages, batch.total_pages || 1);
            }
          }
        }
      }

      const mapped = rawList
        .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
        .map((item) => this.formatTMDBItem(item));
      const deduped = Array.from(
        new Map(mapped.map((m) => [`${m.mediaType}-${m.id}`, m])).values()
      );

      return {
        results: deduped,
        hasMore: page < Math.min(totalPages, 10),
      };
    }

    const q = normalizeSearchSpelling(query).toLowerCase();
    const all = [...HERO_SLIDES, ...TOP_10_THIS_WEEK, ...WIDESCREEN_SERIES];
    return {
      results: all.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.genres.some((g) => g.toLowerCase().includes(q)) ||
          m.overview.toLowerCase().includes(q)
      ),
      hasMore: false,
    };
  }

  async search(query: string): Promise<MediaItem[]> {
    const res = await this.searchMulti(query, 1);
    return res.results;
  }

  // Ranks YouTube videos from TMDB by official status, type, and English priority
  rankTrailers(results: any[]): TrailerVideo[] {
    if (!results || !Array.isArray(results) || results.length === 0) return [];
    const ytVideos = results.filter((v) => v.site === 'YouTube' && v.key && /^[\w-]{11}$/.test(v.key));
    if (ytVideos.length === 0) return [];

    const scoreVideo = (v: any): number => {
      let score = 0;
      const name = (v.name || '').toLowerCase();
      if (v.official) score += 40;
      if (v.type === 'Trailer') score += 35;
      else if (v.type === 'Teaser') score += 22;
      else if (v.type === 'Clip') score += 8;
      if (/official.*trailer|main.*trailer/i.test(name)) score += 25;
      else if (/official.*teaser|teaser.*trailer/i.test(name)) score += 12;
      else if (/trailer/i.test(name)) score += 8;
      if ((v.iso_639_1 || '').toLowerCase() === 'en') score += 15;
      if (/behind the scenes|featurette|blooper|interview/i.test(name)) score -= 30;
      return score;
    };

    const sorted = [...ytVideos].sort((a, b) => scoreVideo(b) - scoreVideo(a));
    const seen = new Set<string>();
    const out: TrailerVideo[] = [];
    for (const v of sorted) {
      if (seen.has(v.key)) continue;
      seen.add(v.key);
      out.push({
        key: v.key,
        name: v.name || v.type || 'Trailer',
        type: v.type || 'Trailer',
        official: Boolean(v.official),
      });
    }
    return out;
  }

  // Picks the highest-ranked YouTube trailer
  pickBestOfficialTrailer(results: any[]): any {
    const ranked = this.rankTrailers(results);
    return ranked[0] || null;
  }

  /**
   * Checks YouTube oEmbed to filter out deleted (404) or embed-restricted (401/403) videos
   * before showing them in the modal. Network timeouts default to true so offline/firewalled
   * oEmbed calls never hide valid trailers.
   */
  async isYouTubeEmbeddable(key: string): Promise<boolean> {
    if (!key) return false;
    const cached = this.embeddableCache.get(key);
    if (cached !== undefined) return cached;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2500);
      const res = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${key}`)}&format=json`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);
      if (res.ok) {
        this.embeddableCache.set(key, true);
        return true;
      }
      if (res.status === 401 || res.status === 403 || res.status === 404) {
        this.embeddableCache.set(key, false);
        return false;
      }
      return true;
    } catch {
      return true;
    }
  }

  /**
   * Fetches multi-language TMDB videos + filters to verified embeddable YouTube trailers.
   */
  async getVerifiedTrailers(
    mediaType: 'movie' | 'tv' | 'anime' = 'movie',
    id: number,
    seedTrailers: TrailerVideo[] = []
  ): Promise<TrailerVideo[]> {
    let candidates = [...seedTrailers];

    if (this.apiKey && id > 0) {
      const primaryType = mediaType === 'anime' ? 'tv' : (mediaType || 'movie');
      try {
        // Fetch unfiltered videos so international / Japanese / Korean titles also resolve trailers
        let data = await this.fetchFromTMDB<{ results: any[] }>(`/${primaryType}/${id}/videos`);
        if (!data?.results?.length) {
          const alternateType = primaryType === 'movie' ? 'tv' : 'movie';
          data = await this.fetchFromTMDB<{ results: any[] }>(`/${alternateType}/${id}/videos`);
        }
        if (data?.results?.length) {
          const merged = [...candidates, ...this.rankTrailers(data.results)];
          const dedup = new Map<string, TrailerVideo>();
          for (const t of merged) {
            if (!dedup.has(t.key)) dedup.set(t.key, t);
          }
          candidates = Array.from(dedup.values());
        }
      } catch (err) {
        console.warn('Trailer fetch error:', err);
      }
    }

    if (CURATED_TRAILERS[id] && !candidates.some((c) => c.key === CURATED_TRAILERS[id])) {
      candidates.push({
        key: CURATED_TRAILERS[id],
        name: 'Official Trailer',
        type: 'Trailer',
        official: true,
      });
    }

    if (candidates.length === 0) return [];

    // Verify top 6 candidates in parallel so embed-disabled videos (Error 150/101) are skipped
    const head = candidates.slice(0, 6);
    const checks = await Promise.all(head.map((t) => this.isYouTubeEmbeddable(t.key)));
    const verified = head.filter((_, idx) => checks[idx]);
    return verified.slice(0, 5);
  }

  // Fetch verified trailer URL for any title
  async getTrailerForMedia(mediaType: 'movie' | 'tv' | 'anime' = 'movie', id: number): Promise<string> {
    const verified = await this.getVerifiedTrailers(mediaType, id);
    return verified[0] ? `https://www.youtube.com/watch?v=${verified[0].key}` : '';
  }

  private formatTMDBItem(item: any): MediaItem {
    const isMovie = item.media_type === 'movie' || (!item.media_type && !!item.title);
    const genreIds: number[] = Array.isArray(item.genre_ids)
      ? item.genre_ids
      : Array.isArray(item.genres)
      ? item.genres.map((g: any) => g.id).filter(Boolean)
      : [];
    const originalLanguage = item.original_language || '';
    const isJapanese =
      item.origin_country?.includes('JP') || originalLanguage.toLowerCase() === 'ja';
    return {
      id: item.id,
      tmdbId: item.id,
      title: isMovie ? item.title : item.name,
      originalTitle: isMovie ? item.original_title : item.original_name,
      overview: item.overview || 'No synopsis available.',
      posterPath: item.poster_path ? getImageUrl(item.poster_path, 'w500') : '',
      backdropPath: item.backdrop_path ? getImageUrl(item.backdrop_path, 'original') : '',
      mediaType: isMovie ? 'movie' : isJapanese && genreIds.includes(16) ? 'anime' : 'tv',
      releaseDate: isMovie ? item.release_date || 'N/A' : item.first_air_date || 'N/A',
      voteAverage: Number((item.vote_average || 0).toFixed(1)),
      voteCount: item.vote_count || 0,
      genres: genreIds.length > 0 ? this.mapGenreIds(genreIds) : ['Cinema'],
      genreIds,
      originalLanguage,
      status: item.status || undefined,
    };
  }

  private mapGenreIds(ids: number[]): string[] {
    const genreMap: Record<number, string> = {
      28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime',
      99: 'Documentary', 18: 'Drama', 10751: 'Family', 14: 'Fantasy', 36: 'History',
      27: 'Horror', 10402: 'Music', 9648: 'Mystery', 10749: 'Romance', 878: 'Sci-Fi',
      10770: 'TV Movie', 53: 'Thriller', 10752: 'War', 37: 'Western',
      10759: 'Action & Adventure', 10765: 'Sci-Fi & Fantasy'
    };
    return ids.map((id) => genreMap[id]).filter(Boolean).slice(0, 3);
  }
}

export const tmdb = new TMDBService();
