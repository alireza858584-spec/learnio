// Create a consistent SQLite backup of the live database before a migration.
const Database = require('better-sqlite3');
const fs = require('node:fs');
const path = require('node:path');
const source = path.resolve(process.env.DATABASE_PATH || './data/learnio.db');
const dir = path.resolve('./backups');
fs.mkdirSync(dir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const target = path.join(dir, (process.argv[2] || 'backup') + '-' + stamp + '.db');
const db = new Database(source, { readonly: true });
db.backup(target).then(() => {
    console.log(JSON.stringify({ source, target, bytes: fs.statSync(target).size }));
    db.close();
}).catch(error => { console.error(error.message); db.close(); process.exit(1); });
