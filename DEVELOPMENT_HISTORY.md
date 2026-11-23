# Learnio - Development History

> This document reconstructs the development process of Learnio from available project backups, source code, and development conversation records.
>
> The dates below are approximate milestones, not original Git commit timestamps. Git was initialized on November 23, 2026, so earlier stages are documented retrospectively.

## Project Overview

Learnio is a web-based programming education platform designed to help learners study programming, practice coding exercises, track their progress, and receive AI-powered learning assistance.

The platform uses:
- Node.js and Express
- SQLite with better-sqlite3
- HTML, CSS, and JavaScript
- Docker-based Python code execution
- Groq API for AI-powered assistance

---

## Reconstructed Development Timeline

### 1. Initial Project Setup
**Date: Before November 17, 2026**  
**Status: Reconstructed from later project structure**

- Established the initial Learnio web application.
- Started building the frontend and backend structure.
- Introduced the main learning platform concept and its core pages.
- Began organizing the application into frontend, server, and database components.

*Note: The original initial source snapshot is unavailable.*

### 2. Initial User Interface and Authentication
**Date: November 17, 2026**  
**Status: Supported by surviving backups**

- Developed the initial dashboard and navigation interface.
- Worked on login and registration screens.
- Improved authentication-related page behavior and layout.
- Organized the main navigation sections of the platform.

### 3. Backend and Database Development
**Date: November 19, 2026**  
**Status: Supported by surviving source backups**

- Expanded the Express backend and API structure.
- Developed database initialization and data management.
- Added and improved course and exercise-related API functionality.
- Started integrating Python code execution into the exercise system.

### 4. Python Execution and Test Evaluation
**Date: November 19, 2026**  
**Status: Supported by surviving source backups**

- Developed the Python execution service.
- Added execution timeout handling.
- Improved test-case execution and result collection.
- Introduced batch execution to evaluate multiple test cases efficiently.
- Added Docker-based isolation for student code execution.

### 5. Exercise Submission and Attempt Management
**Date: November 21, 2026**  
**Status: Supported by surviving source backups**

- Expanded the exercise submission workflow.
- Added student submission tracking.
- Implemented failed-attempt counting.
- Introduced a maximum of three failed attempts.
- Added exercise progress tracking and XP-related updates.
- Improved handling of completed exercises and submission restrictions.

### 6. Dashboard and Learning Progress
**Date: November 21–22, 2026**  
**Status: Supported by surviving frontend and backend files**

- Reworked the dashboard to use dynamic data.
- Added completed exercise and total attempt statistics.
- Integrated course progress information.
- Added recent exercise activity.
- Replaced several static dashboard elements with API-driven content.

### 7. Dynamic Course Management
**Date: November 22, 2026**  
**Status: Supported by surviving frontend backups**

- Replaced hardcoded course cards with dynamically loaded courses.
- Connected the course listing interface to the backend API.
- Added dynamic course details.
- Integrated course enrollment information.
- Added dynamically generated lesson lists and course metadata.

### 8. Lesson Reader
**Date: November 22, 2026**  
**Status: Supported by surviving frontend backups**

- Created a dedicated lesson reading interface.
- Added dynamic lesson content rendering.
- Added previous and next lesson navigation.
- Introduced lesson completion controls.
- Added lesson progress indicators.

### 9. Practice Interface Integration
**Date: November 22, 2026**  
**Status: Partially supported by surviving backups and current source**

- Continued integrating coding exercises with the learning interface.
- Improved the connection between courses, lessons, and practice activities.
- Refined the exercise interface and related navigation.

### 10. AI Tutor Integration
**Date: November 22–23, 2026**  
**Status: Supported by current source and development records**

- Integrated the Groq API into the AI Tutor.
- Added authenticated AI chat endpoints.
- Connected the frontend chat interface to the backend.
- Added programming-focused AI assistance.
- Added course and lesson context to AI requests.
- Protected access to hidden exercise test cases.

### 11. Persistent AI Chat History
**Date: November 23, 2026**  
**Status: Supported by current source and development records**

- Added the `ai_chat_messages` database table.
- Implemented persistent storage for user and assistant messages.
- Added an authenticated chat history endpoint.
- Restored previous conversations after page refresh.
- Restricted conversation history to the authenticated user.
- Added a limit to retained messages.

### 12. Interface Refinement and Project Stabilization
**Date: November 22–23, 2026**  
**Status: Supported by surviving backups and current source**

- Fixed frontend encoding and corrupted symbols.
- Refined sidebar navigation.
- Improved page navigation and session restoration.
- Worked on dashboard progress accuracy.
- Improved frontend rendering and user experience.

---

## Git History Note

Git version control was initialized on November 23, 2026.

The first actual Git commit records the project state available at that time. Earlier development milestones in this document are reconstructed retrospectively from available evidence and should not be interpreted as original Git commits.

## Current Development Direction

Continue improving the student coding evaluation system, exercise workflow, dashboard accuracy, and AI-powered learning experience.
