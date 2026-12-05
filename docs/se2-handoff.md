# SE2 Handoff: LibraQuest API

This document provides the frontend development team with the information needed to integrate the LibraQuest application with its backend API.

## 1. Project Information

- **Project:** LibraQuest
- **Backend:** Node.js, Express 5, and PostgreSQL
- **ORM:** Sequelize
- **Authentication:** JSON Web Token (JWT)
- **API version:** v1
- **Local API base URL:** http://localhost:3001/api/v1
- **Production API URL:** Not yet verified.

The backend provides account authentication, question-set and question management, game-session management, player registration, timed gameplay, answer submission, star scoring, leaderboards, and results retrieval for the Library Game Hub.

## 2. API Documentation

When the backend server is running, the frontend team can use:

- Swagger UI: `/docs/`
- OpenAPI specification: `/openapi.json`
- Health check: `/health`

These paths are relative to the API base URL where applicable.

The health endpoint can be used to check whether the backend is responding.

## 3. Authentication Integration

The frontend should use the authentication endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Register a player account |
| POST | `/auth/login` | Authenticate an account |
| GET | `/auth/me` | Retrieve the authenticated account |

After a successful login, the API returns a JWT access token.

For protected requests, include:

`Authorization: Bearer YOUR_TOKEN`

The frontend should keep the token private and avoid exposing it in logs, URLs, or public source code.

If the token expires or becomes invalid, the API returns an authentication error. The frontend should return the user to the login flow when reauthentication is required.

Newly registered accounts receive the `player` role. Host and administrator accounts must use their assigned credentials.

## 4. Frontend Screen and API Mapping

The following table shows the recommended backend endpoint for each frontend feature.

| Frontend Feature | Method | Endpoint |
|---|---|---|
| Player registration | POST | `/auth/register` |
| Player login | POST | `/auth/login` |
| Account information | GET | `/auth/me` |
| Player session lookup | GET | `/sessions/:code` |
| Join a game session | POST | `/sessions/:code/players` |
| View session players | GET | `/sessions/:code/players` |
| List question sets | GET | `/question-sets` |
| Create question set | POST | `/question-sets` |
| View question set | GET | `/question-sets/:id` |
| List questions in a set | GET | `/question-sets/:setId/questions` |
| Create a question | POST | `/question-sets/:setId/questions` |
| Update a question | PATCH | `/question-sets/:setId/questions/:questionId` |
| Delete a question | DELETE | `/question-sets/:setId/questions/:questionId` |
| Update question set | PATCH | `/question-sets/:id` |
| Delete question set | DELETE | `/question-sets/:id` |
| Upload question-set cover | POST | `/question-sets/:id/cover` |
| Create game session | POST | `/sessions` |
| Update session status | PATCH | `/sessions/:code` |
| Retrieve current gameplay question | GET | `/sessions/:code/questions/current` |
| Submit an answer | POST | `/sessions/:code/questions/:position/answer` |
| Retrieve session leaderboard | GET | `/sessions/:code/leaderboard` |
| Retrieve Library Game Hub results | GET | `/results` |
| Check backend health | GET | `/health` |

### Question-set management

Question-set operations require a `HOST` or `ADMIN` account. Hosts can manage their own question sets, while administrators can manage all question sets.

For cover uploads, use `multipart/form-data` with the file field named `cover`. Only PNG and JPEG images are accepted, with a maximum file size of 1 MB.

### Session management

Hosts and administrators can create sessions and manage their status.

The supported status transitions are:

- `LOBBY` to `RUNNING`
- `RUNNING` to `CLOSED`

Players join using the six-digit session code. The API prevents duplicate seats for the same account in the same session.

## 5. Library Game Hub Integration

The Library Game Hub retrieves finished session results through:

`GET /results`

The request requires the `X-Hub-Key` header.

**Security requirement:** The Hub API key must remain on a trusted server. Do not place it in frontend JavaScript, browser storage, or client-side requests. The frontend should request Hub data through a trusted backend if it needs to display these results.

