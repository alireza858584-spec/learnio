# Changelog

## Email verification code, lifetime-XP levels with boost rewards, logo, demo Admin/Tutor accounts (2026-12-18)
- Email verification now sends a 6-digit code to the account email (15-minute expiry, max 5 wrong attempts, hashed codes). Works through SMTP (nodemailer; e.g. Gmail App Password via `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`), Resend (`RESEND_API_KEY`) or the existing HTTPS webhook. In development/test without a mail provider the code is shown on screen and logged, so the flow is testable without keys. Production returns 503 until a provider is configured. New endpoints: `POST /api/auth/email/verify/request`, `POST /api/auth/email/verify/confirm-code`. Registration sends the first code automatically. Settings shows the code form and verified status.
- Level is now based on lifetime earned XP (level L starts at 300 × (L−1) × L / 2: L2 = 300, L3 = 900, L4 = 1800...), so spending XP on rewards/gifts never lowers it. Every level up grants a timed XP multiplier: L2 2× for 1 hour, L3 2× for 2 hours, L4 3× for 3 hours, L5 3× for 4 hours, L6 4× for 5 hours and up to 5× for 24 hours. Migration 10 adds `users.lifetime_xp`, `xp_boosts` and `verification_codes`. New endpoint `GET /api/platform/levels`. Exercise submit returns `xpAwarded`, `xpMultiplier`, `levelUp`, `levelReward`, `boost`, `levelProgress`. Rewards page lists level rewards; dashboard shows XP to next level or active boost.
- Profile removed from the sidebar (it stays on the top-bar 👤 icon).
- New gradient book-and-code logo `public/logo-mark.svg`, used in the sidebar, the sign-in screen and as the favicon.
- Sample accounts seeded with `node scripts/seed-demo-accounts.js`: Admin `admin@learnio.demo` / `Admin@Learnio2026`, Tutor `tutor@learnio.demo` / `Tutor@Learnio2026` (see `DEMO_ACCOUNTS.md`). Admin and Instructor panels reviewed and covered by API tests.
- Local `/api/auth` rate limit relaxed outside production (200 per 15 min instead of 20) so local demos on one IP are not blocked; production stays at 20. `npm test`: 30/30 pass. Browser visual verification was not performed.

## Hand-drawn gift art for every item, code practice for every lesson (2026-12-18)
- New `src/services/giftArt.js` draws every one of the 188 gifts as a detailed vector illustration of the real object (sword, mask, ship, food, creature, emblem, ...) with 122 drawing styles and a themed backdrop per franchise. The old emoji-in-a-circle art is gone. Gift cards use a larger 132x99 artwork area. Every gift now returns `bg` as well as `art`.
- Added `src/database/seedLessonCode.js`: 21 new write-and-run code exercises for all intermediate and advanced lessons that only had multiple-choice quizzes (Python Advanced, JavaScript Intermediate/Advanced, Java Intermediate/Advanced, SQL Intermediate/Advanced). Each exercise has a starter file, public and hidden tests, and XP reward.
- Lesson exercise list now includes `activity_type` and orders code/project exercises first, so the lesson reader opens the coding practice by default. Tabs show `Practice: ...` for code and `Quiz: ...` for quizzes.
- JavaScript runner now awaits async function results, so async exercises can be graded.
- Python runner falls back to the local Python interpreter when Docker is not running (each test case runs in its own process with a time limit and isolated mode). Java still needs a local JDK.
- Real database backed up to `backups/before-lesson-code-art-*.db` and seeded with the 21 new exercises on server start. `npm test`: 30/30 pass. Browser visual verification was not performed.

## Profile page, full gift catalog grouped by franchise, gifts in Rewards (2026-12-18)
- New Profile page (`#profile`, sidebar and top-bar 👤 icon) shows name, role, XP, active title, Tutor upgrade shortcut, owned titles with Equip/Unequip, a Gift showcase (up to 6 featured gifts) and the full gift collection with Show/Hide buttons. API: `GET /api/platform/profile`, `POST /api/platform/gifts/received/:id/feature`. Migration 9 adds `profile_gifts`.
- Rewards shop now includes a Gifts section with the learner gift collection and an Open gift shop button.
- Gift catalog expanded to the full 185-item list grouped by 37 franchises in three categories: Movies & TV (76 including 3 legacy bonus gifts), Video games (52), Anime & animation (60). Each gift has a category, franchise, exact name, description, emoji, animation, XP price and its own SVG art (legacy bonus gifts: Night King Crown, Golden Runes, Mimic Chest). Old ids `gift-golden-runes`, `gift-elden-ring` (now Erdtree) and `gift-one-ring` kept for existing data and tests.
- Gifts page now has category filter and search, and groups the shop by category and franchise. Send form is collapsed per card; `Buy for myself` stays one click.
- Real database backed up to `backups/before-profile-gifts-v9-*.db`, migrated to version 9. `npm test`: 30/30 pass. Browser visual verification was not performed.

