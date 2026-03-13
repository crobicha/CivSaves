import { db } from './db';
import type { Save, Comment, SaveFilters, SavesListResponse } from '@/types';

const PAGE_SIZE = 20;

/** postgres.js sometimes returns jsonb columns as raw strings — ensure they are arrays. */
function parseArrays<T extends Save>(save: T): T {
  const parse = (v: unknown): string[] => {
    if (Array.isArray(v)) return v;
    if (typeof v === 'string') { try { return JSON.parse(v); } catch { return []; } }
    return [];
  };
  return { ...save, aiCivs: parse(save.aiCivs), cityStates: parse(save.cityStates), gameOptions: parse(save.gameOptions), dlc: parse(save.dlc) };
}

// ─── Saves ────────────────────────────────────────────────────────────────────

export async function listSaves(filters: SaveFilters): Promise<SavesListResponse> {
  const page     = Math.max(1, filters.page ?? 1);
  const offset   = (page - 1) * PAGE_SIZE;
  const sort     = filters.sort ?? 'newest';

  const orderBy = {
    newest:  's.created_at DESC',
    oldest:  's.created_at ASC',
    rating:  'avg_rating DESC NULLS LAST',
    views:   's.view_count DESC',
  }[sort];

  // Build a dynamic WHERE clause. We pass every filter as a separate param
  // so postgres can use prepared-statement caching.
  const rows = await db<(Save & { total: number })[]>`
    SELECT
      s.*,
      u.name  AS user_name,
      u.image AS user_image,
      ROUND(AVG(r.score)::numeric, 1)::float AS avg_rating,
      COUNT(DISTINCT r.user_id)::int          AS rating_count,
      COUNT(DISTINCT c.id)::int               AS comment_count,
      COUNT(*) OVER ()::int                   AS total
    FROM saves s
    LEFT JOIN users    u ON u.id = s.user_id
    LEFT JOIN ratings  r ON r.save_id = s.id
    LEFT JOIN comments c ON c.save_id = s.id
    WHERE TRUE
      ${filters.civilization ? db`AND s.civilization = ${filters.civilization}` : db``}
      ${filters.difficulty   ? db`AND s.difficulty   = ${filters.difficulty}`   : db``}
      ${filters.gameSpeed    ? db`AND s.game_speed   = ${filters.gameSpeed}`    : db``}
      ${filters.mapType      ? db`AND s.map_type     = ${filters.mapType}`      : db``}
      ${filters.aiCiv        ? db`AND s.ai_civs      @> ${[filters.aiCiv]}::jsonb` : db``}
      ${filters.search       ? db`AND (s.player_name ILIKE ${'%' + filters.search + '%'}
                                    OR s.filename    ILIKE ${'%' + filters.search + '%'})` : db``}
    GROUP BY s.id, u.name, u.image
    ORDER BY ${db.unsafe(orderBy)}
    LIMIT ${PAGE_SIZE}
    OFFSET ${offset}
  `;

  const total = rows[0]?.total ?? 0;
  return { saves: rows.map(parseArrays), total, page, pageSize: PAGE_SIZE };
}

export async function getSaveById(id: string): Promise<Save | null> {
  const rows = await db<Save[]>`
    SELECT
      s.*,
      u.name  AS user_name,
      u.image AS user_image,
      ROUND(AVG(r.score)::numeric, 1)::float AS avg_rating,
      COUNT(DISTINCT r.user_id)::int          AS rating_count,
      COUNT(DISTINCT c.id)::int               AS comment_count
    FROM saves s
    LEFT JOIN users    u ON u.id = s.user_id
    LEFT JOIN ratings  r ON r.save_id = s.id
    LEFT JOIN comments c ON c.save_id = s.id
    WHERE s.id = ${id}
    GROUP BY s.id, u.name, u.image
  `;
  return rows[0] ? parseArrays(rows[0]) : null;
}

export async function getSaveBySlug(slug: string): Promise<Save | null> {
  const rows = await db<Save[]>`
    SELECT
      s.*,
      u.name  AS user_name,
      u.image AS user_image,
      ROUND(AVG(r.score)::numeric, 1)::float AS avg_rating,
      COUNT(DISTINCT r.user_id)::int          AS rating_count,
      COUNT(DISTINCT c.id)::int               AS comment_count
    FROM saves s
    LEFT JOIN users    u ON u.id = s.user_id
    LEFT JOIN ratings  r ON r.save_id = s.id
    LEFT JOIN comments c ON c.save_id = s.id
    WHERE s.slug = ${slug}
    GROUP BY s.id, u.name, u.image
  `;
  return rows[0] ? parseArrays(rows[0]) : null;
}

