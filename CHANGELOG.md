# Changelog

All notable project changes are recorded here, newest first.

## [Unreleased] - 2026-12-05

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
- Updated in-game leaderboard ranking so players with equal total stars share competition ranks.
- Kept answer correctness in database records while omitting it from successful player-facing answer responses.
- Rejected duplicate or stale answer submissions with HTTP 409 (`QUESTION_NOT_CURRENT`).

### Verified
- Latest Jest regression run (December 5, 2026): 34 suites and 316 tests passed, with no failures.
- Focused gameplay and leaderboard regression run (December 5, 2026): 3 suites and 31 tests passed, with no failures.
- Latest Jest regression run (December 1, 2026): 33 suites and 304 tests passed, with no failures.
- Separate coverage-enabled Jest run (December 1, 2026): 33 suites and 291 tests passed, with no failures. Coverage: 99.03% statements (2,466/2,490), 96.00% branches (408/425), 100% functions (148/148), and 99.03% lines (2,466/2,490).
- Gameplay scoring utility: 100% statement, branch, function, and line coverage in the December 1 V8 coverage run.
- Postman safe-run collection: 53 requests completed. The November 30 historical JUnit report contains 116 test cases, with 0 failures and 0 errors. The successful December 1 runtime-key rerun recorded 123 assertions and 123 JUnit test cases across 53 request suites, with 0 failures and 0 errors.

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
