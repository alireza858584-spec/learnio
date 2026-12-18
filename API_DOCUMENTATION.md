# Learnio — API Documentation

## 1. Overview

Learnio provides a REST-style JSON API for authentication, courses, lessons, programming exercises, student dashboards, and AI-assisted learning.

### Base URL

```text
http://localhost:5000/api
```

### Technology

- Node.js
- Express.js
- SQLite
- JSON request and response bodies
- JWT-based authentication
- HttpOnly authentication cookies
- Docker-based Python execution
- Local Ollama API for AI tutoring

### General conventions

- Request bodies use JSON.
- Responses use JSON unless otherwise specified.
- Protected endpoints require an authenticated session.
- Resource identifiers are supplied as URL parameters.
- Dates are returned using database timestamp values.

---

## 2. Authentication

Authentication uses a JWT stored in an HttpOnly cookie named `learnio_token`.

The cookie configuration includes:

- HttpOnly: enabled
- SameSite: Strict
- Secure: enabled in production
- Path: `/`
- Maximum age: 2 hours

The frontend should use cookie-based requests rather than storing the authentication token in JavaScript-accessible storage.

### 2.1 Register

`POST /api/auth/register`

Creates a new student account.

Authentication: Not required.

Request body:

```json
{
  "name": "Student Name",
  "email": "student@example.com",
  "password": "securePassword123"
}
```

Validation:

- Name: 2–80 characters.
- Email: valid email address, maximum 254 characters.
- Password: 8–72 characters.

Successful response: `201 Created`

```json
{
  "message": "Account created successfully",
  "user": {
    "id": "user-id",
    "name": "Student Name",
    "email": "student@example.com",
    "role": "student",
    "xp": 0,
    "level": 1
  }
}
```

Possible errors:

- `400` — Invalid registration data.
- `409` — An account with this email already exists.

Registration creates student accounts. It does not provide public instructor or administrator registration.

### 2.2 Login

`POST /api/auth/login`

Authenticates an existing user.

Authentication: Not required.

Request body:

```json
{
  "email": "student@example.com",
  "password": "securePassword123"
}
```

Successful response: `200 OK`

```json
{
  "message": "Login successful",
  "user": {
    "id": "user-id",
    "name": "Student Name",
    "email": "student@example.com",
    "role": "student",
    "xp": 100,
    "level": 2
  }
}
```

A successful login sets the authentication cookie.

Possible errors:

- `400` — Invalid login data.
- `401` — Invalid email or password.

### 2.3 Get Current User

`GET /api/auth/me`

Returns the authenticated user's account information.

Authentication: Required.

Successful response: `200 OK`

```json
{
  "user": {
    "id": "user-id",
    "name": "Student Name",
    "email": "student@example.com",
    "role": "student",
    "xp": 100,
    "level": 2
  }
}
```

Possible errors:

- `401` — Missing, invalid, or expired authentication.

### 2.4 Logout

`POST /api/auth/logout`

Clears the authentication cookie.

Authentication: Not required by the route.

Successful response: `200 OK`

```json
{
  "message": "Logged out successfully"
}
```

---

## 3. Courses and Lessons

All course endpoints require authentication.

Base path:

`/api/courses`

### 3.1 List Published Courses

`GET /api/courses`

Returns published courses and the current user's enrollment and lesson progress.

Authentication: Required.

Successful response: `200 OK`

```json
{
  "courses": [
    {
      "id": "course-id",
      "title": "Python Fundamentals",
      "slug": "python-fundamentals",
      "description": "Learn Python programming.",
      "language": "python",
      "difficulty": "beginner",
      "totalLessons": 10,
      "completedLessons": 3,
      "isEnrolled": true,
      "progressPercent": 30
    }
  ]
}
```

### 3.2 Get Course Details

`GET /api/courses/:id`

Returns a published course, its lessons, lesson completion status, and published exercises.

Authentication: Required.

Path parameters:

- `id`: Course identifier.

Successful response: `200 OK`

