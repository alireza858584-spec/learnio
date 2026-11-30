# Learnio — System Architecture

## 1. Project Overview

Learnio is a web-based programming education platform designed to help students learn through structured courses, lessons, coding exercises, automated evaluation, and AI-assisted guidance.

The current implementation uses a modular Express backend, SQLite database, browser-based frontend, Docker-based Python execution, and the local Ollama API for AI tutoring.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Backend | Express 5 |
| Database | SQLite with better-sqlite3 |
| Frontend | HTML, CSS, JavaScript |
| Authentication | JWT, bcryptjs, HttpOnly cookies |
| Input validation | Zod |
| Code execution | Docker and Python |
| Automated grading | Custom grading service |
| AI integration | Ollama HTTP API (Node.js fetch) |
| Security middleware | Helmet, express-rate-limit |

## 3. Project Structure

```text
learnio-demo/
├── public/
│   └── index.html
├── src/
│   ├── controllers/
│   │   ├── aiController.js
│   │   ├── courseController.js
│   │   ├── dashboardController.js
│   │   └── exerciseController.js
│   ├── database/
│   │   └── index.js
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── aiRoutes.js
│   │   ├── authRoutes.js
│   │   ├── courseRoutes.js
│   │   ├── dashboardRoutes.js
│   │   └── exerciseRoutes.js
│   └── services/
│       ├── gradingService.js
│       └── pythonRunner.js
├── data/
├── backups/
├── server.js
├── package.json
├── .env.example
├── .gitignore
├── DEVELOPMENT_HISTORY.md
└── ARCHITECTURE.md

## 4. Backend Architecture

The backend follows a modular structure:

- Routes define API endpoints and apply authentication or rate limiting.
- Controllers handle requests and coordinate application operations.
- Services implement reusable operations such as Python execution and exercise grading.
- Database modules initialize and manage SQLite data.
- Middleware handles authentication and request processing.

The application starts from `server.js`, which configures Express, security middleware, API routes, static frontend delivery, and graceful database shutdown.

## 5. Database Design

The SQLite database contains the following main tables:

| Table | Purpose |
|---|---|
| users | User accounts, roles, XP, and levels |
| courses | Course information and publication status |
| lessons | Course lesson content and ordering |
| exercises | Coding exercises and execution settings |
| exercise_test_cases | Public and hidden grading test cases |
| course_enrollments | Student course registrations |
| user_lesson_progress | Completed lesson records |
| exercise_submissions | Submitted code and execution results |
| user_exercise_progress | Exercise attempts and completion progress |
| user_exercise_drafts | Saved student code drafts |
| ai_chat_messages | Persistent AI conversation history |

SQLite foreign keys are enabled. The database uses WAL mode and a configured busy timeout.

## 6. Authentication and Authorization

Authentication is implemented using JWT and bcryptjs.

- Registration validates submitted data and hashes passwords using bcrypt.
- Login verifies submitted passwords against stored password hashes.
- Authentication tokens are stored in HttpOnly cookies.
- Cookies use SameSite=Strict and enable the Secure flag in production.
- Protected routes identify the current user through authentication middleware.
- User roles include student, instructor, and admin.

The current public registration flow creates student accounts.

## 7. API Overview

### Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Register a student |
| POST | /api/auth/login | Authenticate a user |
| GET | /api/auth/me | Retrieve the current user |
| POST | /api/auth/logout | Clear the authentication cookie |

### Courses

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/courses | Retrieve available courses |
| GET | /api/courses/:id | Retrieve course details and lessons |
| POST | /api/courses/:id/enroll | Enroll in a course |
| POST | /api/courses/:id/lessons/:lessonId/complete | Mark a lesson as completed |

### Exercises

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/exercises/:id | Retrieve exercise information |
| PUT | /api/exercises/:id/draft | Save an exercise draft |
| POST | /api/exercises/:id/submit | Submit code for evaluation |

### Dashboard

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/dashboard | Retrieve student progress and activity statistics |

### AI Tutor

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/ai/history | Retrieve the authenticated user's chat history |
| POST | /api/ai/chat | Send a message to the AI tutor |

The AI endpoints require authentication and use rate limiting.

## 8. Python Execution and Automated Grading

Python code execution is handled by `pythonRunner.js`.

The execution workflow is:

1. A student submits code through the exercise API.
2. The exercise controller validates the submission.
3. The grading service retrieves the exercise test cases.
4. The Python runner executes the submitted code inside Docker.
5. Test results are returned to the grading service.
6. The grading service compares actual and expected outputs.
7. The exercise controller records the submission and updates student progress.

The Docker execution environment applies restrictions including:

- Network isolation.
- Memory limits.
- CPU limits.
- Process limits.
- Read-only filesystem.
- Dropped Linux capabilities.

The runner exposes a batch interface to the grading service, but executes each test case in a separate Docker container and workspace. A container receives only the current test case's arguments; the other cases and all expected results remain in the Node.js grading process. This prevents submitted code from reading the full hidden input set from a shared mounted file.

The runner limits an exercise to 25 test cases and applies a 90-second overall submission budget in addition to per-test time limits. The Docker-backed isolation regression test must be run on the target Docker environment before release.

Hidden test cases are used for evaluation. Their expected results are never mounted into the execution container or returned by the public API.

The exercise submission workflow also enforces a maximum of three failed attempts and prevents repeated rewards for already completed exercises.

## 9. Student Dashboard and Learning Progress

The dashboard aggregates information from course, lesson, exercise, and submission records.

It provides information such as:

- Total and completed lessons.
- Course progress.
- Exercises attempted and completed.
- Total exercise attempts.
- XP and level.
- Recent learning activity.

Course progress is calculated from persisted lesson completion records.

## 10. AI Tutor and Conversation Persistence

The AI tutor sends chat requests exclusively to the local Ollama API at `http://127.0.0.1:11434/api/chat`, using Node.js fetch. No remote provider or API key is required.

