// Creates or refreshes the sample Admin and Tutor accounts for local demos.
// Run explicitly: node scripts/seed-demo-accounts.js
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { randomUUID } = require('node:crypto');
const db = require('../src/database');

const accounts = [
    { name: 'Learnio Admin', email: 'admin@learnio.demo', password: process.env.DEMO_ADMIN_PASSWORD || 'Admin@Learnio2026', role: 'admin' },
    { name: 'Learnio Tutor', email: 'tutor@learnio.demo', password: process.env.DEMO_TUTOR_PASSWORD || 'Tutor@Learnio2026', role: 'instructor' }
];

(async () => {
    try {
        for (const account of accounts) {
            const email = account.email.toLowerCase();
            const hash = await bcrypt.hash(account.password, 12);
            const existing = db.prepare('SELECT id FROM users WHERE email=?').get(email);
            if (existing) {
                db.prepare("UPDATE users SET name=?, password_hash=?, role=?, account_status='active', email_verified_at=COALESCE(email_verified_at,CURRENT_TIMESTAMP) WHERE id=?")
                    .run(account.name, hash, account.role, existing.id);
                db.prepare('DELETE FROM sessions WHERE user_id=?').run(existing.id);
            } else {
                db.prepare("INSERT INTO users(id,name,email,password_hash,role,account_status,email_verified_at) VALUES (?,?,?,?,?,'active',CURRENT_TIMESTAMP)")
                    .run(randomUUID(), account.name, email, hash, account.role);
            }
            console.log(`${account.role}: ${email} / ${account.password}`);
        }
    } finally {
        db.close();
    }
})().catch(error => {
    console.error(error.message);
    process.exit(1);
});