```json
{
  "course": {
    "id": "course-id",
    "title": "Python Fundamentals",
    "slug": "python-fundamentals",
    "description": "Learn Python programming.",
    "language": "python",
    "difficulty": "beginner",
    "isEnrolled": true,
    "enrolledAt": "2026-11-23 10:00:00",
    "totalLessons": 10,
    "completedLessons": 3,
    "progressPercent": 30,
    "lessons": [
      {
        "id": "lesson-id",
        "title": "Introduction to Python",
        "content": "Lesson content...",
        "position": 1,
        "isCompleted": true,
        "completedAt": "2026-11-23 10:00:00",
        "exerciseCount": 1,
        "exercises": [
          {
            "id": "exercise-id",
            "title": "Calculate the Sum",
            "description": "Write a function to calculate a sum.",
            "language": "python",
            "xp_reward": 50
          }
        ]
      }
    ]
  }
}
```

Possible errors:

- `404` — Course not found.

### 3.3 Enroll in a Course

`POST /api/courses/:id/enroll`

Enrolls the authenticated student in a published course.

Authentication: Required.

Role: Student only.

Path parameters:

- `id`: Course identifier.

Request body: Not required.

Successful response:

`201 Created` for a new enrollment.

```json
{
  "message": "Successfully enrolled in the course.",
  "isEnrolled": true
}
```

`200 OK` if the student is already enrolled.

Possible errors:

- `403` — Only students can perform this action.
- `404` — Course not found.

### 3.4 Complete a Lesson

`POST /api/courses/:id/lessons/:lessonId/complete`

Marks a lesson as completed and returns updated course progress.

Authentication: Required.

Role: Student only.

Path parameters:

- `id`: Course identifier.
- `lessonId`: Lesson identifier.

Request body: Not required.

Successful response: `200 OK`

```json
{
  "message": "Lesson marked as completed.",
  "lessonId": "lesson-id",
  "completedAt": "2026-11-23 10:00:00",
  "progress": {
    "totalLessons": 10,
    "completedLessons": 4,
    "progressPercent": 40
  }
}
```

Possible errors:

- `403` — Student must enroll before completing lessons.
- `403` — Only students can perform this action.
- `404` — Lesson not found in the specified course.

---

## 4. Programming Exercises

All exercise endpoints require authentication.

Base path:

`/api/exercises`

### 4.1 Get Exercise

`GET /api/exercises/:id`

Returns exercise details, the student's saved draft, and progress information.

Authentication: Required.

Path parameters:

- `id`: Exercise identifier.

Successful response: `200 OK`

```json
{
  "exercise": {
    "id": "exercise-id",
    "course_id": "course-id",
    "lesson_id": "lesson-id",
    "title": "Calculate the Sum",
    "description": "Implement a function that calculates a sum.",
    "language": "python",
    "function_name": "calculate_sum",
    "starter_code": "def calculate_sum(a, b):\n    pass",
    "xp_reward": 50,
    "time_limit_ms": 3000,
    "public_test_count": 2
  },
  "draft_code": null,
  "progress": {
    "attempts": 0,
    "bestScore": 0,
    "completed": false,
    "failedAttempts": 0,
    "maximumFailedAttempts": 3,
    "remainingAttempts": 3
  }
}
```

Possible errors:

- `404` — Exercise not found.

Hidden test cases are not included in the exercise response. During grading, each test case is executed in a separate Docker container and workspace; a submission receives only the arguments for the current case. Expected values and other test inputs remain outside the container.

### 4.2 Save Exercise Draft

`PUT /api/exercises/:id/draft`

Saves or updates the student's code draft.

Authentication: Required.

Request body:

```json
{
  "code": "def calculate_sum(a, b):\n    return a + b"
}
```

Validation:

- Code must be a string.
- Maximum length: 20,000 characters.

Successful response: `200 OK`

```json
{
  "success": true,
  "message": "Draft saved successfully."
}
```

Possible errors:

- `400` — Invalid source code or code exceeds the size limit.
- `404` — Exercise not found.

### 4.3 Submit Exercise

`POST /api/exercises/:id/submit`

Submits code for automated evaluation.

Authentication: Required.

Role: Student only.

Request body:

```json
{
  "code": "def calculate_sum(a, b):\n    return a + b"
}
```

