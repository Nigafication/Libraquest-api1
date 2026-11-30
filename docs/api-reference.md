# API reference: LibraQuest API 1.0.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`. Base URL: `/api/v1`. Try every endpoint in Swagger UI at `/api/v1/docs/`.

Every error answers `{ "error": { "code": "...", "message": "..." } }`. "Login" means the header `Authorization: Bearer <token>`.

## Hub Contract

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/health` | Is the API up, and can it reach the database? | nothing | 200, 503 |
| GET | `/game-info` | What the Hub shows about this game | nothing | 200 |
| GET | `/results` | Finished games, every player, and the podium (rule 7) | X-Hub-Key | 200, 400, 401 |

## Accounts

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/auth/register` | Create a PLAYER account | nothing | 201, 400, 409 |
| POST | `/auth/login` | School ID and password in, a token out | nothing | 200, 400, 401 |
| GET | `/auth/me` | The account of the token | login | 200, 401 |

## Question Sets

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/question-sets` | List the authenticated host's question sets with pagination and sorting | login | 200, 400, 401, 403 |
| POST | `/question-sets` | Create a question set | login | 201, 400, 401, 403 |
| POST | `/question-sets/{id}/cover` | Upload or replace a question set cover image | login | 200, 400, 401, 403, 404, 413 |
| GET | `/question-sets/{id}` | Get a question set by ID | login | 200, 400, 401, 403, 404 |
| PATCH | `/question-sets/{id}` | Update a question set | login | 200, 400, 401, 403, 404 |
| DELETE | `/question-sets/{id}` | Delete a question set | login | 204, 401, 403, 404, 409 |

## Sessions

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions` | Create a new game session from an owned question set | login | 201, 400, 401, 403, 404 |
| GET | `/sessions/{code}` | Get public information about a game session | nothing | 200, 400, 404 |
| PATCH | `/sessions/{code}` | Start or close a game session | login | 200, 400, 401, 403, 404, 409 |

## Players

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/sessions/{code}/players` | List players and session information | nothing | 200, 400, 404 |
| POST | `/sessions/{code}/players` | Join a lobby using a player nickname | login | 200, 201, 400, 401, 404, 409 |
| GET | `/sessions/{code}/leaderboard` | Get the session leaderboard | nothing | 200, 400, 404 |

## Gameplay

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/sessions/{code}/questions/current` | Get the authenticated player's current question | login | 200, 401, 403, 404, 409 |
| POST | `/sessions/{code}/questions/{position}/answer` | Submit an answer for the current question | login | 200, 400, 401, 403, 404, 409 |