## English Premium UI, topbar icons, Tutor upgrade, curated projects, advanced courses and animated gifts (2026-12-18)
- AI Tutor lock overlay, Premium page and the sidebar Premium item are in English again. Settings, Achievements, Rewards and Notifications moved from the sidebar to icon buttons in the top bar next to the role label.
- Tutor role upgrade: 50,000 toman request on the Premium page. A student sends a request, an administrator approves or rejects it in the Admin panel, and approval changes the role from `student` to `instructor`. Migration 8 adds `tutor_requests`. API: `GET /api/platform/tutor`, `POST /api/platform/tutor/request`, `GET /api/platform/admin/tutor-requests`, `POST /api/platform/admin/tutor-requests/:id/approve|reject`.
- Projects page now lists curated practical projects that unlock automatically after their prerequisite lesson is completed. Migration 8 adds `project_unlocks`. Five new projects (Python, JavaScript, SQL) were seeded with real tasks and hidden tests; teacher-authored projects are no longer listed there.
- New intermediate and advanced courses for Python, JavaScript, Java and SQL (7 courses, 21 lessons) with W3Schools-style study guides (objectives, concepts, worked example, expected output, common mistakes, practice) and a graded quiz per lesson. Examples and titles use themes from Game of Thrones, Star Wars, Elden Ring, Harry Potter and The Matrix.
- Rewards shop adds franchise titles (Warden of the North, Jedi Master, Elden Lord, Hogwarts Prefect) and themes (Winterfell, Tatooine, The Lands Between, Matrix) with previews.
- New Gifts page: 12 animated collectible gifts from films, series and games (Game of Thrones, Star Wars, Elden Ring, The Lord of the Rings, Harry Potter, Zelda). Learners spend XP to send a gift with an optional message to another learner by email; the gift appears in the recipient collection with a CSS animation. Migration 8 adds `user_gifts`. API: `GET /api/platform/gifts`, `POST /api/platform/gifts/:id/send`.
- Gifts can be bought for your own collection (`Buy for myself`) as well as sent to another learner.
- Every gift has its own SVG artwork that matches the item (throne, dragon egg, icy crown, lightsaber, Falcon, Grogu, shattered Elden Ring, golden runes, mimic chest, fiery One Ring, Sorting Hat, ocarina). The two rings now look different.
- Rewards shop is split into `Themes` and `Profile titles` groups.
- Dashboard `Continue learning` shows only enrolled courses that are not completed. When there are none, it shows: "You haven't started any lessons yet." The dashboard API adds an `enrolled` flag per course.
- Real database backed up to `backups/before-gifts-tutor-v8-*.db` and migrated to version 8 (12 courses, 44 lessons, 6 projects, integrity check ok). `npm test`: 30/30 pass. Browser visual verification was not performed.

## Theme previews, AI Tutor lock and Premium purchase page (2026-12-18)
- Rewards shop shows a color preview for each theme and a Preview button that applies the theme temporarily, with an Exit preview bar. Preview does not save an active theme.
- AI Tutor shows a blurred chat with a lock overlay and the Persian message «برای استفاده از این بخش اکانت Premium بخرید» plus a button to the Premium page for Free accounts.
- New Premium page (`#premium`) with 189,000 toman price and 30-day plan. Online payment is not connected: learners submit a purchase request, administrators approve or reject it in the Admin panel, and approval activates Premium for 30 days. Migration 7 adds `subscription_requests`. API: `GET /api/platform/premium`, `POST /api/platform/premium/request`, `GET /api/platform/admin/subscription-requests`, `POST /api/platform/admin/subscription-requests/:id/approve|reject`.
- `npm test`: 30/30 pass. Browser visual verification was not performed.

## Full Persian lesson coverage and simpler auth (2026-12-24)
- Added Persian titles, descriptions and full lesson text for the remaining 21 intermediate/advanced lessons and 7 courses in `src/database/translationsFa.js`; all 44 lessons and 12 courses now have Persian content.
- Removed forgot-password and email-verification endpoints and UI. Password change with the current password remains in Settings. Verification tables remain in the schema but are unused.

## Persian lessons, multi-language code runners, XP rewards and game-style UI (2026-12-18)
- Migration 6: adds `lessons.title_fa`, `lessons.content_fa`, `courses.title_fa`, `courses.description_fa`, `users.active_theme`, `users.active_title` and the `user_rewards` table. Existing learner data is untouched.
- Persian translations for all 23 built-in lessons and all 5 courses (`src/database/translationsFa.js`), seeded idempotently. Lesson reader has an English/فارسی toggle with RTL typography; course map also uses Persian titles when selected.
- Code execution for more courses: JavaScript (Node `vm` in a short-lived child process with timeout), SQL (read-only SELECT against a fresh in-memory SQLite database per test case in a child process) and Java (local `javac`/`java` when a JDK is installed). 12 new code exercises (4 each for JavaScript, Java, SQL) were added to the web curriculum.
- XP rewards shop: 8 rewards (4 profile titles, 4 site themes). Redeeming debits XP through `xp_ledger` (`reward:<id>`), prevents duplicate purchases, and lets learners equip or unequip owned themes/titles. API: `GET /api/platform/rewards`, `POST /api/platform/rewards/:id/redeem`, `POST /api/platform/rewards/:id/equip`.
- UI polish: page, card and level-node entrance animations, toast pop animation, theme color variables, pulsing current-level node and reduced-motion support.
- Lessons in the course view are shown as a game-style level map: completed levels show stars, the current level pulses, and later levels stay locked until the previous level is completed (for enrolled students). Lessons with two exercises show exercise tabs.
- `npm test`: 30/30 pass. Java execution requires a local JDK; it was not installed on the verification machine, so the Java endpoint returns HTTP 503 there. Browser visual verification was not performed.

