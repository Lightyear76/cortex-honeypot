// Konsistente Kopie ohne volle IPs, damit Backups die Loeschfrist nicht umgehen
import { rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { openDb } from './db.js';
const DIR = process.env.DATA_DIR ?? './data', out = `${DIR}/backup.db`;
rmSync(out, { force: true });
openDb(`${DIR}/hits.db`).exec(`VACUUM INTO '${out}'`);
const copy = new DatabaseSync(out);
copy.exec('UPDATE hits SET ip=NULL; VACUUM');
copy.close();
