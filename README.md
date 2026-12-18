# Learnio

Learnio is a web-based programming learning platform. This repository contains the current application foundation and the work required to complete the first production release.

## Current implementation

- Student registration, login, logout, and authenticated sessions
- Published course discovery, search, difficulty filter, course details, enrollment, and lesson completion
- Five seeded courses: Python Fundamentals, Python Next Steps, JavaScript Fundamentals, Java Fundamentals and SQL Fundamentals
- Student dashboard with persisted course and exercise progress
- Python function exercises with saved drafts and automated grading
- JavaScript, SQL and Java code exercises with saved drafts and automated grading (JavaScript and SQL run in short-lived child processes; Java needs a local JDK)
- Persian translations for all built-in lessons and courses, with an English/فارسی toggle and RTL lesson view
- XP rewards shop: spend XP on profile titles and site themes
- Game-style level map for course lessons
- Docker-based Python execution with network isolation and resource limits
- Per-test-case container/workspace isolation so a submission cannot read the inputs for the other test cases in the same exercise
- Local Ollama-powered AI Tutor with verified course, lesson, and exercise context
- AI requests include up to 12 recent persisted chat messages as conversation context
- Sending the active exercise editor code requires an explicit user opt-in
- Per-user persisted AI transcript and history endpoint

## Current technical stack

- **Backend:** Node.js 22+, Express 5
- **Database:** SQLite with better-sqlite3
- **Frontend:** HTML, CSS, JavaScript
- **Authentication:** JWT in an HttpOnly cookie and bcrypt password hashing
- **Code execution:** Docker and Python 3.12
- **AI integration:** Ollama local HTTP API
- **Request validation:** Zod

## Requirements

- Node.js 22 or later
- npm
- Docker Desktop or a Docker Engine host
- Ollama running locally with an installed Qwen2.5 model (`ollama list`)

## Local installation

1. Install dependencies:

   ```powershell
   npm install
   ```

2. Create the local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Set a unique, high-entropy `JWT_SECRET` and configure the Ollama variables in `.env`.

4. Build the Python sandbox image:

   ```powershell
   docker build -t learnio-python-sandbox:1.0 ./sandbox/python
   ```

5. Run the application:

   ```powershell
   npm run dev
   ```

6. Open `http://localhost:5000`.

For a non-watch local start, use `npm start`.

## Environment variables

| Variable | Description |
|---|---|
| `PORT` | HTTP port; defaults to `5000` |
| `HOST` | Bind address; defaults to loopback in development and `0.0.0.0` in production |
| `TRUST_PROXY_HOPS` | Optional trusted reverse-proxy hop count (`0`–`5`); configure only for a known proxy topology |
| `NODE_ENV` | Runtime environment |
| `JWT_SECRET` | High-entropy secret used to sign authentication tokens |
| `DATABASE_PATH` | SQLite database file path |
| `OLLAMA_MODEL` | Exact installed model tag; defaults to `qwen2.5:latest` |
| `OLLAMA_TIMEOUT_MS` | Local inference timeout; defaults to 180000 ms |
| `OLLAMA_MAX_TOKENS` | Optional tutor response cap (64–2000 tokens; default 400) |
| `PYTHON_SANDBOX_IMAGE` | Docker image used for Python execution |

Never commit `.env`, database files, backups, or real credentials.

## Python sandbox

The runner uses a non-root container with:

- Network disabled
- Memory, CPU, and process limits
- Read-only root filesystem
- A read-only per-test workspace
- Dropped Linux capabilities
- `no-new-privileges`
- Per-test execution timeout and an overall submission time budget

Each test case is run in its own container and workspace. The workspace contains only that case's arguments; expected results and other test cases remain in the Node.js grading process.

Build the image before running Docker-backed tests. The isolation regression test must be run on a machine with Docker available:

```powershell
npm run test:docker:isolation
```

## Tests

Run the Docker-independent validation suite:

```powershell
npm test
```

Docker-backed tests:

```powershell
npm run test:docker:runner
npm run test:docker:security
npm run test:docker:isolation
npm run test:docker:grading
```

The Docker-backed tests require the sandbox image and a working Docker Engine. `npm test` does not require Docker.

## API documentation

See [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for the current API endpoints and request/response formats.

## Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for the current architecture and implementation boundaries.

## Product scope still to complete

The following capabilities are part of the intended Learnio product but are not fully implemented or verified:

- Code execution and grading for JavaScript, Java and SQL. These three courses currently use graded multiple-choice and predict-output questions; the Python-only Docker sandbox does not execute them.
- find-error and complete-code exercise types.
- Persian RTL interface. The current UI is English and left-to-right.
- Real email delivery, account deletion and data export. Password reset and email verification links exist but need an operator-configured HTTPS mail webhook.
- Billing, subscriptions and paid grading. Premium access is granted by an administrator and payments are intentionally disabled.
- Public production deployment, monitoring, load testing and restore drills.
- Privacy policy, terms and other launch requirements for the selected markets.
- Visual browser and mobile checks, and Docker-backed sandbox tests. Docker was not running during the latest finalization pass.

See PROJECT_FINAL_AUDIT.md and FINAL_RELEASE_REPORT.md for the verified status of each capability.

## Integrated development candidate

See PROJECT_ROADMAP.md, TESTING.md, SECURITY.md and DEPLOYMENT.md for exact implementation status and remaining blockers. Existing accounts must sign in again after session migration. For the first admin, after registering an intended operator account, run `npm run admin:bootstrap -- "operator@example.com"` locally only if there is no existing admin. Existing admins can manage roles in the Admin panel. Account email features send a 6-digit verification code (and password reset links) through SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`), Resend (`RESEND_API_KEY`) or an HTTPS webhook. In local development, when no provider is configured, the code is shown on screen and written to the server log; production needs a real provider. Payments are deliberately disabled.

Sample demo accounts (`node scripts/seed-demo-accounts.js`): Admin `admin@learnio.demo` / `Admin@Learnio2026`, Tutor `tutor@learnio.demo` / `Tutor@Learnio2026`. See `DEMO_ACCOUNTS.md` for a checklist of Admin and Tutor panel checks.

## Local AI Tutor
Start Ollama, run `ollama list`, set `OLLAMA_MODEL` to the installed tag, then run `node scripts/ai-diagnostic.js`. The service must listen on loopback port 11434. No API key or provider selector is required. Remove obsolete provider settings from your private `.env`.
