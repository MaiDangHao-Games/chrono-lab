-- Chrono Lab: Kẻ Du Hành Thời Gian — Cloudflare D1 Database Schema

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  avatar TEXT NOT NULL DEFAULT 'scientist',
  role TEXT NOT NULL DEFAULT 'player', -- 'player' | 'admin'
  banned INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS level_progress (
  user_id TEXT NOT NULL,
  level_id TEXT NOT NULL,
  zone_id TEXT NOT NULL,
  stars INTEGER NOT NULL DEFAULT 0,
  best_time_sec REAL NOT NULL,
  min_clones INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, level_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS run_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  level_id TEXT NOT NULL,
  level_code TEXT NOT NULL,
  level_name TEXT NOT NULL,
  zone_id TEXT NOT NULL,
  stars INTEGER NOT NULL,
  clones_used INTEGER NOT NULL,
  time_sec REAL NOT NULL,
  core_wrong_attempts INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS leaderboard (
  user_id TEXT NOT NULL,
  zone_id TEXT NOT NULL, -- 'all' | 'mechanics' | 'optics' | 'quantum'
  username TEXT NOT NULL,
  total_stars INTEGER NOT NULL DEFAULT 0,
  total_clones INTEGER NOT NULL DEFAULT 0,
  total_time_sec REAL NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, zone_id)
);

CREATE TABLE IF NOT EXISTS challenge_rooms (
  code TEXT PRIMARY KEY, -- 6 uppercase alphanumeric chars
  host_user_id TEXT NOT NULL,
  host_name TEXT NOT NULL,
  level_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open', -- 'open' | 'finished'
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS challenge_participants (
  room_code TEXT NOT NULL,
  user_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  finished INTEGER NOT NULL DEFAULT 0,
  time_sec REAL,
  clones_used INTEGER,
  stars INTEGER,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (room_code, user_id),
  FOREIGN KEY (room_code) REFERENCES challenge_rooms(code) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS core_questions (
  id TEXT PRIMARY KEY,
  level_id TEXT NOT NULL,
  topic TEXT NOT NULL, -- 'mechanics' | 'optics' | 'math'
  prompt TEXT NOT NULL,
  formula_hint TEXT NOT NULL,
  options_json TEXT NOT NULL,
  correct_index INTEGER NOT NULL,
  explanation TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_progress_zone ON level_progress(zone_id, stars DESC);
CREATE INDEX IF NOT EXISTS idx_history_user ON run_history(user_id, completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_questions_level ON core_questions(level_id);
