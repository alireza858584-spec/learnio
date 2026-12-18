# Learnio — UX, curriculum and instructor AI review release candidate

## Scope

- Lightweight page-entry, button, card and progress animations. The mobile navigation is horizontally scrollable and retains readable labels. Reduced-motion preferences are respected.
- Five existing Python Fundamentals lessons have study guides with objectives, concepts, working examples, output, common mistakes, quick checks and exercise instructions. The original course still has five exercises. Custom or legacy lesson content is retained when adding the guide; only the known short seed defaults are replaced. Existing course/lesson IDs, submissions, XP, achievements and progress are preserved.
- Python Next Steps is a separate intermediate course: six lessons and six graded exercises (functions, strings, lists/tuples, dictionaries/sets, exceptions/testing, modules/JSON), plus the Score Report project. The project is excluded from course progress. Content is in English, consistent with the existing site. These are foundation/intermediate lessons, not an exhaustive Python curriculum.
- `seedCurriculum` adds built-in content on startup, using a transaction and stable IDs. Running it again does not duplicate records. If an unrelated course already uses the new slug, the new course is skipped rather than overwritten. Back up the database before startup.
- The lesson reader supports fenced code, including blank lines and indentation. Pressing Enter in the Python editor preserves indentation and adds four spaces after a colon. Tab remains keyboard navigation. The implementation is a basic indentation aid, not a full parser or IDE.

## Instructor AI review

1. An administrator grants the instructor an active Premium membership.
2. Open Instructor panel > Manage classroom > Review submissions for an assignment with a graded submission.
3. Click Generate AI review and approve sending the submitted code and exercise description to the local Ollama model.
4. Check the original deterministic grading score and the AI suggestion separately. If a valid student-facing draft is returned, Use as editable feedback copies that draft into the existing form. If no draft is returned, write feedback manually.
5. Edit and explicitly click Send feedback. No AI response automatically sets a grade or sends feedback. Feedback is saved through the existing assignment-level, per-student review mechanism, not per-attempt feedback history.

Only the instructor who owns the classroom (including an administrator who owns their own classroom) can request an AI review. Other instructors, students, free accounts, expired accounts, and exhausted quotas are denied. Infrastructure failures and unfinished submissions are not eligible. The endpoint accepts at most 6,000 characters of submitted code and 2,500 characters of exercise description for AI review; longer work remains eligible for manual review. The prompt contains the stored submission, exercise description, language, function name and deterministic score/status; the server does not attach student profile identifiers or hidden test cases. The submitted code and description themselves may contain personal data, so review what is sent. Model suggestions may be incorrect or influenced by untrusted code; they must not be used as automatic grading or misconduct determinations. The advice is displayed as text, not executable markup. It is not stored unless the instructor sends feedback; successful requests consume the same Premium AI quota and record an audit event. The request lock is process-local, as is the application's current single-process design.

## Local AI configuration

Ollama remains the only provider. Existing `.env` and model settings are not changed. Default response generation is capped at 400 tokens, and the previous six chat messages are supplied instead of twelve. Ollama keep-alive is 15 minutes. To override the tutor response limit, optionally set `OLLAMA_MAX_TOKENS=600` in `.env` (valid integers 64–2000). Instructor reviews are capped at the smaller of the configured limit and 400 tokens. The default may shorten detailed responses. This reduces the maximum generation work; it does not guarantee a particular response time. Both paths still return completed replies (no streaming in this release).

## Validation and release limitations

- `npm test`: 29/29 passed in the build environment using Node.js 22.16.0 and direct dependencies matching the lockfile. The expanded API suite used a real local SQLite database and a test-only Ollama stub; no live model was contacted. Includes success, access checks, quota, expiration, failure handling, idempotent curriculum seed and preservation of old lesson content, and no automated feedback/score changes. UI behavior for review and code rendering was tested with isolated DOM fixtures.
- Independently ran all 11 worked Python examples and validated 28 expected outputs for the six new exercises and project using reference solutions in Python. These checks do not replace Docker-backed sandbox execution.
- JavaScript and inline-script syntax checks passed.
- Real browser smoke test was attempted, but the environment blocked localhost navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`). Visual, mobile, and motion checks on the target machine remain required.
- Docker-backed grading, live Ollama response quality/latency, production deployment, real email delivery and real payment processing were not verified here. No payment gateway or hosting credentials were supplied. Premium activation remains administrator-managed and AI is not available on Free. The package is a release candidate, not an independently certified production deployment.
- No database or credentials are distributed in this patch. No commit, push or merge is performed. No dependency changes.

## Acceptance checklist on Windows

- Install with CheckOnly first. Keep the application server stopped while applying. Back up the selected SQLite database before running the new server.
- Run `npm test` and the existing Docker runner, grading and isolation tests on your machine.
- Check the Fundamentals course still advances by 20 percentage points for each unique passed course exercise and is unaffected by standalone Practice Lab. Confirm Next Steps is visible, all six lessons load, their examples retain indentation, and its course progress excludes the Score Report project.
- On desktop and a mobile viewport, verify navigation, page/card/progress animation, keyboard focus, and reduced-motion behavior. Test Enter after `def ...:` and normal editing/draft saving.
- Create or reuse an instructor's classroom, assign an exercise, join with a student account, and submit real code. Confirm Free cannot request review, Premium can, the result is clearly advisory, and an editable draft is only sent when the instructor explicitly clicks Send feedback. Confirm the student receives the feedback and the deterministic score remains unchanged.
- Confirm achievements, XP, previous progress, and account settings survive startup and sign-in. Verify no real secrets or SQLite files are staged before committing.
