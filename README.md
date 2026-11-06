# LibraQuest API

Backend API for **LibraQuest**, a speed-based library quiz game for the SorSU Bulan Campus library. This is the Team 5 (CS 3-2) build by Hubert Toquero (Nigafication).

## Tech stack

Node.js 22+, Express 5, PostgreSQL 16+, Sequelize 6, and `express-validator` for request validation.

## Setup

```bash
git clone https://github.com/Nigafication/Libraquest-api1.git
cd Libraquest-api1
npm install
cp .env.example .env
# Put your local PostgreSQL password in .env only.
npm run db:create
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

For a clean development database reset, use `npm run db:reset`. It drops and recreates the development schema, then runs every migration and seed.

## Demo identity for Week 11

Until Week 12 authentication is implemented, protected routes use the temporary header:

```text
X-Demo-User: SOR-0001
```

Seeded hosts are `SOR-0001` and `SOR-0005`. Seeded players are `SOR-0002` through `SOR-0004`, plus free test player `SOR-0006`. This header is only a development stand-in and must not be used as production security.

## Endpoints

Base URL: `http://localhost:3001/api/v1`

### Week 10 Hub Contract

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | API and database health |
| GET | `/game-info` | LibraQuest metadata |
| GET | `/results` | Finished game results; requires `X-Hub-Key` |

### Week 11 question-set CRUD

All question-set endpoints require a seeded host or admin in `X-Demo-User`. Hosts can list and manage their own sets; admins can manage all sets. Players receive `403`.

| Method | Path | Success |
|---|---|---|
| GET | `/question-sets` | `200` array |
| POST | `/question-sets` | `201` new set |
| GET | `/question-sets/:id` | `200` one set |
| PATCH | `/question-sets/:id` | `200` changed set |
| DELETE | `/question-sets/:id` | `204` empty response |

Question-set fields are `title` (3–80 characters), optional `subject` (up to 50), optional `description` (up to 1000), optional `grade_level` (up to 20), and optional strict boolean `is_public`. The caller always owns a newly created set; `host_id` in a request body is ignored.

### Week 11 sessions and joining

| Method | Path | Success |
|---|---|---|
| POST | `/sessions` | `201`, server-generated six-digit code |
| GET | `/sessions/:code` | `200` session |
| PATCH | `/sessions/:code` | `200`, change to `RUNNING` or `CLOSED` |
| POST | `/sessions/:code/players` | `201` new seat, `200` rejoin |
| GET | `/sessions/:code/players` | `200` player list |

Session creation and status changes require the session host or an admin. Joining requires any known user. A returning account receives its original seat and score. A player cannot join a second running game, a closed/started lobby, a full game, or reuse another player’s nickname.

## Error format

Every client-visible error uses one shape:

```json
{ "error": { "code": "VALIDATION_FAILED", "message": "..." } }
```

Validation failures are `400`, missing demo identity is `401`, wrong roles or ownership are `403`, missing resources are `404`, and database/business conflicts are `409`. Invalid JSON is returned as `400 INVALID_JSON`.

## What completed means

For the Hub results endpoint, a player is completed when the player record has `completed = true`. Week 11 joining does not answer questions or change scores; question answering and scoring are scheduled for Week 13.

## Database tables

- `users` — seeded host and player accounts.
- `question_sets` — host-managed LibraQuest set metadata.
- `game_sessions` — game codes, host, status, timestamps, and capacity.
- `players` — one account seat per session, nickname, stars, and completion state.

## Database scripts

| Command | What it does |
|---|---|
| `npm run db:migrate` | Runs pending migrations |
| `npm run db:seed` | Loads deterministic seed data |
| `npm run db:reset` | Wipes the development schema, migrates, and reseeds |
| `npm run db:check` | Counts rows in every table |
| `npm run check` | Runs the instructor’s Week 10 automatic check |
