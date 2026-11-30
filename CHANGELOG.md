# Changelog

All notable project changes are recorded here, newest first.

## [Unreleased] - 2026-11-30

### Added
- JWT-based account registration, login, and authenticated account retrieval.
- Password hashing and authentication validation.
- Question creation, listing, updating, and deletion under question sets.
- Player gameplay endpoints for current-question retrieval, answer submission, and leaderboards.
- Randomized question sequences and personalized answer-option ordering.
- Server-side question timers and answer evaluation.
- Response-time star scoring: 5, 3, 1, or 0 stars according to the approved scoring rules.
- Unit and API integration tests for authentication, gameplay, and scoring.
- Updated technical specification, user guide, and README.

### Changed
- Expanded the database structure to support questions and player answer attempts.
- Updated API documentation to describe the implemented features.
- Updated the technical specification with current test and coverage results.
- Updated the user guide to explain the gameplay flow and scoring system.

### Verified
- Latest Jest regression run (November 30, 2026): 14 suites and 93 tests passed, with no failures.
- Overall coverage: 89.66% statements, 66.12% branches, 89.47% functions, and 90.22% lines.
- Gameplay scoring utility: 100% statement, branch, function, and line coverage.
- Postman safe-run collection: 53 requests completed. The JUnit report recorded 116 test cases, with 0 failures and 0 errors.

## Project history (not published as tagged releases)

### 2026-11-29 - CI and server preparation
- Added the Weeks 12–18 course materials and project documentation templates.
- Added Render deployment configuration and administrator setup support.
- Added OpenAPI documentation and scripts for generating the API reference and data dictionary.
- Added cover-image upload support and static serving for uploaded images.
- Added GitHub Actions test-environment defaults.

### 2026-11-06 - Question-set and session management
- Added question-set CRUD operations.
- Added game-session creation and status validation.
- Added player joining and session player listing.
- Added role and ownership checks for protected operations.
- Improved API error handling and request validation.

### 2026-10-15 to 2026-10-16 - Project foundation
- Created the LibraQuest API project.
- Configured game metadata.
- Added the users, question_sets, game_sessions, and players database tables.
- Added initial LibraQuest seed data.
- Added the finished-game results endpoint for the Library Game Hub.

---

**Release status:** The package version is currently 1.0.0, but no Git release tag has been created yet. The changes under Unreleased have not been published as a release.
