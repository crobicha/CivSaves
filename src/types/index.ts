// ─── Domain types ─────────────────────────────────────────────────────────────

export interface Save {
  id: string;
  userId: string | null;
  filename: string;
  fileUrl: string;
  fileSize: number | null;
  version: string | null;
  build: string | null;
  playerName: string | null;
  civilization: string | null;
  leader: string | null;
  difficulty: string | null;
  gameSpeed: string | null;
  worldSize: string | null;
  mapType: string | null;
  startEra: string | null;
  currentEra: string | null;
  aiCivs: string[];
  cityStates: string[];
  gameOptions: string[];
  dlc: string[];
  viewCount: number;
  slug: string | null;
  createdAt: string;
  updatedAt: string;
  // Joined fields
  userName?: string | null;
  userImage?: string | null;
  avgRating?: number | null;
  ratingCount?: number;
  commentCount?: number;
}

export interface Comment {
  id: string;
  saveId: string;
  userId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  // Joined
  userName?: string | null;
  userImage?: string | null;
}

export interface Rating {
  saveId: string;
  userId: string;
  score: number;
  createdAt: string;
}

// ─── API request/response shapes ─────────────────────────────────────────────

export interface SaveMetadata {
  version: string;
  build: string;
  player: {
    name: string;
    civilization: string;    // display name
    leader: string;          // display name
    civKey: string;          // raw key, e.g. CIVILIZATION_INCA
    leaderKey: string;
  };
  settings: {
    difficulty: string;
    gameSpeed: string;
    worldSize: string;
    mapType: string;
    startEra: string;
    currentEra: string;
  };
  aiCivilizations: { key: string; name: string }[];
  cityStates: { key: string; name: string }[];
  gameOptions: { key: string; name: string }[];
  dlc: string[];
  raw: {
    civilization: string;
    difficulty: string;
    startEra: string;
    currentEra: string;
    gameSpeed: string;
    worldSize: string;
    mapScript: string;
  };
}

export interface SavesListResponse {
  saves: Save[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SaveFilters {
  civilization?: string;
  difficulty?: string;
  gameSpeed?: string;
  mapType?: string;
  aiCiv?: string;          // filter saves containing this AI civ
  search?: string;         // player name / filename search
  page?: number;
  sort?: 'newest' | 'oldest' | 'rating' | 'views';
}

export interface ApiError {
  error: string;
  details?: unknown;
}
