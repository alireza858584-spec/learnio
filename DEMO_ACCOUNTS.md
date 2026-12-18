# Learnio demo accounts

These accounts are created by `node scripts/seed-demo-accounts.js` for local demos and grading.
Passwords use bcrypt hashes in the database and are never stored in plain text there.
Change the passwords with `DEMO_ADMIN_PASSWORD` / `DEMO_TUTOR_PASSWORD` before any public deployment.

| Role | Email | Password | What it can open |
| --- | --- | --- | --- |
| Admin | `admin@learnio.demo` | `Admin@Learnio2026` | Admin panel: platform stats, Premium purchase requests, Tutor upgrade requests, user roles/status/membership |
| Tutor (instructor) | `tutor@learnio.demo` | `Tutor@Learnio2026` | Instructor panel: classrooms, assignments, course authoring, AI review |

Both accounts are active and have a verified email address. Sign in at the normal login form.

## Checks for the Admin panel

1. Sign in as `admin@learnio.demo`.
2. Open **Admin panel**: statistics, audit events, Premium purchase requests, Tutor upgrade requests and user management load.
3. Approve or reject a Premium request and check that the learner's membership changes.
4. Approve a Tutor request and check that the learner becomes an Instructor after signing in again.
5. Change a user's role or status (the admin cannot change their own access).

## Checks for the Tutor (instructor) panel

1. Sign in as `tutor@learnio.demo`.
2. Open **Instructor panel**: create a classroom and copy its enrollment code.
3. Create a draft course, add a lesson, a code exercise or project, and a quiz question.
4. Sign in as a student, join the classroom with the code, and submit the assignment.
5. As the tutor, open **Manage classroom** → **Review submissions** and save feedback.
