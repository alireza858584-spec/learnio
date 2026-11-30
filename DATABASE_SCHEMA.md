# SQLite schema

Existing tables are preserved: users, courses, lessons, exercises, exercise_test_cases, exercise_submissions, user_exercise_progress, user_exercise_drafts, course_enrollments, user_lesson_progress and ai_chat_messages. Foreign keys and WAL mode remain enabled.

`src/database/migrations.js` applies ordered transactional migrations recorded in `schema_migrations`. V1 adds account status, email verification, sessions, account tokens, audit events, AI usage, XP ledger, classrooms, memberships, assignments, feedback, notifications and course owners. Existing XP is preserved as an opening ledger balance; level is recalculated as 1 + floor(XP/1000). V2 adds exercise activity types, private question answers, separate classroom assignment submissions and entitlements. V3 marks infrastructure failures so a failed service request does not consume a graded attempt. Existing submissions remain in history. Back up before startup; migrations are forward-only. Existing seeded course lessons are not overwritten. Full course sections, exams, persisted achievements and challenge schema are not implemented.

V4 adds non-unique lookup indexes and insert/update triggers for classroom names (per instructor), assignment titles (per classroom), and activity titles (per course). Titles compare after trimming ordinary spaces and ASCII case folding. Legacy duplicates and related data remain intact; new duplicate titles are rejected. No automatic cleanup or merge is performed.

### Migration 5
`user_achievements(user_id, achievement_id, unlocked_at)` uses a composite primary key and cascading user foreign key. Unlocks are idempotent. Existing progress and entitlements remain unchanged.
