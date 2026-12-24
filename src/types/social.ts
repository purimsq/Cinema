export interface DirectoryProfile {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
}

export interface FriendshipRecord {
  id: string;
  users: [string, string];
  requesterUid: string;
  recipientUid: string;
  status: 'pending' | 'accepted' | 'removed';
  removedByUid?: string | null;
  profiles: Record<string, DirectoryProfile>;
  createdAtMs: number;
}

export interface SuggestedMediaSnapshot {
  id: number;
  mediaType: 'movie' | 'tv' | 'anime';
  title: string;
  posterPath: string;
  backdropPath?: string;
  releaseDate?: string;
  voteAverage?: number;
}

export interface FriendSuggestion {
  id: string;
  fromUid: string;
  fromName: string;
  fromPhoto: string | null;
  toUid: string;
  media: SuggestedMediaSnapshot;
  note: string;
  seen: boolean;
  createdAtMs: number;
}

export interface GroupedSuggestion {
  key: string;
  media: SuggestedMediaSnapshot;
  latestAtMs: number;
  hasUnseen: boolean;
  senders: {
    suggestionId: string;
    fromUid: string;
    fromName: string;
    fromPhoto: string | null;
    note: string;
    seen: boolean;
    createdAtMs: number;
  }[];
}

