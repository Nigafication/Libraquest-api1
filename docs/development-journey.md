# Development Journey: LibraQuest API

**Student:** Hubert R. Toquero
**Section:** BSCS 2-2
**Project:** LibraQuest API
**Documentation updated:** November 30, 2026

This document records the development milestones using the available project files, Git history, and test evidence. Dates are based on available records. Work hours and historical pull-request links were not recorded, so they are not estimated or invented.

## M1 · Accounts, passwords and tokens

- **Dates worked:** November 29–30, 2026
- **Time spent:** Not recorded.
- **Goal:** Add secure user registration, login, and authenticated access to the API.
- **What I built:** Registration and login controllers and services, password hashing, JWT token handling, authentication validators, and the authenticated account endpoint.
- **Evidence:** Current implementation in `src/controllers/auth.controller.js`, `src/services/auth.service.js`, `src/security/password.js`, `src/security/token.js`, and `src/routes/auth.routes.js`. Commit `934b0f7` (`fix(auth): allow administrator school IDs during login`) records a related administrator-login correction. It does not represent the entire authentication implementation.
- **Problem I hit:** Authentication needed to work with the existing user roles and protected routes.
- **How I solved it:** Added current-user and required-user middleware, normalized role checks, and connected authentication to the API routes.
- **Decision I made and why:** Use JWT bearer tokens and hashed passwords instead of storing plain-text passwords. This protects credentials and allows authenticated requests without sending a password every time.
- **Changes to my design set:** Added password-related user data and authentication endpoints to the API documentation.
- **What I would explain to a classmate:** Password hashing protects stored passwords, while a JWT lets the server identify an authenticated user on later requests.

## M2 · The question bank

- **Dates worked:** November 29–30, 2026
- **Time spent:** Not recorded.
- **Goal:** Allow authorized users to manage question sets and their questions.
- **What I built:** Question creation, listing, updating, and deletion; question-set management; cover-image upload support; and database models and migrations for questions.
- **Evidence:** `src/services/question.service.js`, `src/controllers/question.controller.js`, `src/routes/question.routes.js`, `src/models/question.js`, and the question-related migrations. Commit `483ec60` (`feat: serve uploaded cover images`) records the cover-image serving work. Commit `df2dc3f` records installation of the Weeks 12–18 kit. The current question-bank implementation is not fully represented by a dedicated milestone commit.
- **Problem I hit:** The question bank needed to fit the existing question-set ownership and authorization rules.
- **How I solved it:** Connected question routes under their question-set routes and applied the existing role and ownership checks.
- **Decision I made and why:** Keep questions under question sets so that each question belongs to an organized collection instead of being managed as an unrelated record.
- **Changes to my design set:** Expanded the database design to include the `questions` table and its relationship to question sets.
- **What I would explain to a classmate:** A question set groups related questions, while authorization determines who can manage that content.

## M3 · Gameplay

- **Dates worked:** November 30, 2026
- **Time spent:** Not recorded.
- **Goal:** Implement the player question-and-answer flow and calculate scores on the server.
- **What I built:** Current-question retrieval, answer submission, randomized question sequences, personalized answer-option ordering, server-side timers, answer checking, player completion tracking, and leaderboards.
- **Evidence:** `src/services/gameplay.service.js`, `src/services/leaderboard.service.js`, `src/utils/gameplay-scoring.js`, `src/config/gameplay.js`, and `tests/api/gameplay.api.test.js`. The gameplay implementation is present in the current working tree and is not represented by a dedicated commit in the available history.
- **Problem I hit:** Answer time and score calculation needed to be consistent and controlled by the server.
- **How I solved it:** Used server timestamps to calculate response time and checked submitted answers against the original correct option.
- **Decision I made and why:** Use a 30-second limit for questions 1–3, 25 seconds for questions 4–7, and 15 seconds for questions 8–10. Correct answers receive 5 stars within the first 25% of the time limit, 3 stars after 25% and within 50%, and 1 star after 50% but strictly before the limit. Incorrect answers and timeouts receive 0 stars.
- **Changes to my design set:** Added player question attempts and stored answer details, response times, correctness, and awarded stars.
- **What I would explain to a classmate:** The server should calculate the score and verify the answer so players cannot decide their own results.

## M4 · Automated tests and server preparation

- **Dates worked:** November 29–30, 2026
- **Time spent:** Not recorded.
- **Goal:** Check the API behavior and prepare the project for automated testing.
- **What I built:** Unit tests, API integration tests, gameplay scoring boundary tests, and GitHub Actions test-environment configuration.
- **Evidence:** The latest Jest run on November 30 passed 14 suites and 93 tests, with no failures. Latest coverage: statements 89.66%, branches 66.12%, functions 89.47%, and lines 90.22%. The coverage output is in `coverage/audit-20261130/`. Commit `6c8fd72` (`fix(ci): provide test defaults for GitHub Actions`) records the CI test-default correction.
- **Problem I hit:** The application needed to run correctly in the test environment, including its middleware and database configuration.
- **How I solved it:** Fixed the missing CORS middleware registration, corrected role normalization, and added test defaults for GitHub Actions.
- **Decision I made and why:** Keep automated tests isolated from the development database. The Jest setup rebuilds the test database, so test commands must target the test environment.
- **Changes to my design set:** Added test coverage for authentication, question management, and gameplay behavior.
- **What I would explain to a classmate:** Unit tests check smaller parts of the application, while API tests check how routes, middleware, services, and the database work together.