Validation:

- Code must be a non-empty string.
- Maximum length: 20,000 characters.
- The exercise must be published.
- The exercise language must be supported.
- A valid function name must be configured.

The current implementation supports Python exercise execution.

Successful response: `200 OK`

```json
{
  "submissionId": "submission-id",
  "exerciseId": "exercise-id",
  "status": "passed",
  "testsPassed": 4,
  "totalTests": 4,
  "publicResults": [],
  "hiddenTests": {
    "passed": 2,
    "total": 2
  },
  "executionMs": 120,
  "stdout": "",
  "stderr": "",
  "xpAwarded": 50,
  "totalXp": 150,
  "level": 2,
  "attempts": 1,
  "bestScore": 100,
  "completed": true,
  "failedAttempts": 0,
  "remainingAttempts": 3,
  "maximumFailedAttempts": 3
}
```

The values above are illustrative. Actual test results depend on the exercise configuration and submitted code.

Possible errors:

- `400` — Missing code, invalid code, unsupported language, or incomplete exercise configuration.
- `403` — Only students can submit exercise solutions.
- `404` — Exercise not found.
- `409` — Exercise already completed.
- `429` — Maximum failed attempts reached.
- `500` — Incomplete exercise configuration.

The system:

1. Records each submission.
2. Executes the submitted Python code through the grading service.
3. Evaluates public and hidden test cases.
4. Updates the student's progress and best score.
5. Awards XP when the exercise is successfully completed.
6. Tracks failed attempts and remaining attempts.

A maximum of three failed, error, or timeout attempts is enforced for each exercise.

Hidden test details are not exposed through the public results.

---

## 5. Student Dashboard

### 5.1 Get Dashboard

`GET /api/dashboard`

Returns the authenticated student's learning statistics, course progress, and recent exercise activity.

Authentication: Required.

Successful response: `200 OK`

```json
{
  "user": {
    "id": "user-id",
    "name": "Student Name",
    "xp": 150,
    "level": 2
  },
  "stats": {
    "xp": 150,
    "level": 2,
    "completedExercises": 2,
    "totalExercises": 10,
    "totalAttempts": 5,
    "totalCourses": 3,
    "coursesInProgress": 1,
    "coursesCompleted": 1
  },
  "courses": [
    {
      "id": "course-id",
      "title": "Python Fundamentals",
      "language": "python",
      "difficulty": "beginner",
      "totalLessons": 10,
      "completedLessons": 4,
      "totalExercises": 5,
      "completedExercises": 2,
      "attemptedExercises": 3,
      "progressPercent": 40,
      "status": "in_progress"
    }
  ],
  "recentActivity": [
    {
      "exerciseTitle": "Calculate the Sum",
      "courseTitle": "Python Fundamentals",
      "status": "passed",
      "testsPassed": 4,
      "totalTests": 4,
      "xpAwarded": 50,
      "createdAt": "2026-11-23 10:00:00"
    }
  ]
}
```

Course status values:

- `not_started`
- `in_progress`
- `completed`

Recent activity returns up to eight submissions, ordered from newest to oldest.

Possible errors:

- `401` — Authentication required.
- `404` — User not found.

---

## 6. AI Tutor

All AI endpoints require authentication.

Base path:

`/api/ai`

Rate limit:

- 20 requests per 10 minutes per applicable rate-limit identity.
- Standard rate-limit headers are enabled.
- Exceeding the limit returns `429 Too Many Requests`.

### 6.1 Send a Message

`POST /api/ai/chat`

Sends a question to Learnio AI Tutor using the local Ollama API.

Authentication: Required.

Request body:

```json
{
  "message": "Can you explain Python functions?",
  "context": {
    "courseId": "course-id",
    "lessonId": "lesson-id",
    "exerciseId": "exercise-id"
  },
  "code": "def calculate_sum(a, b):\n    return a + b"
}
```

Fields:

- `message`: Required, non-empty string, maximum 4,000 characters.
- `context`: Optional object.
- `context.courseId`: Optional course identifier.
- `context.lessonId`: Optional lesson identifier; requires `courseId`.
- `context.exerciseId`: Optional exercise identifier.
- `code`: Optional student code, maximum 12,000 characters; requires a valid exercise context.

