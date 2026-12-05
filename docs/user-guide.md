# User Guide: LibraQuest API

This guide explains how players, hosts, and administrators interact with the LibraQuest backend.

**Local API base URL:** `http://localhost:3001/api/v1`
**Production API base URL:** `https://libraquest-api.onrender.com/api/v1`.
**API documentation:** Swagger UI is available at `/docs/` when the server is running.

## 1. Players

### Create an account

Send `POST /auth/register` with:

- `school_id`: format `0000-0000`.
- `full_name`: 2 to 100 characters.
- `email`: a valid email address.
- `password`: 8 to 72 characters, with at least one letter and one number.

New accounts receive the `player` role.

### Log in

Send `POST /auth/login` with your school ID and password. A successful login returns a JWT access token.

Use the token in protected requests:

`Authorization: Bearer YOUR_TOKEN`

Keep your token private.

### View your account

Send `GET /auth/me` with your Bearer token.

### Join a game

Send `POST /sessions/:code/players` with the six-digit session code in the URL and a nickname in the request body.

A returning account receives its existing seat instead of creating a duplicate. Players cannot join a started or closed session, a full session, or another running session while already participating in one.

### Gameplay and progress

Players can retrieve their current question, submit an answer, and view the session leaderboard through the gameplay API.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/sessions/:code/questions/current` | Retrieve the current question and its answer choices |
| POST | `/sessions/:code/questions/:position/answer` | Submit an answer for the current question |
| GET | `/sessions/:code/leaderboard` | View player rankings and accumulated scores |

The timer starts when the player first retrieves a question. The server measures response time and enforces the time limit. Questions 1–3 have a 30-second limit, questions 4–7 have a 25-second limit, and questions 8–10 have a 15-second limit.

### How stars are awarded

Correct answers earn stars based on how quickly they are submitted:

- **5 stars:** Answered within the first 25% of the time limit.
- **3 stars:** Answered after 25%, but within 50% of the time limit.
- **1 star:** Answered after 50%, but strictly before the time limit expires.
- **0 stars:** Incorrect answer or timeout.

The API saves each answer attempt, including its correctness, and updates the player's `total_stars` and `total_response_time`. Correctness is retained internally and is not returned in successful player-facing answer responses. A duplicate or stale answer submission is rejected with HTTP 409 (`QUESTION_NOT_CURRENT`). A player is marked as completed after all questions have been processed. The leaderboard orders players by total stars, then by lower total response time. Players with equal total stars share the same competition rank, and the next rank is skipped accordingly.

## 2. Hosts

Question-set endpoints require a `HOST` or `ADMIN` account.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/question-sets` | List accessible question sets |
| POST | `/question-sets` | Create a question set |
| GET | `/question-sets/:id` | View a question set |
| PATCH | `/question-sets/:id` | Update a question set |
| DELETE | `/question-sets/:id` | Delete a question set |
| POST | `/question-sets/:id/cover` | Upload a cover |

A question set has a title and subject, with optional description, grade level, public visibility, and cover image.

Hosts can manage their own sets. Administrators can manage all sets. Ownership is determined by the server using the authenticated account.

### Upload a cover

Send `POST /question-sets/:id/cover` using `multipart/form-data`. The file field must be named `cover`.

Only PNG and JPEG files are accepted. One file is allowed per request, with a maximum size of 1 MB. The server generates the filename.

### Create and manage a session

Send `POST /sessions` with a question-set ID. The server generates a six-digit join code.

A new session starts with status `LOBBY` and a default maximum capacity of 30 players.

The host or an administrator can change the status using `PATCH /sessions/:code`:

- `LOBBY` to `RUNNING`
- `RUNNING` to `CLOSED`

Other status transitions are not allowed.

## 3. Administrators

Administrators can perform host-level question-set and session operations, including managing resources owned by other hosts.

The initial administrator account can be created during server startup when `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` are configured in the deployment environment. The setup script checks whether the account already exists before creating it.

Configure these credentials securely as environment variables. Do not put them in source code or share them publicly.

The current API does not provide a general endpoint for changing user roles.

## 4. The Library Game Hub

The Library Game Hub retrieves finished game results through `GET /results`.

This endpoint requires the `X-Hub-Key` request header. Its value must match the server's configured Hub API key.

The optional `since` query parameter filters results to sessions whose ending time is later than the supplied timestamp.

Each finished session can include:

- Session code
- Start and end timestamps
- Player school ID
- Player nickname
- Player score
- Completion status

Results are ordered by score from highest to lowest, with nickname used as a secondary ordering rule. Completed players receive ranks. Players with equal scores share the same rank. The response also includes the top three completed players as the podium.

The API reads the scores and completion values saved by the gameplay service in player records. These values are updated as players submit answers and complete their questions.

## 5. Pagination

List endpoints that support pagination use the `page` and `limit` query parameters.

Example: `GET /question-sets?page=2&limit=10`

The default page is `1`, and the default limit is `10`.

Paginated responses contain a `data` array and a `meta` object with `page`, `limit`, `total`, and `pages` fields.

## 6. Error Responses
Errors use a JSON response with an `error` object containing `code` and `message` fields.
Some validation errors may also include a `details` field explaining which input needs correction.

Common errors include:

- `INVALID_CREDENTIALS`: The login credentials are incorrect.
- `FORBIDDEN`: The account is not allowed to perform the requested action.
- `SESSION_NOT_FOUND`: The requested session does not exist.
- `SESSION_NOT_JOINABLE`: The session is not accepting players.
- `SESSION_FULL`: The session has reached its player limit.
- `ALREADY_IN_GAME`: The player is already participating in another running session.
- `INVALID_FILE_TYPE`: The uploaded cover is not PNG or JPEG.
- `FILE_TOO_LARGE`: The uploaded cover exceeds 1 MB.
- `INTERNAL_ERROR`: An unexpected server error occurred.

For unexpected server errors, check the server logs. Do not expose private credentials or sensitive configuration values when reporting an issue.
