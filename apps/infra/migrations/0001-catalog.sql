CREATE TABLE IF NOT EXISTS squares (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  pool TEXT NOT NULL CHECK(pool IN ('local', 'scene', 'street', 'gear', 'theme')),
  tag TEXT NOT NULL,
  version INTEGER NOT NULL,
  UNIQUE(version, label)
);
CREATE INDEX IF NOT EXISTS squares_by_tag ON squares(version, tag, label);
