// Forward-only, transactional schema upgrades. Never drop learner data.
const migrations = [
    { version: 1, up(db) {
        db.exec(`
            ALTER TABLE users ADD COLUMN account_status TEXT NOT NULL DEFAULT 'active' CHECK(account_status IN ('active','disabled'));
            ALTER TABLE users ADD COLUMN email_verified_at TEXT;
            CREATE TABLE sessions (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
            CREATE INDEX sessions_user ON sessions(user_id);
            CREATE TABLE account_tokens (hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,purpose TEXT NOT NULL CHECK(purpose IN ('verify','reset')),expires_at INTEGER NOT NULL);
            CREATE TABLE audit_events (id INTEGER PRIMARY KEY, actor_id TEXT REFERENCES users(id) ON DELETE SET NULL, action TEXT NOT NULL, target_id TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
            CREATE TABLE ai_usage (id INTEGER PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, model TEXT NOT NULL, prompt_tokens INTEGER NOT NULL, completion_tokens INTEGER NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
            CREATE INDEX ai_usage_user_date ON ai_usage(user_id,created_at);
            CREATE TABLE xp_ledger (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, source_key TEXT NOT NULL, amount INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,source_key));
            INSERT INTO xp_ledger(user_id,source_key,amount) SELECT id,'opening-balance',xp FROM users WHERE xp<>0;
            UPDATE users SET level=1+CAST(xp/1000 AS INTEGER);
            CREATE TABLE classrooms (id TEXT PRIMARY KEY, instructor_id TEXT NOT NULL REFERENCES users(id), title TEXT NOT NULL, join_code TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
            CREATE TABLE classroom_members (classroom_id TEXT NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE, student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(classroom_id,student_id));
            CREATE TABLE assignments (id TEXT PRIMARY KEY, classroom_id TEXT NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE, exercise_id TEXT NOT NULL REFERENCES exercises(id), title TEXT NOT NULL, due_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
            CREATE TABLE assignment_reviews (assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE, student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, feedback TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(assignment_id,student_id));
            CREATE TABLE notifications (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, message TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,read_at TEXT);
            CREATE INDEX notifications_user ON notifications(user_id,created_at);
            CREATE TABLE course_owners (course_id TEXT PRIMARY KEY REFERENCES courses(id) ON DELETE CASCADE, owner_id TEXT NOT NULL REFERENCES users(id));
        `);
    } },
    {version:2,up(db){db.exec(`
        ALTER TABLE exercises ADD COLUMN activity_type TEXT NOT NULL DEFAULT 'code' CHECK(activity_type IN ('code','project','choice','output'));
        CREATE TABLE exercise_questions(exercise_id TEXT PRIMARY KEY REFERENCES exercises(id) ON DELETE CASCADE, options_json TEXT NOT NULL, answer_json TEXT NOT NULL);
        CREATE TABLE assignment_submissions(id TEXT PRIMARY KEY, assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE, student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, source_code TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('running','passed','failed','error','timeout')),score INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
        CREATE INDEX assignment_submissions_lookup ON assignment_submissions(assignment_id,student_id,created_at);
        CREATE TABLE entitlements(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, feature TEXT NOT NULL, expires_at INTEGER NOT NULL, PRIMARY KEY(user_id,feature));
    `);}},
    {version:3,up(db){db.exec(`
        ALTER TABLE exercise_submissions ADD COLUMN infrastructure_error INTEGER NOT NULL DEFAULT 0 CHECK(infrastructure_error IN (0,1));
        ALTER TABLE assignment_submissions ADD COLUMN infrastructure_error INTEGER NOT NULL DEFAULT 0 CHECK(infrastructure_error IN (0,1));
    `);}},
    {version:4,up(db){
        // Preserve historical duplicates and all related submissions. Reject new duplicates.
        for (const [table, scope, label] of [
            ['classrooms','instructor_id','classroom'],
            ['assignments','classroom_id','assignment'],
            ['exercises','course_id','activity']
        ]) {
            db.exec(`
                CREATE INDEX ${table}_title_scope ON ${table}(${scope}, lower(trim(title)));
                CREATE TRIGGER ${table}_title_insert BEFORE INSERT ON ${table}
                WHEN NOT EXISTS (SELECT 1 FROM ${table} WHERE id=NEW.id)
                  AND EXISTS (SELECT 1 FROM ${table} WHERE ${scope}=NEW.${scope} AND lower(trim(title))=lower(trim(NEW.title)))
                BEGIN SELECT RAISE(ABORT, 'learnio_duplicate_${label}'); END;
                CREATE TRIGGER ${table}_title_update BEFORE UPDATE OF title,${scope} ON ${table}
                WHEN (OLD.${scope}<>NEW.${scope} OR lower(trim(OLD.title))<>lower(trim(NEW.title)))
                  AND EXISTS (SELECT 1 FROM ${table} WHERE id<>OLD.id AND ${scope}=NEW.${scope} AND lower(trim(title))=lower(trim(NEW.title)))
                BEGIN SELECT RAISE(ABORT, 'learnio_duplicate_${label}'); END;
            `);
        }
    }},
    {version:5,up(db){db.exec(`
        CREATE TABLE user_achievements (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, achievement_id TEXT NOT NULL, unlocked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,achievement_id));
    `);}},
    {version:6,up(db){db.exec(`
        ALTER TABLE lessons ADD COLUMN title_fa TEXT NOT NULL DEFAULT '';
        ALTER TABLE lessons ADD COLUMN content_fa TEXT NOT NULL DEFAULT '';
        ALTER TABLE courses ADD COLUMN title_fa TEXT NOT NULL DEFAULT '';
        ALTER TABLE courses ADD COLUMN description_fa TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN active_theme TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN active_title TEXT NOT NULL DEFAULT '';
        CREATE TABLE user_rewards (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, reward_id TEXT NOT NULL, redeemed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,reward_id));
    `);}},
    {version:7,up(db){db.exec(`
        CREATE TABLE subscription_requests (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')), price_toman INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, resolved_at TEXT, resolved_by TEXT REFERENCES users(id) ON DELETE SET NULL);
        CREATE INDEX subscription_requests_user ON subscription_requests(user_id, created_at);
    `);}},
    {version:8,up(db){db.exec(`
        CREATE TABLE tutor_requests (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')), price_toman INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, resolved_at TEXT, resolved_by TEXT REFERENCES users(id) ON DELETE SET NULL);
        CREATE INDEX tutor_requests_user ON tutor_requests(user_id, created_at);
        CREATE TABLE user_gifts (id TEXT PRIMARY KEY, gift_id TEXT NOT NULL, sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, message TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
        CREATE INDEX user_gifts_recipient ON user_gifts(recipient_id, created_at);
        CREATE TABLE project_unlocks (exercise_id TEXT PRIMARY KEY REFERENCES exercises(id) ON DELETE CASCADE, lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE);
    `);}},
    {version:9,up(db){db.exec(`
        CREATE TABLE profile_gifts (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, gift_entry_id TEXT NOT NULL REFERENCES user_gifts(id) ON DELETE CASCADE, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,gift_entry_id));
    `);}},
    {version:10,up(db){
        // Lifetime XP drives the level (spending XP never lowers it); each level-up grants a timed XP boost.
        db.exec(`
            ALTER TABLE users ADD COLUMN lifetime_xp INTEGER NOT NULL DEFAULT 0;
            CREATE TABLE verification_codes (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, code_hash TEXT NOT NULL, expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, sent_at INTEGER NOT NULL);
            CREATE TABLE xp_boosts (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, level INTEGER NOT NULL, multiplier INTEGER NOT NULL, hours INTEGER NOT NULL, starts_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
            CREATE INDEX xp_boosts_user ON xp_boosts(user_id, expires_at);
        `);
        db.prepare(`UPDATE users SET lifetime_xp = MAX(xp, COALESCE((SELECT SUM(amount) FROM xp_ledger WHERE user_id=users.id AND amount>0),0))`).run();
        const update = db.prepare('UPDATE users SET level=? WHERE id=?');
        for (const row of db.prepare('SELECT id, lifetime_xp FROM users').all()) {
            const x = Math.max(0, Number(row.lifetime_xp) || 0);
            update.run(Math.max(1, Math.floor((1 + Math.sqrt(1 + (8 * x) / 300)) / 2)), row.id);
        }
    }},
    {version:11,up(db){db.exec(`
        CREATE TABLE friendships (
            id TEXT PRIMARY KEY,
            requester_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            addressee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','blocked')),
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(requester_id, addressee_id)
        );
        CREATE INDEX friendships_requester ON friendships(requester_id, status);
        CREATE INDEX friendships_addressee ON friendships(addressee_id, status);
    `);}},
    {version:12,up(db){db.exec(`
        CREATE TABLE support_tickets (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            subject TEXT NOT NULL,
            category TEXT NOT NULL DEFAULT 'general' CHECK(category IN ('general','premium','tutor','technical')),
            message TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed')),
            admin_reply TEXT,
            replied_at TEXT,
            replied_by TEXT REFERENCES users(id) ON DELETE SET NULL,
            action_taken TEXT NOT NULL DEFAULT 'none' CHECK(action_taken IN ('none','premium','tutor')),
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX support_tickets_user ON support_tickets(user_id, created_at);
        CREATE INDEX support_tickets_status ON support_tickets(status, created_at);
    `);}},
    {version:13,up(db){db.exec(`
        ALTER TABLE support_tickets ADD COLUMN receipt_name TEXT;
        ALTER TABLE support_tickets ADD COLUMN receipt_data TEXT;
    `);}},
    {version:14,up(db){db.exec(`
        ALTER TABLE subscription_requests ADD COLUMN days INTEGER NOT NULL DEFAULT 30;
    `);}}
];
function migrate(db) {
    db.exec('CREATE TABLE IF NOT EXISTS schema_migrations(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)');
    const applied = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all().map(r=>r.version);
    if (applied.some((v,i)=>v!==i+1 || !migrations.some(m=>m.version===v))) throw new Error('Unknown or inconsistent migration history');
    for (const migration of migrations) {
        if (!applied.includes(migration.version)) db.transaction(()=>{
            migration.up(db);
            db.prepare('INSERT INTO schema_migrations(version) VALUES (?)').run(migration.version);
        }).immediate();
    }
}
module.exports={migrate};
