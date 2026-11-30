# Learnio

Learnio is a web-based programming learning platform. This repository contains the current application foundation and the work required to complete the first production release.

## Current implementation

- Student registration, login, logout, and authenticated sessions
- Published course discovery, course details, enrollment, and lesson completion
- Student dashboard with persisted course and exercise progress
- Python function exercises with saved drafts and automated grading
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
| `PORT` | HTTP port; defaults to `5000` |\n| `HOST` | Bind address; defaults to loopback in development and `0.0.0.0` in production |\n| `TRUST_PROXY_HOPS` | Optional trusted reverse-proxy hop count (`0`–`5`); configure only for a known proxy topology |
| `NODE_ENV` | Runtime environment |
| `JWT_SECRET` | High-entropy secret used to sign authentication tokens |
| `DATABASE_PATH` | SQLite database file path |
| `OLLAMA_MODEL` | Exact installed model tag; defaults to `qwen2.5:latest` |
| `OLLAMA_TIMEOUT_MS` | Local inference timeout; defaults to 180000 ms |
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

The following capabilities are part of the intended Learnio product but are not implemented in the current source baseline:

- Instructor and administrator onboarding and role management
- Course, lesson, and exercise authoring and publishing workflows
- Classroom management, enrollment codes, assignments, exams, and instructor reports
- Multiple-choice, predict-output, find-error, and complete-code exercise types
- JavaScript, Java, and SQL execution/grading
- Real projects, badges, streaks, and challenges
- Correct XP-to-level progression and achievement rules
- Full conversational context for AI Tutor, AI usage entitlements, and cost controls
- Email verification, password reset, profile management, account deletion, and data export
- Billing, subscriptions, and paid grading
- Production deployment, monitoring, backups, restore drills, and operational documentation
- Privacy policy, terms, and other launch requirements for the selected markets

This repository must not be treated as a production release until the outstanding security, product, and deployment work has been completed and verified.

## Integrated development candidate

See PROJECT_ROADMAP.md, TESTING.md, SECURITY.md and DEPLOYMENT.md for exact implementation status and remaining blockers. Existing accounts must sign in again after session migration. For the first admin, after registering an intended operator account, run `npm run admin:bootstrap -- "operator@example.com"` locally only if there is no existing admin. Existing admins can manage roles in the Admin panel. Account email features require a real HTTPS delivery webhook accepting `{to,purpose,link}` with bearer authorization. Payments are deliberately disabled.

## Local AI Tutor
Start Ollama, run `ollama list`, set `OLLAMA_MODEL` to the installed tag, then run `node scripts/ai-diagnostic.js`. The service must listen on loopback port 11434. No API key or provider selector is required. Remove obsolete provider settings from your private `.env`.
