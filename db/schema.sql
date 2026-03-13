-- ─────────────────────────────────────────────────────────────────────────────
-- db/schema.sql
-- Run via: node -r dotenv/config db/migrate.mjs
-- or paste into psql directly.
-- ─────────────────────────────────────────────────────────────────────────────

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Users (managed by Auth.js adapter, extended here) ────────────────────────

CREATE TABLE IF NOT EXISTS users (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name           text,
  email          text UNIQUE,
  email_verified timestamptz,
  image          text,
  created_at     timestamptz NOT NULL DEFAULT now()
);

-- Auth.js required tables
CREATE TABLE IF NOT EXISTS accounts (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type                text NOT NULL,
  provider            text NOT NULL,
  provider_account_id text NOT NULL,
  refresh_token       text,
  access_token        text,
  expires_at          bigint,
  token_type          text,
  scope               text,
  id_token            text,
  session_state       text,
  UNIQUE (provider, provider_account_id)
);

CREATE TABLE IF NOT EXISTS sessions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token text NOT NULL UNIQUE,
  user_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires       timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS verification_tokens (
  identifier text NOT NULL,
  token      text NOT NULL UNIQUE,
  expires    timestamptz NOT NULL,
  PRIMARY KEY (identifier, token)
);

-- ── Saves ─────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS saves (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid REFERENCES users(id) ON DELETE SET NULL,

  -- File
  filename     text NOT NULL,
  file_url     text NOT NULL,          -- R2/S3 object key
  file_size    bigint,

  -- Header fields (parsed client-side, validated server-side)
  version      text,
  build        text,

  -- Player
  player_name  text,
  civilization text,                   -- e.g. 'CIVILIZATION_INCA'
  leader       text,                   -- e.g. 'LEADER_PACHACUTI'

  -- Settings
  difficulty   text,                   -- e.g. 'HANDICAP_DEITY'
  game_speed   text,
  world_size   text,
  map_type     text,
  start_era    text,
  current_era  text,

  -- Lists (jsonb arrays of key strings)
  ai_civs      jsonb NOT NULL DEFAULT '[]',
  city_states  jsonb NOT NULL DEFAULT '[]',
  game_options jsonb NOT NULL DEFAULT '[]',
  dlc          jsonb NOT NULL DEFAULT '[]',

  -- Engagement
  view_count   integer NOT NULL DEFAULT 0,

  -- Slug for human-readable URLs
  slug         text UNIQUE,

  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

-- Indexes for common filter / sort axes
CREATE INDEX IF NOT EXISTS saves_user_id       ON saves (user_id);
CREATE INDEX IF NOT EXISTS saves_civilization  ON saves (civilization);
CREATE INDEX IF NOT EXISTS saves_difficulty    ON saves (difficulty);
CREATE INDEX IF NOT EXISTS saves_game_speed    ON saves (game_speed);
CREATE INDEX IF NOT EXISTS saves_map_type      ON saves (map_type);
CREATE INDEX IF NOT EXISTS saves_created_at    ON saves (created_at DESC);
CREATE INDEX IF NOT EXISTS saves_ai_civs_gin   ON saves USING GIN (ai_civs);
CREATE INDEX IF NOT EXISTS saves_options_gin   ON saves USING GIN (game_options);

-- ── Comments ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS comments (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  save_id    uuid NOT NULL REFERENCES saves(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body       text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS comments_save_id ON comments (save_id, created_at DESC);

-- ── Ratings ───────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS ratings (
  save_id    uuid NOT NULL REFERENCES saves(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  score      smallint NOT NULL CHECK (score BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (save_id, user_id)     -- one rating per user per save
);

CREATE INDEX IF NOT EXISTS ratings_save_id ON ratings (save_id);

-- ── Helper: auto-update updated_at ───────────────────────────────────────────

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER saves_updated_at
  BEFORE UPDATE ON saves FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE OR REPLACE TRIGGER comments_updated_at
  BEFORE UPDATE ON comments FOR EACH ROW EXECUTE FUNCTION set_updated_at();
