# Learnio — Final Security Report

## Feature-pass update (2026-12-18, later)
- JavaScript exercises run in a fresh Node `vm` context inside a child process with a hard timeout and disabled string code generation; the context has no `require`, `process` or filesystem access. This is process-level isolation, weaker than the Python Docker sandbox.
- SQL exercises run in a child process against a fresh in-memory SQLite database; only read-only statements (`statement.reader === true`) are accepted, so DELETE/UPDATE/DDL/DROP are rejected with HTTP 400. Results are limited to 1,000 rows.
- Java exercises compile and run in a temporary directory with `javac`/`java` only when a JDK is installed. No JDK was present here, so the endpoint returns 503. Java code is not container-isolated; do not enable it in production without container isolation.
- Rewards redeem is transactional, uses `xp_ledger` with a unique `reward:<id>` source key to prevent double charging, rejects insufficient XP and duplicate purchases (409), and requires the student role.
- New reward routes require authentication and enforce the student role. No secrets or personal data were added.

Date: 2026-12-18
Scope: Source review and automated checks on `C:\Users\BANI\Desktop\learnio-demo`.

## Controls reviewed

| Area | Status | Evidence / notes |
|---|---|---|
| Password storage | OK | bcrypt cost 12 (`authRoutes.js`) |
| JWT handling | OK | HS256, issuer checked, algorithm pinned, session ID in `jti`, 2h expiry |
| Session revocation | OK | Server-side `sessions` table checked on every authenticated request; logout deletes session; API test confirms `/api/auth/me` 401 after logout |
| Cookie flags | OK | `HttpOnly`, `SameSite=Strict`, `Secure` in production; clearCookie attributes now match |
| Cross-origin request protection | OK | Origin/Sec-Fetch-Site check on non-GET `/api` requests; API test confirms cross-origin PATCH gets 403 |
| CSRF | Acceptable | `SameSite=Strict` plus origin check; no token-based CSRF, documented for current single-origin design |
| SQL injection | OK | All queries use prepared statements / bound parameters; table names in admin count are fixed literals |
| Input validation | OK | Zod schemas for auth, platform, authoring, classroom, assignment and quiz endpoints; body limit 30kb |
| Authorization / ownership | OK | Role middleware plus ownership queries; API tests cover cross-instructor 404, student 403, admin-only routes |
| Hidden test isolation | Logic OK; Docker unverified | Hidden expected outputs stay in Node grading process; exercise API never returns `answer_json` or hidden cases. Docker isolation tests not re-run because daemon down |
| Code execution sandbox | Unverified today | Non-root, network disabled, memory/CPU/PID limits, read-only root, dropped capabilities, per-test workspace. Docker unavailable during this pass |
| AI privacy | OK | Explicit opt-in before sending editor code; verified context only; student identifiers excluded from instructor review prompt; history capped; no provider secrets exposed |
| AI provider errors | OK | Upstream error text is not forwarded; mapped to safe codes/messages; unit tests cover mapping |
| Rate limiting | OK | Auth 20/15min; execution 10/min; AI 20/10min; classroom join 10/min; assignment submit 5/min; review 10/10min |
| Secrets in git | OK | `.env`, `*.env`, `*.txt` keys, DB and backups are gitignored; no secret is staged. Local `.env` contains a JWT secret and must never be shared |
| Dependency vulnerabilities | OK | `npm audit --omit=dev`: 0 vulnerabilities |
| Error disclosure | OK | Central error handler returns generic messages; logs only code/status/name |
| CSP / headers | Partial | Helmet enabled; CSP still allows `'unsafe-inline'` for scripts/styles because the frontend uses inline code. Known residual risk |
| Account lifecycle | Partial | Email verification and password reset tokens are hashed, expiring and single-use; real delivery needs webhook. No account deletion or data export |

## Issues fixed in this pass

1. `clearCookie` after password change now uses the same `httpOnly`, `secure` and `sameSite` attributes as cookie issue.
2. `.env.example` no longer starts with a non-dotenv `[TEMPLATE]` line.
3. README no longer exposes a malformed environment table.

## Residual risks / recommendations

1. **Inline CSP**: Move inline script/style to static files and remove `'unsafe-inline'` before public launch.
2. **Single-process locks**: `aiRequestLock` and rate limits use in-memory state; multi-instance deployment needs a shared store.
3. **Email webhook**: Configure only an HTTPS endpoint with bearer auth; never log tokens.
4. **Docker isolation**: Re-run `npm run test:docker:security` and `npm run test:docker:isolation` on the target machine before public exposure.
5. **Data lifecycle**: Add privacy policy, terms, account deletion and data export for the target jurisdiction.
6. **Local secrets**: Keep `.env`, `src/learnioapiai.env` and `learnioapiai.txt` out of any archive. The final release zip excludes all of them.

No public deployment or credential rotation was performed.
