// SQLite database (Node's built-in node:sqlite, no native modules to compile).
// Holds sessions, the encrypted YouTube tokens, pending OAuth states and a
// usage log. The user's projects live on the phone.
import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const MIGRATIONS = [
  `CREATE TABLE sessions (
     id TEXT PRIMARY KEY,
     token_hash TEXT NOT NULL UNIQUE,
     device_name TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     last_used_at INTEGER NOT NULL
   );
   CREATE TABLE oauth_states (
     state TEXT PRIMARY KEY,
     session_id TEXT NOT NULL,
     code_verifier TEXT NOT NULL,
     scopes TEXT NOT NULL,
     created_at INTEGER NOT NULL
   );
   CREATE TABLE google_tokens (
     id INTEGER PRIMARY KEY CHECK (id = 1),
     encrypted_refresh_token TEXT,
     encrypted_access_token TEXT,
     access_expires_at INTEGER,
     scopes TEXT NOT NULL,
     channel_id TEXT,
     channel_title TEXT,
     connected_at INTEGER NOT NULL
   );
   CREATE TABLE usage_log (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     ts INTEGER NOT NULL,
     provider TEXT NOT NULL,
     kind TEXT NOT NULL,
     model TEXT,
     input_tokens INTEGER DEFAULT 0,
     output_tokens INTEGER DEFAULT 0,
     units INTEGER DEFAULT 0,
     ok INTEGER NOT NULL,
     error_code TEXT
   );
   CREATE INDEX usage_ts ON usage_log(ts);`,
  // Signed-out sessions are kept (marked revoked) so their signed tokens stay refused.
  `ALTER TABLE sessions ADD COLUMN revoked_at INTEGER;`,
];

export function openDatabase(dataDir, fileName = "creatorteam.db") {
  const db = new DatabaseSync(fileName === ":memory:" ? ":memory:" : path.join(dataDir, fileName));
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  db.exec("CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)");
  const row = db.prepare("SELECT version FROM schema_version").get();
  let version = row ? row.version : 0;
  if (!row) db.prepare("INSERT INTO schema_version (version) VALUES (0)").run();
  while (version < MIGRATIONS.length) {
    db.exec("BEGIN");
    try {
      db.exec(MIGRATIONS[version]);
      version++;
      db.prepare("UPDATE schema_version SET version = ?").run(version);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  return db;
}

export function logUsage(db, entry) {
  db.prepare(
    `INSERT INTO usage_log (ts, provider, kind, model, input_tokens, output_tokens, units, ok, error_code)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    Date.now(),
    entry.provider,
    entry.kind,
    entry.model ?? null,
    entry.inputTokens ?? 0,
    entry.outputTokens ?? 0,
    entry.units ?? 0,
    entry.ok ? 1 : 0,
    entry.errorCode ?? null,
  );
}
