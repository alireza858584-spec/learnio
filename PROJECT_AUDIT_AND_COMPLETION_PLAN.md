# Learnio — Product Readiness Audit

Audit basis: source archive `learnio-demo.zip` uploaded on 2026-11-28. This report describes the source code inspected in that archive, not a live production deployment.

## Executive summary

Learnio has a functioning foundation, but it is not production-ready. The current implementation is a single-page web application with an Express/SQLite backend, student registration/login, published-course browsing, lesson progress, a Python/Docker exercise runner, a student dashboard, and a Groq-powered AI tutor.

The archive contains working application code and documentation, but it also contains local-only artifacts and credentials. Do not deploy or redistribute the uploaded archive as-is.

## Confirmed implemented capabilities

- Express 5 server and static frontend served from `public/index.html`.
- Student registration and login using bcrypt password hashes.
- JWT session stored in an HttpOnly cookie.
- SQLite persistence for users, courses, lessons, exercises, test cases, submissions, drafts, enrollment, lesson progress, and AI messages.
- Published course listing, course detail, enrollment, and lesson completion APIs.
- Student dashboard with course, exercise, XP, and recent-submission aggregates.
- Python function exercises evaluated through Docker with network disabled, memory/CPU/PID limits, read-only root filesystem, dropped Linux capabilities, and a non-root container user.
- Public/hidden test-case distinction in the API response.
- Groq AI endpoint with verified course/lesson/exercise context checks.
- Per-user persisted AI chat transcript and history endpoint.
- Existing manual test scripts for Python runner and grading integration.
- JavaScript syntax checks passed for all active `.js` files in this review copy.

## Release blockers and material gaps

### P0 — Security and data protection

1. **Hidden test inputs were exposed in the uploaded baseline.** The original `pythonRunner.js` mounted every test argument in one `input.json`, allowing a submission to read all hidden inputs. In this working copy, the runner has been changed so each test case receives a separate Docker container and workspace containing only that case's arguments. A regression test (`tests/hidden-test-isolation-test.js`) verifies that the mounted file contains one case only. The regression test passed against the actual local Docker Engine on 2026-11-28. Expected values remain in the Node.js grading process and are never mounted into the container.
2. **The uploaded archive contains live credentials in multiple local-only files.** The same non-placeholder Groq API key appears in `.env`, `learnioapiai.txt`, and `src/learnioapiai.env`; a non-placeholder `JWT_SECRET` is also present in `.env`. Revoke and replace the Groq key, replace `JWT_SECRET` before any public deployment, and remove these local-only files from all shareable archives. Replacing the JWT secret invalidates existing sessions.
3. **The uploaded archive includes a local SQLite database.** It may contain account records and learning history. It must not be used as a public source artifact or redistributed.
4. **No complete production security model is present.** Add CSRF protection appropriate to the cookie-auth model, secure proxy/IP configuration, account recovery and verification controls, operational secrets management, and security regression tests before public launch.
5. **No data-retention, export, or account-deletion workflow is implemented.** Define and implement privacy lifecycle controls before accepting real users.

### P1 — Product functionality

1. Public registration creates student accounts only. There is no supported instructor onboarding or controlled administrator provisioning flow.
2. There are no instructor/admin APIs for creating courses, lessons, exercises, classrooms, assignments, exams, or reports.
3. The instructor panel displays hard-coded sample metrics and named sample activity. Its action only displays a demo notification.
4. Project cards are static and their actions only display notifications; there is no project workflow.
5. Achievement cards are hard-coded as already unlocked. There is no achievement, streak, challenge, or badge data model.
6. The exercise schema and grader currently support Python function-style coding exercises only. Multiple-choice, predict-output, find-error, complete-code, JavaScript, Java, and SQL exercise execution are not implemented.
7. Fresh database initialization seeds a course and one exercise but does not seed any lessons. A clean install can therefore show a published course with no lesson content.
8. XP is incremented after a successful exercise, but the inspected submission flow does not recalculate or update the user's level. Lesson completion also does not award XP.
9. The AI transcript was saved and restored in the UI, but prior messages were not sent to the model on the next request. In this working copy, up to 12 recent messages are passed to the model as conversation context.
10. The frontend did not send the editor's current code in the AI request, although the backend supported a `code` field. In this working copy, the student can explicitly opt in to sharing the active exercise code with the AI provider.
11. Exercise read/draft routes do not consistently enforce student role or course enrollment.
12. The current app has no password reset, email verification, profile management, instructor invitation, billing/subscription, or account deletion flows.

