# Technical Specification: LibraQuest API

**Version:** 1.0.0
**Project:** LibraQuest
**Developer:** Hubert Toquero (Nigafication)
**Course and Section:** CS 3-2
**Group:** Team 5
**Institution:** SorSU Bulan Campus

## 1. Purpose and Scope

LibraQuest is a speed-based library quiz game developed for the SorSU Bulan Campus library. It allows players to join game sessions using a six-digit game code. Hosts can prepare question sets and manage their game sessions, while administrators have access to administrative operations.

The LibraQuest API is the backend of the system. It handles user registration and login, password security, question-set management, session creation, player joining, and game-result retrieval through the Library Game Hub integration.

The SE1 scope covers the backend, database, API endpoints, authentication, authorization, gameplay logic, scoring, and automated testing. The API supports question retrieval, answer submission, server-side timers, score calculation, and leaderboard retrieval. The SE2 phase can build the frontend and connect its screens to these existing API endpoints.

## 2. Architecture

The application uses a layered architecture built with Node.js, Express, PostgreSQL, and Sequelize.

A typical request follows this process:

1. The client sends an HTTP request to an API route.
2. Middleware checks authentication, permissions, and request requirements.
3. Validators check and sanitize incoming data.
4. The controller receives the request and calls the appropriate service.
5. The service applies business rules and calls the repository when database access is needed.
6. The repository uses Sequelize models to read or change database records.
7. The controller sends the response, while the error handler formats errors consistently.

| Layer | Folder | Responsibility | Should not |
|---|---|---|---|
| Routes | `src/routes` | Defines API paths, HTTP methods, and middleware. | Contain business logic or database queries. |
| Validators | `src/validators` | Checks and sanitizes request parameters and body values. | Handle database operations or decide business permissions. |
| Controllers | `src/controllers` | Handles HTTP requests and responses and calls services. | Contain complex business rules or direct database queries. |
| Services | `src/services` | Applies business rules, authorization, and application logic. | Handle Express response formatting. |
| Repositories | `src/repositories` | Performs database queries and data access. | Handle HTTP requests or response formatting. |
| Models | `src/models` | Defines database tables, fields, and relationships. | Handle API routing or frontend behavior. |

## 3. Data

The database uses six main tables:

- `users` stores account information, school IDs, roles, and password hashes.
- `question_sets` stores question-set metadata and cover-image paths.
- `questions` stores questions, answer choices, and correct answers belonging to a question set.
- `game_sessions` stores session codes, hosts, statuses, timestamps, and player capacity.
- `players` stores each player's session seat, nickname, total stars, response time, and completion status.
- `player_question_attempts` stores each player's question attempt, selected answer, correctness, response time, and awarded stars.

See the [Data Dictionary](data-dictionary.md) for the field definitions and database details.

The database uses constraints to protect data integrity. These include unique account identifiers, foreign-key relationships between related records, and required fields. Sequelize models and migrations define the database structure. The constraint mapping in `src/errors/constraint-map.js` translates recognized database constraint errors into consistent API errors.

The database is managed using Sequelize migrations and seeders. Development and test environments use separate database configurations.

### Gameplay and scoring

The gameplay service assigns each player a randomized sequence of 10 questions and a personalized order of answer choices. The server checks submitted answers and measures response time using server-side timestamps. The timer starts when the player first retrieves the current question.

Question time limits are 30 seconds for questions 1–3, 25 seconds for questions 4–7, and 15 seconds for questions 8–10.

Correct answers receive stars based on the portion of the time limit used:

| Response time | Stars awarded |
|---|---:|
| Within the first 25% of the time limit | 5 |
| Over 25% and up to 50% | 3 |
| Over 50%, but strictly before the time limit | 1 |
| Incorrect answer or timeout | 0 |

The service saves each attempt, including correctness, and updates the player's total stars and total response time. Correctness is stored internally but is omitted from successful player-facing answer responses. Duplicate or stale answer submissions are rejected with HTTP 409 (`QUESTION_NOT_CURRENT`). A player is marked as completed after all assigned questions have been processed. The leaderboard orders players by total stars, then by lower total response time. Players with equal total stars share the same competition rank, and the next rank is skipped accordingly.

## 4. Security

