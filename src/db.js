import { DatabaseSync } from 'node:sqlite';

export function openDb(file, { readOnly = false } = {}) {
  const db = new DatabaseSync(file, { readOnly });
  db.exec('PRAGMA busy_timeout = 5000');
  if (!readOnly) {
    db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS hits (
        id INTEGER PRIMARY KEY,
        ts INTEGER NOT NULL,
        ip TEXT,                 -- volle IP, wird nach RETENTION_DAYS geleert
        net TEXT NOT NULL,       -- gekuerzt (/24 bzw. /48)
        country TEXT, asn INTEGER, org TEXT,
        method TEXT, path TEXT,
        held_ms INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS hits_ts ON hits(ts);
      CREATE TABLE IF NOT EXISTS held (id INTEGER PRIMARY KEY, since INTEGER NOT NULL);
    `);
    // bestehende Datenbanken nachruesten
    if (!db.prepare('PRAGMA table_info(hits)').all().some(c => c.name === 'scanner')) db.exec('ALTER TABLE hits ADD COLUMN scanner TEXT');
    if (!db.prepare('PRAGMA table_info(hits)').all().some(c => c.name === 'tool')) db.exec('ALTER TABLE hits ADD COLUMN tool TEXT');
    db.exec('CREATE INDEX IF NOT EXISTS hits_net ON hits(net)');
  }
  return db;
}