The AI controller can retrieve relevant student context from courses, lessons, and exercises before preparing a request.

The integration includes:

- Context-aware AI conversations.
- Course and lesson context.
- Exercise-related assistance.
- Protection of hidden test information.
- Persistent user and assistant messages.
- User-specific conversation history.

Chat history is stored in `ai_chat_messages`. The application retains up to 200 recent messages per user.

The local model and timeout are configured through environment variables:

- OLLAMA_MODEL
- OLLAMA_TIMEOUT_MS

Secrets must remain in local environment configuration and must not be committed to Git.

## 11. Frontend Architecture

The current frontend is served from `public/index.html`.

It communicates with the backend through HTTP requests to the `/api` endpoints.

The frontend includes:

- Registration and login screens.
- Course listing and course details.
- Lesson reading and completion.
- Coding exercise interface.
- Draft saving and code submission.
- Student dashboard.
- AI tutor and conversation history.

Authenticated application state is restored by checking the current session. Navigation state is also maintained through browser URL hashes.

## 12. Security Measures

The current implementation includes several security controls:

- Password hashing with bcrypt.
- JWT-based authentication.
- HttpOnly authentication cookies.
- Zod request validation.
- Helmet security headers and Content Security Policy.
- Authentication middleware for protected APIs.
- Rate limiting for authentication and AI endpoints.
- Restricted Docker execution for student code.
- Hidden test-case protection.
- User-scoped AI conversation history.
- Environment-based secret configuration.

## 12.1 Server Binding and Shutdown

The server binds to `127.0.0.1` by default in development and `0.0.0.0` by default when `NODE_ENV=production`. `HOST` can override the bind address.

When deployed behind a trusted reverse proxy, configure `TRUST_PROXY_HOPS` to the exact number of trusted proxy hops. Do not enable proxy trust without confirming the deployment topology, because Express uses the forwarded client address for rate limiting.

The process handles `SIGINT` and `SIGTERM` by stopping new connections, allowing active requests to finish, and closing the SQLite connection. A 10-second forced shutdown deadline prevents indefinite termination.

## 13. Configuration and Local Development

The application uses environment variables for sensitive and environment-specific configuration.

The `.env.example` file provides the configuration template.

Important settings include:

- JWT_SECRET
- PORT
- NODE_ENV
- DATABASE_PATH
- OLLAMA_MODEL
- OLLAMA_TIMEOUT_MS
- Python sandbox configuration, where applicable.

Install dependencies:

```bash
npm install
```

Start the application:

```bash
npm start
```

The default application address is:

```text
http://localhost:5000
```

Python execution additionally requires Docker and the configured Python sandbox image.

## 14. Current Implementation Scope and Limitations

This document describes the implementation represented by the current source code.

The following distinctions are important:

- The current frontend is a single-page HTML, CSS, and JavaScript application.
- The backend uses SQLite rather than a separate database server.
- Python execution depends on Docker.
- AI tutoring depends on a running local Ollama service and installed model.
- `npm test` runs the Docker-independent Node.js validation suite. Docker-backed runner, isolation, security, and grading tests are exposed as separate npm scripts and must be run on a machine with Docker available.
- This document does not claim that unimplemented instructor administration, course authoring, or production deployment workflows are complete.

## 15. Related Documentation

- `DEVELOPMENT_HISTORY.md` — reconstructed development milestones and surviving backup evidence.
- `ARCHITECTURE.md` — current system structure, components, APIs, and technical design.

## Integrated candidate delta

Express and SQLite remain the application architecture. `src/database/migrations.js` is the forward-only upgrade layer. `platformRoutes.js` supplies role- and resource-scoped APIs; `public/platform.js` renders real-data views using text nodes. `aiProvider.js` separates the provider call from tutoring logic. `accountMail.js` defines an optional HTTPS delivery boundary. Python output remains untrusted; only the server compares it with expected results. See SECURITY.md for the remaining sandbox boundary limitations and PROJECT_ROADMAP.md for unfinished capabilities.