| Concern | Implementation |
|---|---|
| Passwords | Passwords are hashed using bcryptjs. Plain-text passwords are not stored in the database. |
| Login and tokens | Users log in with their school ID and password. Successful login returns a JWT Bearer token. |
| Roles | Role middleware restricts host and administrator operations. Roles are normalized before comparison. |
| Input validation | express-validator checks request data, including school IDs, email addresses, passwords, question-set fields, and IDs. |
| Ownership | Services check whether a host owns a question set or session before allowing protected changes. |
| File uploads | Cover uploads accept PNG and JPEG files only, with a maximum size of 1 MB and one file per request. Uploaded filenames are generated by the server. |
| Browsers (CORS) | Only configured origins in `CORS_ORIGINS` are accepted. Multiple origins can be separated by commas. |
| Library Game Hub | The results endpoint requires the `X-Hub-Key` header. The key is configured through an environment variable. |

Passwords must be 8 to 72 characters long, contain at least one letter and one number, and must not exceed 72 bytes when encoded as UTF-8.

JWT secrets, database credentials, Hub keys, and administrator credentials are configured through environment variables. Secret values must not be committed to the repository.

## 5. Quality and Testing

The project uses Jest and Supertest for automated unit and HTTP API tests.

The latest regular full Jest regression run was completed on December 5, 2026:

- **Test suites passed:** 34
- **Tests passed:** 316
- **Failures:** 0

The focused gameplay and leaderboard regression run on December 5, 2026, also passed 3 suites and 31 tests, with no failures.

A separate coverage-enabled Jest run on December 1, 2026, passed 33 suites and 291 tests, with no failures. Its coverage results were:

- **Statement coverage:** 99.03% (2,466/2,490)
- **Branch coverage:** 96.00% (408/425)
- **Function coverage:** 100% (148/148)
- **Line coverage:** 99.03% (2,466/2,490)

The tests cover authentication, password handling, request validation, question-set operations, cover uploads, session behavior, gameplay scoring, API documentation, and Hub results. The gameplay scoring utility has 100% statement, branch, function, and line coverage.

The original Postman collection is available at `postman/libraquest-week11.postman_collection.json`. The separate safe-run collection, `postman/libraquest-week11.safe-run.postman_collection.json`, completed 53 requests. The original November 30 JUnit report contains 116 test cases, with 0 failures and 0 errors. A subsequent December 1 run initially recorded 3 failures in the Hub results suite. After using the runtime Hub key, the successful rerun recorded 123 JUnit test cases, with 0 failures and 0 errors across 53 request suites. Sixteen request suites had no assertions in the original report. The safe-run version omits a destructive delete request that could affect existing development data.

The official `npm run check` script was also run on December 1, 2026, against the isolated disposable database `libraquest_api_ci_audit`. All 27 checks passed, with 0 failures. The development and test databases were not targeted by this run.

## 6. Deployment

The project includes a Render Blueprint in `render.yaml`.

The planned deployment configuration contains:

- A Node.js web service named `libraquest-api`.
- A PostgreSQL database named `libraquest-db`.
- Singapore as the configured deployment region.
- `npm ci` as the build command.
- `npm run start:render` as the start command.
- `/api/v1/health` as the health-check endpoint.

The Render start command runs production migrations, attempts to create the initial administrator when the required environment variables are configured, and starts the API server.

Required deployment environment variables include `DATABASE_URL`, `HUB_API_KEY`, `JWT_SECRET`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and `ADMIN_PASSWORD`.

**Deployment status:** The API is deployed on Render at https://libraquest-api.onrender.com. The production health endpoint is https://libraquest-api.onrender.com/api/v1/health. Recorded production smoke checks include a successful health check, administrator login, and question-set CRUD operations. These checks confirm selected production functionality but do not represent comprehensive production, security, load, or gameplay testing.

The Render configuration currently specifies the free plan. Its resource limits and possible cold starts should be considered when testing the frontend.

## 7. Decisions and Their Reasons

| Decision | Reason | Alternative not taken |
|---|---|---|
| Use JWT authentication | Allows authenticated users to access protected API routes using Bearer tokens. | Using a temporary identity header as production authentication. |
| Separate routes, controllers, services, and repositories | Makes the code easier to maintain, test, and understand. | Putting all API and database logic inside route files. |
| Use database migrations | Keeps database changes organized and repeatable across environments. | Manually changing database tables without migration records. |
| Check resource ownership in services | Prevents one host from modifying another host's question sets or sessions. | Trusting IDs or ownership information sent by the client. |
| Restrict cover uploads | Reduces unwanted file types and limits upload size. | Accepting unrestricted files from clients. |
| Use a separate test database | Protects development data while automated tests run. | Running tests against the development database. |