## M5 · API documentation and deployment

- **Dates worked:** November 29–30, 2026
- **Time spent:** Not recorded.
- **Goal:** Make the API easier to understand, test, and prepare for deployment.
- **What I built:** OpenAPI documentation, Swagger UI routing, API-reference and data-dictionary generation scripts, environment configuration, and Render deployment configuration.
- **Evidence:** `src/docs/openapi.yaml`, `src/routes/docs.routes.js`, `docs/api-reference.md`, `docs/data-dictionary.md`, and `render.yaml`. Commit `df2dc3f` records installation of the Weeks 12–18 kit. Commit `ccf4e6a` records the Render Blueprint configuration, and commit `aaa6149` records additional Render deployment preparation.
- **Problem I hit:** Documentation needed to reflect the implemented endpoints rather than the earlier planned features.
- **How I solved it:** Updated the README, technical specification, and user guide to describe the current authentication, question-bank, and gameplay routes.
- **Decision I made and why:** Use OpenAPI to describe the API in a consistent format. Selected production checks were performed, including health, administrator login, and question-set CRUD operations. These checks do not represent a complete production security, load, or gameplay test.
- **Changes to my design set:** Updated the API reference, data dictionary, technical specification, and user guide.
- **What I would explain to a classmate:** API documentation describes the available routes, expected requests, and responses so another developer can use the backend correctly.

## M6 · The SE1 portfolio and the release

- **Dates worked:** November 29–30, 2026
- **Time spent:** Not recorded.
- **Goal:** Prepare the project files and documentation for the SE1 handoff.
- **What I built:** Updated README, technical specification, user guide, SE2 handoff, changelog, API reference, data dictionary, and six project diagrams.
- **Evidence:** Documentation files under `docs/`, `README.md`, and `CHANGELOG.md`. Six diagrams are available in PNG and SVG formats under `docs/diagrams/`. The current documentation updates are not yet committed. The remote currently advertises `main` and `feature/auth`, but no Git tags. No pull requests are currently visible in the repository.
- **Problem I hit:** Some older documentation described features as unfinished even though they had already been implemented.
- **How I solved it:** Compared the documentation with the current routes, services, database structure, and test results, then updated the outdated sections.
- **Decision I made and why:** Keep unfinished release and deployment items clearly identified instead of claiming that they are complete.
- **Changes to my design set:** Updated the project documentation to match the current implementation.
- **What I would explain to a classmate:** A portfolio should describe what the application actually does and include evidence that supports its claims.

## M7 · The Test Report

- **Dates worked:** November 30, 2026
- **Time spent:** Not recorded.
- **Goal:** Gather test evidence for the API and record the results accurately.
- **What I built:** Jest unit and API integration tests, code coverage evidence, a safe Postman collection, and the updated Test Report PDF.
- **Evidence:** The latest Jest run passed 14 suites and 93 tests. Coverage was 89.66% for statements, 66.12% for branches, 89.47% for functions, and 90.22% for lines. The Postman safe-run collection completed 53 requests. Its JUnit report recorded 116 test cases, with 0 failures and 0 errors. The collection intentionally excludes a destructive request that could affect existing development data. The updated report is saved as `docs/test-report.pdf`.
- **Problem I hit:** Some requests in the original Postman collection could modify or delete existing development records.
- **How I solved it:** Used a separate safe-run collection that omitted the risky delete request while leaving the original collection untouched.
- **Decision I made and why:** Protect existing development data while collecting API test evidence. Report only the checks that were actually performed and distinguish local evidence from production verification.
- **Changes to my design set:** Updated the Test Report with the latest test and coverage results.
- **What I would explain to a classmate:** Test evidence should show what was actually tested and passed. A passing local test suite does not prove that every production behavior has been tested.

### Verified commit references

The following six commits are ahead of `main` on the current `feature/auth` branch:

| Commit | Date | Description |
|---|---|---|
| `df2dc3f` | November 29, 2026 | Install the Weeks 12–18 kit |
| `483ec60` | November 29, 2026 | Serve uploaded cover images |
| `6c8fd72` | November 29, 2026 | Provide test defaults for GitHub Actions |
| `ccf4e6a` | November 30, 2026 | Configure Render Blueprint |
| `aaa6149` | November 30, 2026 | Prepare backend for Render |
| `934b0f7` | November 30, 2026 | Allow administrator school IDs during login |

These references document the commits visible in the current Git history. They should not be interpreted as separate milestone branches or pull requests.

### Evidence still to complete or verify

- Record actual work hours if reliable records become available.
- Verify and document the required milestone pull requests. No pull requests are currently visible in the repository.
- Create and verify an annotated Git tag and published GitHub release when the project is ready and release approval is given.
- Complete and capture remaining required Test Report evidence, including Swagger UI authorization and browser-based security checks, where required by the course rubric.
- Retain the distinction between selected production smoke tests and comprehensive production verification.
- Commit the remaining portfolio and documentation changes after reviewing them.
- Prepare the repository and release links and the final Test Report PDF for submission.
