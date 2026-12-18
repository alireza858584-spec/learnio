# Verification

`npm test` runs the existing runner input checks, new framing checks, and a real Express/SQLite API integration test using a temporary database and test-only secret. The integration test exercises authorization, cross-origin denial, course publishing, question grading, XP deduplication, draft restoration API, classroom membership, assignment creation and feedback, notifications, entitlements, verification-token single use, AI unavailable handling, logout revocation and backup/restore. It does not execute Python. Browser interaction and real Ollama inference are not tested by it.

Target Docker checks (Windows PowerShell):

```powershell
docker build -t learnio-python-sandbox:1.0 sandbox/python
npm run test:docker:runner
npm run test:docker:security
npm run test:docker:isolation
npm run test:docker:protocol
$oldDb = $env:DATABASE_PATH
$env:DATABASE_PATH = Join-Path $env:TEMP ("learnio-test-" + [guid]::NewGuid() + ".db")
try { npm run test:docker:grading } finally { $env:DATABASE_PATH = $oldDb }
```

Do not run the other legacy diagnostic scripts against the live database. Verify dependency health with `npm audit --omit=dev` (network required). Manual target checks: browser desktop/mobile, draft and reset, public Run vs Submit, timeout/output handling, role-specific pages, classroom assignment submission, password link delivery, and AI live conversation. No public deployment until the critical gates pass.

Acceptance hotfix: run `npm test` (expected 22 test entries), then `node scripts/ai-diagnostic.js` with the server's configured environment. The diagnostic makes a real local Ollama request using a fixed question and prints only a safe status, not credentials or response contents. Verify duplicate titles are rejected with HTTP 409, and repeatedly click classroom management and submission review to check there is a single toggled panel. Existing duplicate rows are deliberately retained.

## Local Ollama
Set `OLLAMA_MODEL` to the exact locally installed tag from `ollama list`. Start Ollama on loopback port 11434. Run `node scripts/ai-diagnostic.js`, `npm test`, and check two consecutive AI Tutor messages in the browser. The unit test mocks the HTTP transport; it does not prove live inference.

## AI exercise context regression
Open an enrolled exercise directly in Practice Lab, type an incorrect solution, then open AI Tutor and enable the code checkbox. Send a review question. Verify that the request contains the current exercise ID and exact editor code, and that the model identifies the error. With the checkbox off, no editor code is sent. With no loaded exercise or empty code, the UI must warn without sending a request. Four regression tests execute the real frontend chat functions with a simulated DOM and mocked fetch; live model and browser verification remain necessary.

### Learning and membership regression
API tests exercise standalone vs lesson-linked progress, lesson completion exclusion, consistent course/dashboard percentages, persistent achievements and admin-only membership changes and expiration. Unit tests cover historical streak and validated quota configuration. Use a private test database before manually testing Migration 5.

### Premium-only AI and built-in progress regression
Verify a fresh database contains five built-in course exercises and a standalone Calculate the Sum. Submit a course exercise (not Run); Dashboard and course detail must show 20%, and standalone submission must not change the percentage. Free and expired accounts must get HTTP 403 before inference; Premium quota exhaustion returns 429. Legacy free limit variables are ignored.

## UX, curriculum and instructor review release candidate

Run `npm test` (29 tests expected). The API test starts a real Express server and SQLite database with `tests/mock-ollama.js` explicitly preloaded; it never sends requests to a real model. Additional DOM-fixture checks cover fenced lesson content, Premium-only review controls and explicit feedback submission. See `FINALIZATION.md` for the acceptance checklist and the limits of build-environment testing. Real browser and Docker-backed checks must be completed on the target machine; browser navigation was blocked in the build environment. Run real Ollama separately from the mocked automated test.

### Finalization pass
`npm test` passes 29/29. The API test also checks the three seeded web courses (JavaScript, Java, SQL), their lesson counts, hidden answer protection, choice/output grading, XP and idempotent seeding. A real local Ollama smoke test on a temporary database confirmed Premium-only AI access, a Persian Tutor answer and persisted history. Docker was unavailable during this pass, so Docker-backed runner/security/isolation/grading tests were not re-run. Browser visual checks were not performed.
