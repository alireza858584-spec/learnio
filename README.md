# Learnio

Learnio is a web-based programming education platform that helps learners study programming through structured courses, interactive coding exercises, automated code evaluation, and AI-assisted guidance.

## Features

- User authentication and protected access
- Programming courses, lessons, and exercises
- Multiple exercise types and code-writing challenges
- Automated Python code evaluation
- Docker-based Python execution sandbox
- AI Tutor powered by the Groq API
- Student progress tracking and XP-based gamification
- SQLite database for persistent application data

## Technology Stack

- **Backend:** Node.js, Express 5
- **Database:** SQLite with better-sqlite3
- **Frontend:** HTML, CSS, JavaScript
- **Authentication:** JSON Web Tokens and bcrypt
- **Code Execution:** Docker and Python 3.12
- **AI Integration:** Groq API
- **Validation:** Zod

## Requirements

- Node.js 22 or later
- npm
- Docker Desktop
- A Groq API key (required for AI Tutor)

## Installation

1. Clone or download this repository.
2. Open a terminal in the project directory.
3. Install dependencies:

   npm install

4. Create your local environment file:

   Copy-Item .env.example .env

5. Open `.env` and configure the required environment variables.

6. Build the Python sandbox image:

   docker build -t learnio-python-sandbox:1.0 ./sandbox/python

7. Start the development server:

   npm run dev

8. Open the application:

   http://localhost:5000

For production-style startup, use `npm start`.

## Environment Variables

| Variable | Description |
|---|---|
| PORT | Server port (default: 5000) |
| NODE_ENV | Application environment |
| JWT_SECRET | Secret used to sign authentication tokens |
| DATABASE_PATH | SQLite database file path |
| GROQ_API_KEY | API key for Groq AI services |
| GROQ_MODEL | Groq model used by the AI Tutor |
| PYTHON_SANDBOX_IMAGE | Docker image used for Python execution |

Never commit your actual `.env` file or expose API keys and authentication secrets.

## Python Execution Sandbox

Learnio executes submitted Python code inside a Docker container.

The sandbox is configured with security restrictions, including:

- Disabled network access
- Memory and CPU limits
- Process limits
- Read-only filesystem
- Dropped Linux capabilities
- No-new-privileges security option
- Execution timeouts

Build the image before using Python code execution.

## API Overview

The application exposes the following API areas:

| Endpoint | Purpose |
|---|---|
| `/api/auth` | Authentication |
| `/api/courses` | Course data |
| `/api/exercises` | Exercise operations and submissions |
| `/api/dashboard` | Student dashboard |
| `/api/ai` | AI Tutor and conversation history |
| `/api/health` | Server health check |

See [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for endpoint details.

## Project Documentation

- [System Architecture](ARCHITECTURE.md)
- [API Documentation](API_DOCUMENTATION.md)
- [Development History](DEVELOPMENT_HISTORY.md)

## Tests

The `tests/` directory contains individual diagnostic and test scripts for the Python runner, Docker execution, grading service, and security restrictions.

The current `npm test` script is a placeholder. The individual scripts should be run separately according to their requirements.

## Current Limitations

- AI Tutor functionality requires a valid Groq API key and internet access.
- Python execution requires Docker Desktop and the configured sandbox image.
- The automated test scripts have not yet been integrated into a unified test suite.

## License

ISC. See the project package metadata for license information.