The optional `since` query parameter filters results by session ending time.

The API returns player scores and completion information from stored player records. Completed players receive rankings, including shared ranks for tied scores.

## 6. Gameplay Integration

The backend now supports the complete question-answer gameplay flow.

### Current question

Authenticated players retrieve their current question through:

`GET /sessions/:code/questions/current`

The response includes:

- Question position and total question count
- Question text
- Four displayed options labeled A–D
- Time limit in seconds
- Remaining time in seconds
- Completion status

The backend randomizes the question sequence and the displayed option order for each player. The frontend should display the supplied A–D options without attempting to determine or reveal the correct answer.

The question timer starts when the player first retrieves the question. The backend enforces the timer and returns the remaining time. The frontend may display a countdown, but the server is authoritative.

Question time limits are:

| Questions | Time limit |
|---|---:|
| 1–3 | 30 seconds |
| 4–7 | 25 seconds |
| 8–10 | 15 seconds |

### Answer submission

Submit an answer through:

`POST /sessions/:code/questions/:position/answer`

The request supplies the selected displayed option using its A–D label. The backend maps that label to the player's randomized option order and checks the answer.

The response includes the answer acceptance status, timeout status, correctness, response time in milliseconds, stars awarded, and updated total stars, as applicable.

If the time limit has expired, the backend records a timeout and awards zero stars. The frontend must not calculate or submit its own score.

### Star scoring

Correct answers receive stars based on the response time:

| Response time | Stars |
|---|---:|
| Within the first 25% of the time limit | 5 |
| Over 25% and up to 50% | 3 |
| Over 50% but strictly before the limit | 1 |
| Incorrect answer or timeout | 0 |

The backend updates the player's `total_stars` and `total_response_time`. A player is marked completed after all assigned questions have been processed.

### Leaderboard

Retrieve the session leaderboard through:

`GET /sessions/:code/leaderboard`

Players are ranked by highest total stars, then lowest total response time, then player ID.

### Frontend integration responsibilities

The frontend team should:

1. Retrieve the current question when the player is ready to answer.
2. Display the question, A–D options, and remaining-time countdown.
3. Submit the selected A–D option to the answer endpoint.
4. Display the returned correctness and stars awarded.
5. Retrieve the next question after a successful answer or timeout.
6. Display the leaderboard using the backend response.
7. Handle the completed response when all questions have been processed.

Do not calculate stars or determine timeouts exclusively in frontend code. The backend owns answer validation, timing, scoring, and completion tracking.

## 7. CORS and Deployment Configuration

The backend uses the `CORS_ORIGINS` environment variable to define allowed frontend origins.

Before deploying the frontend, add its exact origin to the backend configuration. The configured origins are comma-separated. An origin includes its protocol and domain, and may include a port.

The local frontend and backend must also use matching configured origins during development.

The production API URL has not yet been verified. Once deployment is completed, update the frontend API base URL to the confirmed production address.

The Render configuration currently defines the backend service and PostgreSQL database. Deployment availability and production connectivity must be tested before the frontend team relies on them.

The free hosting plan may experience cold starts, so the frontend should handle delayed initial API responses gracefully.

## 8. API Response Handling

Paginated endpoints return a `data` array and a `meta` object containing pagination information.

Errors use this structure:

`{ error: { code, message } }`

Some validation errors may also include a `details` field.

The frontend should handle unsuccessful HTTP responses, display understandable messages, and avoid exposing internal server errors or sensitive information.

## 9. Handoff Checklist

Before completing frontend integration, verify the following:

- [ ] Confirm the backend server is running.
- [ ] Confirm the correct local or production API base URL.
- [ ] Test player registration and login.
- [ ] Verify Bearer token authentication.
- [ ] Test question-set listing and management.
- [ ] Test session creation and player joining.
- [ ] Verify CORS using the actual frontend origin.
- [ ] Keep the Hub API key on a trusted server.
- [ ] Integrate and test current-question retrieval, answer submission, timers, scoring, and leaderboard display.
- [ ] Test the complete frontend and backend workflow.