Learning context requirements:

- The referenced course must be published.
- The student must be enrolled in the course.
- The lesson must belong to the selected course.
- The exercise must be published and belong to the selected course and lesson when those identifiers are supplied.

Successful response: `200 OK`

```json
{
  "answer": "A function is a reusable block of code...",
  "model": "openai/gpt-oss-120b"
}
```

Possible errors:

- `400` — Empty question, invalid context, invalid code, or message/code exceeding the size limit.
- `403` — Student is not enrolled in the required course.
- `404` — Referenced course, lesson, or exercise not found.
- `429` — AI rate limit exceeded.
- `502` — AI provider unavailable or returned an invalid response.
- `503` — AI service is not configured.

AI conversation messages are stored in the database after a successful response. The system retains up to 200 messages per user.

### 6.2 Get AI Chat History

`GET /api/ai/history`

Returns the authenticated user's saved AI conversation history.

Authentication: Required.

Successful response: `200 OK`

```json
{
  "messages": [
    {
      "id": 1,
      "role": "user",
      "content": "Can you explain Python functions?",
      "created_at": "2026-11-23 10:00:00"
    },
    {
      "id": 2,
      "role": "assistant",
      "content": "A function is a reusable block of code...",
      "created_at": "2026-11-23 10:00:01"
    }
  ]
}
```

Messages are returned in chronological order, with a maximum of 200 records.

Possible errors:

- `401` — Authentication required.
- `429` — AI rate limit exceeded.
- `500` — Could not load AI chat history.

---

## 7. Health Check

### 7.1 Application Health

`GET /api/health`

Checks application and database availability.

Authentication: Not required.

Successful response:

```json
{
  "status": "ok",
  "application": "Learnio",
  "database": "connected"
}
```

The database field may indicate an error if the database health check fails.

---

## 8. Authentication and Authorization

Protected endpoints use the authentication middleware.

The middleware:

1. Reads the `learnio_token` cookie.
2. Verifies the JWT using the configured `JWT_SECRET`.
3. Checks the token's issuer and expiration.
4. Retrieves the corresponding user from SQLite.
5. Attaches the authenticated user to the request.

The token issuer is `learnio`, and its lifetime is two hours.

Student-only operations:

- Enrolling in a course.
- Completing lessons.
- Submitting exercise solutions.

Course and exercise reading and draft-saving endpoints require authentication but do not explicitly enforce a student role in their route handlers.

---

## 9. HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Request successful |
| 201 | Resource created |
| 400 | Invalid request or validation error |
| 401 | Authentication required or invalid credentials |
| 403 | Insufficient permissions or enrollment required |
| 404 | Resource not found |
| 409 | Conflict, such as duplicate registration or completed exercise |
| 429 | Rate limit or failed-attempt limit exceeded |
| 500 | Internal server or configuration error |
| 502 | External AI service or grading-related upstream failure |
| 503 | Required service unavailable or not configured |

Error responses generally use JSON with an `error` field. Some endpoints also return a `message` or validation `details`.

---

## 10. Database and Data Ownership

The API uses SQLite with user-scoped records.

Important data relationships include:

- Users own their exercise submissions.
- Users own their saved exercise drafts.
- Users own their course enrollment records.
- Users own their lesson progress.
- Users own their exercise progress.
- Users own their AI conversation history.

User-specific data is retrieved using the authenticated user's ID rather than an ID supplied by the client.

---

## 11. Python Execution and Grading

Python submissions are evaluated through the grading service and Docker-based execution environment.

The execution environment applies restrictions including:

- Disabled network access.
- Memory limits.
- CPU limits.
- Process limits.
- Read-only filesystem.
- Dropped Linux capabilities.

The grading service evaluates configured test cases and separates public results from hidden test results.

The API does not expose hidden test inputs or expected answers.

---

## 12. Current API Scope and Limitations

The API documentation reflects the current implementation.

Current limitations and distinctions:

