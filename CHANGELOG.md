# Changelog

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
