CREATE TABLE families (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  has_kids INTEGER,
  is_renting INTEGER,
  created_at INTEGER NOT NULL
);
CREATE TABLE members (
  id TEXT PRIMARY KEY,
  family_id TEXT NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  employment TEXT CHECK (employment IN ('employed','self','both','none')),
  works_in_gazit INTEGER NOT NULL DEFAULT 0,
  gets_benefits INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  UNIQUE (family_id, name)
);
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE task_states (
  family_id TEXT NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  task_key TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','waiting','done','na')),
  docs_ready TEXT NOT NULL DEFAULT '[]',
  note TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (family_id, task_key, subject)
);
CREATE TABLE join_attempts (ip_hash TEXT NOT NULL, attempted_at INTEGER NOT NULL);
CREATE INDEX idx_attempts ON join_attempts (ip_hash, attempted_at);
CREATE INDEX idx_members_family ON members (family_id);
CREATE INDEX idx_sessions_member ON sessions (member_id);
-- שורה אחת עם אנשי הקשר והקישורים, מוזנת על ידי npm run seed
CREATE TABLE directory (id INTEGER PRIMARY KEY CHECK (id = 1), json TEXT NOT NULL);
