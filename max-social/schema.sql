CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  page TEXT NOT NULL DEFAULT 'sea', -- sea (All About Sea) | gundam (Gundam Isle)
  status TEXT NOT NULL,            -- verifying | pending | held | scheduled | posted | skipped | failed
  template TEXT NOT NULL,
  title TEXT NOT NULL,
  caption TEXT NOT NULL,
  content TEXT NOT NULL,           -- full JSON
  hold_reasons TEXT,               -- JSON array
  slot_utc INTEGER,                -- unix seconds
  fb_post_id TEXT,
  image BLOB,
  error TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS source_checks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,
  fact_idx INTEGER NOT NULL,
  url TEXT NOT NULL,
  host TEXT NOT NULL,
  primary_src INTEGER NOT NULL,
  state TEXT NOT NULL,             -- todo | ok | fail
  note TEXT,
  matched INTEGER NOT NULL DEFAULT 0   -- how many must_appear strings were found
);
CREATE INDEX IF NOT EXISTS sc_state ON source_checks(state);
CREATE TABLE IF NOT EXISTS problems (
  key TEXT PRIMARY KEY, item TEXT NOT NULL, fix TEXT NOT NULL, since INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT);