export async function createSave(params: {
  userId: string;
  filename: string;
  fileUrl: string;
  fileSize: number;
  slug: string;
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
}): Promise<Save> {
  const rows = await db<Save[]>`
    INSERT INTO saves (
      user_id, filename, file_url, file_size, slug,
      version, build,
      player_name, civilization, leader,
      difficulty, game_speed, world_size, map_type, start_era, current_era,
      ai_civs, city_states, game_options, dlc
    ) VALUES (
      ${params.userId}, ${params.filename}, ${params.fileUrl}, ${params.fileSize}, ${params.slug},
      ${params.version}, ${params.build},
      ${params.playerName}, ${params.civilization}, ${params.leader},
      ${params.difficulty}, ${params.gameSpeed}, ${params.worldSize}, ${params.mapType},
      ${params.startEra}, ${params.currentEra},
      ${JSON.stringify(params.aiCivs)}, ${JSON.stringify(params.cityStates)},
      ${JSON.stringify(params.gameOptions)}, ${JSON.stringify(params.dlc)}
    )
    RETURNING *
  `;
  return parseArrays(rows[0]);
}

export async function incrementViewCount(id: string): Promise<void> {
  await db`UPDATE saves SET view_count = view_count + 1 WHERE id = ${id}`;
}

export async function deleteSave(id: string, userId: string): Promise<boolean> {
  const result = await db`
    DELETE FROM saves WHERE id = ${id} AND user_id = ${userId}
    RETURNING id
  `;
  return result.length > 0;
}

// ─── Comments ─────────────────────────────────────────────────────────────────

export async function getComments(saveId: string): Promise<Comment[]> {
  return db<Comment[]>`
    SELECT c.*, u.name AS user_name, u.image AS user_image
    FROM comments c
    JOIN users u ON u.id = c.user_id
    WHERE c.save_id = ${saveId}
    ORDER BY c.created_at ASC
  `;
}

export async function createComment(params: {
  saveId: string;
  userId: string;
  body: string;
}): Promise<Comment> {
  const rows = await db<Comment[]>`
    INSERT INTO comments (save_id, user_id, body)
    VALUES (${params.saveId}, ${params.userId}, ${params.body})
    RETURNING *
  `;
  // Fetch with joined user info
  const full = await db<Comment[]>`
    SELECT c.*, u.name AS user_name, u.image AS user_image
    FROM comments c JOIN users u ON u.id = c.user_id
    WHERE c.id = ${rows[0].id}
  `;
  return full[0];
}

export async function deleteComment(id: string, userId: string): Promise<boolean> {
  const result = await db`
    DELETE FROM comments WHERE id = ${id} AND user_id = ${userId}
    RETURNING id
  `;
  return result.length > 0;
}

// ─── Ratings ──────────────────────────────────────────────────────────────────

export async function upsertRating(params: {
  saveId: string;
  userId: string;
  score: number;
}): Promise<{ avgRating: number; ratingCount: number }> {
  await db`
    INSERT INTO ratings (save_id, user_id, score)
    VALUES (${params.saveId}, ${params.userId}, ${params.score})
    ON CONFLICT (save_id, user_id) DO UPDATE SET score = EXCLUDED.score
  `;
  const rows = await db<{ avgRating: number; ratingCount: number }[]>`
    SELECT
      ROUND(AVG(score)::numeric, 1)::float AS avg_rating,
      COUNT(*)::int                         AS rating_count
    FROM ratings WHERE save_id = ${params.saveId}
  `;
  return rows[0];
}

export async function getUserRating(saveId: string, userId: string): Promise<number | null> {
  const rows = await db<{ score: number }[]>`
    SELECT score FROM ratings WHERE save_id = ${saveId} AND user_id = ${userId}
  `;
  return rows[0]?.score ?? null;
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function upsertUser(params: {
  email: string;
  name: string | null;
  image: string | null;
  provider: string;
  providerAccountId: string;
}): Promise<{ id: string }> {
  const rows = await db<{ id: string }[]>`
    INSERT INTO users (email, name, image)
    VALUES (${params.email}, ${params.name}, ${params.image})
    ON CONFLICT (email) DO UPDATE SET
      name  = EXCLUDED.name,
      image = EXCLUDED.image
    RETURNING id
  `;
  const userId = rows[0].id;

  await db`
    INSERT INTO accounts (user_id, type, provider, provider_account_id)
    VALUES (${userId}, 'oauth', ${params.provider}, ${params.providerAccountId})
    ON CONFLICT (provider, provider_account_id) DO NOTHING
  `;

  return { id: userId };
}

// ─── Slug generation ──────────────────────────────────────────────────────────

/**
 * Generate a URL-safe slug from save metadata.
 * e.g. "inca-pachacuti-deity-pangaea-nahar-a3f2"
 */
export function generateSlug(params: {
  civilization: string;
  leader: string;
  difficulty: string;
  mapType: string;
  playerName?: string | null;
}): string {
  const parts = [
    params.civilization.replace(/^CIVILIZATION_/, '').toLowerCase(),
    params.leader.replace(/^LEADER_/, '').toLowerCase().replace(/_/g, '-'),
    params.difficulty.replace(/^HANDICAP_/, '').toLowerCase(),
    params.mapType.toLowerCase(),
  ];
  if (params.playerName) parts.push(params.playerName.toLowerCase().replace(/[^a-z0-9]/g, '-'));
  // Append 4 random hex chars to prevent collisions
  parts.push(Math.random().toString(16).slice(2, 6));
  return parts.join('-').replace(/-+/g, '-').slice(0, 100);
}