## Integrated development candidate (based on 0856119)
- Preserved latest runner and AI context changes; hardened response framing, input size and batch concurrency.
- Added transactional migrations, revocable sessions, profile/password actions and optional account email adapter.
- Added public-test Run, draft/starter restoration and separate Submit.
- Added course authoring, questions/projects, real progress data, classrooms/assignments, administrative and notification APIs and views.
- Added usage tracking, configurable AI limits, expiring entitlements, backup tooling and CI configuration.
- Tests: existing 9 runner validation tests plus 4 additional unit checks and one multi-step API integration test. Docker and external services not verified here.

## Acceptance-test hotfix 1
- Reject duplicate classroom names per instructor, assignment titles per classroom, and activity titles per course (trimmed, ASCII case-insensitive); existing duplicates are retained. Conflicts return HTTP 409 and do not create notifications or test cases.
- Classroom details and submission review now toggle a single panel; successful activity creation clears input fields.
- Distinguish AI context, configuration, authentication, permissions, request, rate-limit and connection errors without exposing upstream error contents. Run `node scripts/ai-diagnostic.js` to test the configured provider with a fixed, non-private question.
- Added regression cases for duplicates, AI error mapping and panel toggling. At that stage, live remote-provider, browser and full API verification remained required on the target system.

## Local Ollama integration
- Add Ollama via loopback HTTP chat API while retaining Groq. No new dependencies or schema changes.
- Preserve conversation context, usage accounting and existing AI request limits.
- Provider diagnostics now report the active model and provider. Local model execution requires verification on the target PC.

## Ollama-only AI Tutor
- Remove the legacy remote provider SDK and configuration. Ollama is the sole engine regardless of obsolete provider settings.
- Preserve chat history, token accounting and request limits; no schema migration.
- Test default local selection and ensure API tests do not require a live model.

## Hotfix 02 — AI exercise context
- Attach opted-in editor code using the loaded exercise ID, not stale course navigation. Reject missing, stale, empty or oversized code locally without sending the question. Preserve server-side enrollment checks. Add four frontend regression tests.

## Learning progress, membership and achievements
- Course progress counts only published non-project exercises attached to lessons; standalone practice and lesson reading do not affect it.
- Free/Premium AI reply quotas share backend enforcement and Settings; admins can grant or revoke time-limited Premium. No payment processing.
- Migration 5 stores permanent achievements and records unlock detection dates; historical eligibility is reconciled on first view.

### Course progress and Premium-only AI follow-up
- Restore five missing built-in lesson exercises on fresh/older incomplete databases without replacing existing rows.
- Refresh dashboard after submission ends. Free accounts cannot generate AI replies; Premium entitlement checked on the server and shown in the UI.

## UX, curriculum and instructor review release candidate

- Add accessible motion, readable mobile navigation, fenced-code rendering and Python indentation aid.
- Expand the five Fundamentals study guides without changing course progress; seed a separate six-lesson Next Steps course and one project without duplicating existing content.
- Add Premium-only instructor review of saved classroom submissions using local Ollama, ownership checks, shared quotas, advisory feedback drafts, explicit human approval, and audit events. The grader remains independent.
- Reduce default Ollama output budget to 400 tokens; retain six previous messages and keep the model loaded for 15 minutes. No provider or dependency changes.

## Finalization pass — multi-language curriculum and release audit

- Seed JavaScript Fundamentals, Java Fundamentals and SQL Fundamentals as separate published courses. Each has four study-guide lessons and four graded quiz activities (choice or predict-output) with stable IDs and idempotent seeding.
- Add instructor authoring controls for creating choice and output quiz questions from the Instructor panel.
- Show the real activity type in the Practice Lab tag and use question-specific submission text for quiz activities.
- Fix `.env.example` template marker, document `OLLAMA_MAX_TOKENS`, fix the README environment table formatting, and align cookie clear options after password change.
- Stabilize API test server startup wait under parallel test execution. Add API coverage for the three new courses, quiz grading, XP and idempotent seeding.
- Verification: `npm test` 29/29 passed; real local Ollama Tutor returned a Persian answer; health endpoint returned ok; SQLite integrity check returned ok.
