const Database = require('better-sqlite3');

// Shared SQLite schema. New tables are created when an existing database is opened.
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('parent', 'specialist', 'child'))
  );

  CREATE TABLE IF NOT EXISTS child_profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    parent_user_id INTEGER NOT NULL REFERENCES users(id),
    child_user_id INTEGER NOT NULL UNIQUE REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS specialist_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER NOT NULL REFERENCES child_profiles(id),
    specialist_user_id INTEGER NOT NULL REFERENCES users(id),
    specialist_type TEXT NOT NULL,
    UNIQUE (child_id, specialist_user_id)
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER NOT NULL REFERENCES child_profiles(id),
    created_by_user_id INTEGER NOT NULL REFERENCES users(id),
    title TEXT NOT NULL,
    starts_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER NOT NULL REFERENCES child_profiles(id),
    assigned_by_user_id INTEGER NOT NULL REFERENCES users(id),
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    development_area TEXT NOT NULL,
    due_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
    completed_at TEXT
  );

  CREATE TABLE IF NOT EXISTS observations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER NOT NULL REFERENCES child_profiles(id),
    author_user_id INTEGER NOT NULL REFERENCES users(id),
    observed_on TEXT NOT NULL,
    text TEXT NOT NULL,
    edited_at TEXT
  );

  CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER NOT NULL REFERENCES child_profiles(id),
    uploaded_by_user_id INTEGER NOT NULL REFERENCES users(id),
    file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    contents BLOB NOT NULL,
    uploaded_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS ai_summaries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER NOT NULL REFERENCES child_profiles(id),
    requested_by_user_id INTEGER NOT NULL REFERENCES users(id),
    reader_role TEXT NOT NULL,
    week_start TEXT NOT NULL,
    summary_text TEXT NOT NULL,
    source_refs_json TEXT NOT NULL,
    provider TEXT NOT NULL,
    feedback TEXT CHECK (feedback IN ('helpful', 'incorrect')),
    created_at TEXT NOT NULL
  );
`;

function createSchema(db) {
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  return db;
}

// Opens a SQLite database and creates the tables. ':memory:' is used in tests, a file in development.
function openDatabase(file = process.env.DB_FILE || 'synora.db') {
  return createSchema(new Database(file));
}

module.exports = { openDatabase, createSchema };