- Python is the currently supported execution language.
- JavaScript, Java, and SQL are educational topics but are not currently supported by the exercise execution endpoint.
- Public registration creates student accounts only.
- Instructor and administrator management workflows are not documented as completed APIs.
- No dedicated automated API test suite is currently configured.
- AI responses depend on a running local Ollama instance with the configured model.
- Python execution depends on Docker and the configured sandbox image.
- API responses shown in this document are illustrative examples; actual values depend on database content and execution results.

---

## 13. Related Documentation

- `README.md` — Project setup and usage instructions.
- `ARCHITECTURE.md` — System architecture and component design.
- `DEVELOPMENT_HISTORY.md` — Reconstructed development milestones and surviving backup evidence.
- `API_DOCUMENTATION.md` — API endpoints, request formats, responses, and authentication.

## Integrated candidate additions (supersedes older descriptions where overlapping)
- Auth: PATCH /api/auth/profile; POST /api/auth/password; POST /api/auth/password/reset/request and /confirm; POST /api/auth/email/verify/request and /confirm. Real email requires delivery configuration. Logout revokes the persisted session.
- Exercises: POST /api/exercises/:id/run runs only public cases, no graded attempt or XP. GET includes activity_type and question options (not private answer). Submit handles code/project and exact-text choice/output questions.
- Courses: GET /api/courses accepts q, difficulty, language.
- Platform prefix /api/platform: GET /learning, /projects, /notifications, /entitlements; POST /notifications/:id/read. Student POST /classrooms/join, GET /assignments, POST /assignments/:id/submit.
- Instructor/admin (classroom owner): GET/POST /classrooms, GET /classrooms/:id, POST /classrooms/:id/assignments, GET /classrooms/:id/assignments/:assignmentId/submissions, PUT /classrooms/:id/assignments/:assignmentId/feedback.
- Course author: GET/POST /author/courses, PATCH /author/courses/:id, POST /author/courses/:id/lessons, /exercises and /questions. Admin may edit any course; instructors only their own.
- Admin: GET /admin/overview, /admin/users?offset=0; PATCH /admin/users/:id; PUT /admin/users/:id/entitlements. No payment endpoint is enabled. Source schemas in platformRoutes.js define precise request bodies and validation.

### Course progress, achievements and membership
Course list, detail, completion response and dashboard expose `totalExercises`, `completedExercises`, `attemptedExercises`, `progressPercent` and `status` for published lesson-linked non-project exercises only. `/api/platform/learning` exposes persistent achievements with descriptions, progress, target and `unlockedAt`. `/api/platform/membership` returns the current plan, expiry, daily reply quotas, usage and remaining replies. Admin-only `GET` and `PUT /api/platform/admin/users/:id/membership` read/change access; PUT accepts `{plan:"free"}` or `{plan:"premium",days:30}` (1–365 days). Payments are disabled. UTC daily quota.

### Premium-only AI and seed repair
Free accounts have zero AI replies, even if a legacy AI_FREE_DAILY_LIMIT is configured. POST /api/ai/chat returns 403 with AI_PREMIUM_REQUIRED before calling Ollama; active Premium is limited by AI_PREMIUM_DAILY_LIMIT (default 100). Existing personal chat history remains readable. Membership includes aiEnabled. Built-in Python lesson exercises are restored idempotently on startup when missing and when their known lesson exists; existing activities are never overwritten.

### Instructor AI review (Premium)

`POST /api/platform/classrooms/:id/assignments/:assignmentId/submissions/:submissionId/ai-review`

Authentication: active instructor or admin who owns the classroom, with an active Premium entitlement. No request body is required; the server loads the saved submission and exercise. A successful response contains `advice`, `feedbackDraft` (possibly empty), `model`, `automatedScore`, `automatedStatus`, `advisoryOnly: true`, and `remaining`. It does not update the grade or save assignment feedback. Use the existing feedback PUT endpoint for an instructor-approved message. The AI response and feedback draft are not grades. Errors include 403 (role or membership), 404 (submission outside the owned classroom), 409 (grading not ready), 413 (review context too long), 429 (quota, rate limit or busy), and provider-related 502/503/504. The same daily Premium quota covers Tutor and review.
