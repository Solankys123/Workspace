CREATE TABLE portfolios (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'public')),
  draft_json TEXT NOT NULL CHECK (json_valid(draft_json)),
  draft_assets TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(draft_assets)),
  draft_revision INTEGER NOT NULL DEFAULT 1 CHECK (draft_revision > 0),
  published_json TEXT CHECK (published_json IS NULL OR json_valid(published_json)),
  published_assets TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(published_assets)),
  published_revision INTEGER,
  state_version INTEGER NOT NULL DEFAULT 1 CHECK (state_version > 0),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  CHECK (visibility = 'private' OR published_json IS NOT NULL),
  CHECK ((published_json IS NULL) = (published_revision IS NULL))
);

CREATE TABLE owner_credentials (
  portfolio_id TEXT PRIMARY KEY REFERENCES portfolios(id) ON DELETE CASCADE,
  recovery_digest TEXT NOT NULL,
  generation INTEGER NOT NULL DEFAULT 1 CHECK (generation > 0)
);

CREATE TABLE owner_sessions (
  token_digest TEXT PRIMARY KEY,
  portfolio_id TEXT NOT NULL REFERENCES owner_credentials(portfolio_id) ON DELETE CASCADE,
  generation INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_by_owner ON owner_sessions(portfolio_id, expires_at);

CREATE TABLE assets (
  id TEXT PRIMARY KEY,
  portfolio_id TEXT NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  mime TEXT NOT NULL CHECK (mime = 'image/webp'),
  byte_count INTEGER NOT NULL CHECK (byte_count BETWEEN 1 AND 204800),
  width INTEGER NOT NULL CHECK (width BETWEEN 1 AND 1600),
  height INTEGER NOT NULL CHECK (height BETWEEN 1 AND 1600),
  body BLOB NOT NULL CHECK (length(body) = byte_count)
);
CREATE INDEX assets_by_owner ON assets(portfolio_id);

CREATE TABLE throttle_buckets (
  bucket TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL CHECK (attempts > 0),
  expires_at INTEGER NOT NULL
);
CREATE INDEX throttle_expiration ON throttle_buckets(expires_at);

CREATE TABLE local_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
