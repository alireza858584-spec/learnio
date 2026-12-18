'use strict';
// Child-process harness for SQL exercises. Each test runs in a fresh in-memory database.
const Database = require('better-sqlite3');
const MARKER = '__LEARNIO_SQL_RESULT__';

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => { input += chunk; });
process.stdin.on('end', () => {
    let payload;
    try {
        payload = JSON.parse(input);
    } catch {
        process.stdout.write(MARKER + JSON.stringify({ ok: false, error: 'Invalid runner input.' }));
        return;
    }
    const { query, tests } = payload;
    const results = [];
    for (const setup of tests) {
        const item = { ok: false, timed_out: false, result: null, stdout: '', stderr: '' };
        let db;
        try {
            db = new Database(':memory:');
            db.pragma('foreign_keys = ON');
            for (const statement of Array.isArray(setup) ? setup : []) {
                db.exec(String(statement));
            }
            const statement = db.prepare(query);
            if (!statement.reader) throw new Error('Only read-only SELECT queries are allowed.');
            const columns = statement.columns().map(column => column.name);
            const rows = statement.all().slice(0, 1000);
            item.result = rows.map(row => columns.map(name => row[name]));
            item.ok = true;
        } catch (error) {
            item.stderr = String(error && error.message || error).slice(0, 2000);
        } finally {
            try { if (db) db.close(); } catch { /* ignore */ }
        }
        results.push(item);
    }
    process.stdout.write(MARKER + JSON.stringify({ ok: true, results }));
});
