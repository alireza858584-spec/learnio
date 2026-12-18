# Learnio — Final Test Report

## Feature-pass update (2026-12-18, later)
- `npm test`: **30/30 pass** (0 fail). New checks cover Persian lesson/course translations, JavaScript code grading, SQL SELECT grading, SQL read-only rejection, JavaScript runtime error and timeout, Java endpoint result (pass or 503), rewards redeem/equip rules and migration 6.
- Real server against `data/learnio.db` after backing it up to `backups/before-persian-rewards-*.db`: `/api/health` = `{"status":"ok","database":"connected"}`; migrations 1–6; existing 10 users and 25 submissions preserved; 23 Persian lessons; 24 code exercises; `integrity_check` = `ok`.
- Java execution was **not** verified: no JDK is installed on this machine, so the endpoint returns HTTP 503.
- Browser visual, animation and mobile checks were **not** performed. The level map, language toggle, rewards page, themes and animations are unverified visually.
- Docker daemon was still down, so Python Docker runner tests were not re-run.

Date: 2026-12-18
Environment: Windows, Git Bash, Node.js v22.23.3, npm 10.9.9, Ollama 0.40.23 (`qwen2.5-coder:3b`), Docker CLI 29.9.2 (daemon not running).

## Summary

| Check | Result | Evidence |
|---|---|---|
| `npm test` (unit + API) | **PASS 29/29** | Final run: 29 tests, 29 pass, 0 fail, ~6s |
| New course seed and quiz grading | **PASS** | Included in API test: 3 new courses, 4 lessons each, 4 activities each, choice/output grading, XP, idempotent re-seed |
| `node scripts/ai-diagnostic.js` | **PASS** | Printed `Provider: ollama`, `Model: qwen2.5-coder:3b`, `AI_PROVIDER_TEST_PASSED` |
| Real Ollama Tutor smoke test (temp DB) | **PASS** | Free user 403 `AI_PREMIUM_REQUIRED`; admin premium grant 200; real chat 200 in 31.1s; answer contained Persian characters; history count 2 |
| JavaScript quiz submit (real API, temp DB) | **PASS** | 200 `passed`, XP +30, level 1 |
| Server start on real database | **PASS** | `/api/health` returned `status: ok`, `database: connected`; new courses seeded; users and submissions preserved |
| SQLite integrity after seeding | **PASS** | `integrity_check` = `ok`; existing 10 users and 25 submissions unchanged |
| Backup before changes | **PASS** | `backups/before-finalization-20261218-194611.db`, integrity verified by script |
| Frontend inline script syntax | **PASS** | Parsed 69,058 chars with `new Function` |
| `public/platform.js` syntax | **PASS** | `node --check` |
| `npm audit --omit=dev` | **PASS** | 0 vulnerabilities |
| Docker-backed runner/security/isolation/grading tests | **NOT RUN** | Docker Engine unavailable (`npipe` not found) |
| Browser visual / mobile / keyboard checks | **NOT RUN** | No browser session performed |
| Real email delivery | **NOT RUN** | No mail webhook configured |
| Public deployment | **NOT RUN** | Requires owner approval |

## Test evolution in this pass

- First two `npm test` runs failed the API test because its 5-second startup wait expired under parallel load on this machine. The test passed alone.
- The startup wait was extended to 15 seconds (not an assertion change).
- New assertions were added for JavaScript, Java and SQL courses, hidden answer protection, quiz grading, XP and idempotent seeding.
- Final `npm test` passed 29/29 and was stable on repeated runs.

## Covered scenarios

### Student
Registration, login, authenticated session, course list/detail, enrollment, lesson completion, quiz submission, Python exercise submission reference in tests, draft save/restore, XP deduplication, course progress percentages, achievements, notifications, assignment join/submit, AI Premium gate and real Ollama chat, logout revocation.

### Instructor
Course create/publish, lesson create, exercise/project create with duplicate-title rejection, quiz question create via API (UI added), classroom create/join/ownership, assignment create, submission listing, Premium AI review, feedback send.

### Admin
Overview, user role/status update, membership grant/revoke/expiry, entitlements, audit event check.

### Infrastructure
Migrations 1–5, backup/restore verification, cross-origin denial, error handling, health endpoint.

## Not verified / limitations

- Python code execution through Docker was not re-run because Docker was down. Existing runner scripts and tests are present. Previous project docs report passing on 2026-11-28.
- Real UI layout, mobile responsiveness, animations and keyboard navigation were not visually checked.
- Real email delivery and reset/verify links from a mail inbox were not tested.
- JavaScript, Java and SQL execution do not exist; those courses are quiz-based.
