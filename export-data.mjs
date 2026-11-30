import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';

const dbPath = path.resolve('data/locogro.db');
const exportDir = path.resolve('exports');

if (!fs.existsSync(exportDir)) {
  fs.mkdirSync(exportDir, { recursive: true });
}

const db = new DatabaseSync(dbPath);

// Checkpoint WAL into main DB file
try {
  db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  console.log('WAL checkpointed successfully into locogro.db');
} catch (e) {
  console.warn('Checkpoint notice:', e.message);
}

// Copy self-contained SQLite DB to exports folder
fs.copyFileSync(dbPath, path.join(exportDir, 'locogro_database_backup.db'));

// Tables to export
const tables = ['customers', 'orders', 'udhaar_transactions', 'products', 'shopkeepers'];

function toCsv(rows) {
  if (!rows || rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const csvLines = [headers.join(',')];

  for (const row of rows) {
    const line = headers.map(h => {
      let val = row[h];
      if (val === null || val === undefined) return '""';
      if (typeof val === 'object') val = JSON.stringify(val);
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    }).join(',');
    csvLines.push(line);
  }
  return csvLines.join('\n');
}

const summary = {};

for (const tbl of tables) {
  try {
    const rows = db.prepare(`SELECT * FROM ${tbl}`).all();
    summary[tbl] = rows.length;

    // Export JSON
    fs.writeFileSync(path.join(exportDir, `${tbl}.json`), JSON.stringify(rows, null, 2), 'utf-8');

    // Export CSV
    fs.writeFileSync(path.join(exportDir, `${tbl}.csv`), toCsv(rows), 'utf-8');
  } catch (err) {
    console.error(`Error exporting ${tbl}:`, err.message);
  }
}

console.log('Export Complete! Summary of exported records:');
console.log(JSON.stringify(summary, null, 2));
console.log(`Files saved to: ${exportDir}`);