### P1 — Production engineering

1. `npm test` is a placeholder that exits with an error; existing tests are standalone scripts rather than a repeatable automated test suite.
2. The server originally bound only to `127.0.0.1`. In this working copy it binds to `0.0.0.0` by default in production, supports an explicit `HOST`, and supports a validated `TRUST_PROXY_HOPS` setting. Actual deployment topology still needs to be configured and tested.
3. Database schema creation is based on `CREATE TABLE IF NOT EXISTS`; there is no versioned migration system.
4. SQLite is the only configured database. Production persistence, backup/restore, migration, and recovery procedures are not implemented.
5. There is no deployment configuration, process supervision, reverse-proxy/TLS configuration, monitoring, alerting, or documented production restore test.
6. Inline frontend JavaScript and CSS require permissive CSP directives. Move scripts/styles into static files and tighten CSP before public release.
7. Rate limiting uses in-process defaults; a multi-instance deployment needs a shared store and correctly configured trusted proxy behavior.
8. Existing runner tests require Docker. Docker was not available in the review environment, so sandbox execution could not be re-run here.

## Target product scope used for the completion plan

The intended first product is a website, not a parallel Android/iOS application. It serves self-learners and instructors and is expected to include:

- Courses for Python, JavaScript, Java, and SQL.
- Lesson content followed by practical project work.
- Multiple exercise formats: multiple choice, predict output, find the error, complete code, and write code.
- XP, levels, badges, streaks, and challenges.
- Instructor classrooms, enrollment codes, assignments, exams, and student reports.
- AI tutoring, with premium AI usage and paid assignment grading planned as monetization options.

## Recommended completion sequence

### Phase 0 — Containment and reproducibility
- Rotate exposed credentials.
- Create a clean source archive excluding `.env`, databases, `.git`, `node_modules`, and backups.
- Establish reproducible local setup, environment validation, migrations, and automated test commands.

### Phase 1 — Security foundation
- Fix hidden-test isolation before exposing code execution to public users.
- Add CSRF controls, authorization checks, rate limits with a shared store where needed, secure headers/CSP, safe logging, and data lifecycle controls.
- Add security regression tests and operational backup/restore procedures.

### Phase 2 — Core learning product
- Add versioned schema migrations and complete seed content.
- Implement all five exercise types with server-side grading.
- Implement language-specific execution services for JavaScript, Java, and SQL only after their sandbox threat models and resource limits are tested.
- Correct XP/level progression and implement real achievements, streaks, and challenges.

### Phase 3 — Instructor and administration
- Add secure instructor/admin provisioning.
- Implement course authoring, publishing, classrooms, enrollment codes, assignments, exams, grading, and reporting.
- Replace all sample/placeholder UI with database-backed workflows.

### Phase 4 — AI tutor and monetization
- Add real conversation context, conversation management, current editor code context with explicit disclosure, usage quotas, provider timeout/retry handling, and cost monitoring.
- Implement premium entitlements and paid grading only after payment provider, pricing, tax, refund, and invoice requirements are confirmed.

### Phase 5 — Production launch
- Choose hosting, managed database, domain, email provider, payment provider, and backup strategy.
- Add privacy policy, terms, cookie/privacy notices, data export/deletion, and incident-response documentation appropriate to the target jurisdictions.
- Run end-to-end, load, accessibility, security, and restore tests.
- Deploy to staging, validate, then deploy production with monitoring and rollback.

## Verification limits

- All active JavaScript files and the extracted frontend script passed syntax checks after the sandbox, AI, and server changes.
- `npm test` passed all 9 Docker-independent validation tests.
- The hidden-test isolation regression passed against the actual Docker Engine.
- The Docker image built successfully, and the actual Docker runner, isolation, security, and grading integration tests all passed locally on 2026-11-28.
- The local SQLite database was not inspected for personal records.
- No claim is made that the application is production-ready or that any external service has been configured.
