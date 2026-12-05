# LibraQuest API

Backend API for **LibraQuest**, a speed-based library quiz game for the SorSU Bulan Campus library.

## Project information

- **Student:** Hubert R. Toquero
- **Project:** LibraQuest API
- **Technology:** Node.js, Express, PostgreSQL, Sequelize
- **API version:** 1.0.0
- **Repository:** https://github.com/Nigafication/Libraquest-api1

## Technology stack

- Node.js 22+
- Express 5
- PostgreSQL 16+
- Sequelize 6
- JSON Web Tokens (JWT)
- bcrypt password hashing
- express-validator
- Jest and Supertest
- Swagger UI and OpenAPI 3

## Local setup

### Requirements

Install Node.js, npm, and PostgreSQL before setting up the project.

### Installation

```bash
git clone https://github.com/Nigafication/Libraquest-api1.git
cd Libraquest-api1
npm install
```

### Environment configuration

Copy the example environment file:

```bash
cp .env.example .env
```

Configure the values in your local `.env` file:

- `NODE_ENV`
- `PORT`
- `DB_HOST`
- `DB_PORT`
- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`
- `HUB_API_KEY`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `CORS_ORIGINS`

Use your own local database credentials and a secure JWT secret. Never commit `.env` or share secret values.

### Database setup

Create the development database, run migrations, and load the seed data:

```bash
npm run db:create
npm run db:migrate
npm run db:seed
npm run db:check
```

### Start the API

```bash
npm start
```

The default local API base URL is:

```text
http://localhost:3001/api/v1
```

## Authentication and user roles

The API uses JWT authentication for protected routes. Register an account and log in to receive an authentication token. Send the token using the Bearer authorization scheme:

```text
Authorization: Bearer YOUR_TOKEN
```

Authentication endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Register a player account |
| POST | `/auth/login` | Log in and receive an access token |
| GET | `/auth/me` | Get the authenticated account |

The main user roles are:

- **PLAYER:** Joins game sessions and answers questions.
- **HOST:** Creates and manages question sets and hosts game sessions.
- **ADMIN:** Has administrative access to protected management operations.

Newly registered accounts receive the PLAYER role. Protected operations check the caller's authentication, role, and resource ownership where required.

## API endpoints

All endpoints below use the `/api/v1` prefix.

### Public and Hub endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Check API and database health |
| GET | `/game-info` | Retrieve LibraQuest game information |
| GET | `/results` | Retrieve finished game results for the Library Game Hub |

The results endpoint requires the `X-Hub-Key` header. It also supports the optional `since` query parameter for filtering results by session ending time.

### Question-set management

Host and admin accounts can manage question sets.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/question-sets` | List question sets |
| POST | `/question-sets` | Create a question set |
| GET | `/question-sets/:id` | Retrieve a question set |
| PATCH | `/question-sets/:id` | Update a question set |
| POST | `/question-sets/:id/cover` | Upload a question-set cover |
| DELETE | `/question-sets/:id` | Delete a question set |

### Question management

Hosts and admins manage questions under their question sets.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/question-sets/:setId/questions` | List questions in a set |
| POST | `/question-sets/:setId/questions` | Add a question |
| PATCH | `/question-sets/:setId/questions/:questionId` | Update a question |
| DELETE | `/question-sets/:setId/questions/:questionId` | Delete a question |

### Game sessions and players

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/sessions` | Create a game session |
| GET | `/sessions/:code` | Retrieve a session |
| PATCH | `/sessions/:code` | Change session status |
| POST | `/sessions/:code/players` | Join or rejoin a session |
| GET | `/sessions/:code/players` | List session players |

Creating a session and changing its status require the session host or an admin. Players join using a session code. The API checks seat availability and prevents an account from joining a second running game.

### Gameplay

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/sessions/:code/questions/current` | Retrieve the player's current question |
| POST | `/sessions/:code/questions/:position/answer` | Submit an answer |
| GET | `/sessions/:code/leaderboard` | Retrieve the session leaderboard |

The server controls question timing, answer checking, and star calculation. Each player receives a randomized question sequence and personalized answer-option order.

### Star scoring

Correct answers earn stars according to the response time:

| Response time | Stars |
|---|---:|
| Within the first 25% of the time limit | 5 |
| Over 25% and within 50% | 3 |
| Over 50% but before the time limit | 1 |
| Incorrect answer or timeout | 0 |

Question time limits:

- Questions 1–3: 30 seconds each.
- Questions 4–7: 25 seconds each.
- Questions 8–10: 15 seconds each.

The server records answer attempts, response times, and stars. The in-game leaderboard orders players by total stars, then by lower total response time. Players with equal total stars share the same competition rank, and the next rank is skipped accordingly. Answer correctness is stored in the database but is not included in successful player-facing answer responses. A duplicate or stale answer submission is rejected with HTTP 409 (`QUESTION_NOT_CURRENT`).

## Database structure

The main database tables are:

- `users` — account details, roles, and authentication data.
- `question_sets` — question-set information and ownership.
- `questions` — questions and their answer data.
- `game_sessions` — session codes, hosts, status, and timestamps.
- `players` — player seats, scores, and completion information.
- `player_question_attempts` — individual answers, response times, and awarded stars.

Database migrations are stored in `db/migrations`, and seed data is stored in `db/seeders`.

## API documentation

Swagger UI is available at:

```text
http://localhost:3001/api/v1/docs
```

The OpenAPI specification is maintained in `src/docs/openapi.yaml`.

The generated OpenAPI document is available at:

```text
http://localhost:3001/api/v1/openapi.json
```


Additional project documentation is available below:

- [Technical Specification](docs/technical-spec.md)
- [User Guide](docs/user-guide.md)
- [API Reference](docs/api-reference.md)
- [Data Dictionary](docs/data-dictionary.md)
- [SE2 Handoff Guide](docs/se2-handoff.md)
- [Development Journey](docs/development-journey.md)
- [System Diagrams](docs/diagrams/README.md)
- [Changelog](CHANGELOG.md)

## Testing

Run the automated test suite with:

```bash
npm test
```

The Jest test setup rebuilds the isolated test database. It does not use the development database.

The project includes unit tests and API integration tests using Jest and Supertest. Coverage can be generated with:

```bash
NODE_ENV=test npx jest --runInBand --coverage --globalSetup ./tests/setup/global-setup.js
```

This command also rebuilds the isolated test database.

## Useful database commands

| Command | Purpose |
|---|---|
| `npm run db:create` | Create the development database |
| `npm run db:migrate` | Run pending migrations |
| `npm run db:migrate:status` | Check migration status |
| `npm run db:seed` | Load seed data |
| `npm run db:check` | Check database table records |

## Deployment

The repository includes a Render Blueprint in `render.yaml` for the Node.js service, PostgreSQL database, environment variables, and health-check endpoint.

**Production API URL:** https://libraquest-api.onrender.com

**Health check:** https://libraquest-api.onrender.com/api/v1/health

The deployed API passed selected production checks, including health verification, administrator login, and question-set CRUD operations. This does not represent a comprehensive production security, load, or gameplay test.

## Security notes

- Keep `.env` out of version control.
- Use secure JWT secrets and database credentials.
- Protected endpoints require authentication and appropriate permissions.
- The Library Game Hub uses its own API key.
- The server validates submitted answers and calculates scores instead of trusting client-provided results.
