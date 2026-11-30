# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-11-30, then described by hand.

### `game_sessions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_id` | integer | no | auto number | ; PK | Unique identifier for a game session. |
| `host_id` | integer | no |  | ; FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT | User ID of the host who created and manages the session. |
| `question_set_id` | integer | no |  | ; FK REFERENCES question_sets(set_id) ON UPDATE CASCADE ON DELETE RESTRICT | ID of the question set used for this game. |
| `join_code` | character varying(6) | no |  | ; UNIQUE (game_sessions_join_code_key) | Six-character code players use to find and join the session. |
| `status` | character varying(20) | no | `'waiting'` |  | Current lifecycle status of the game session. |
| `ended_at` | timestamp with time zone | yes |  |  | Date and time when the game session ended. |
| `createdAt` | timestamp with time zone | no |  |  | Date and time when the session record was created. |
| `updatedAt` | timestamp with time zone | no |  |  | Date and time when the session record was last updated. |
| `started_at` | timestamp with time zone | yes |  |  | Date and time when the host started the game. |
| `max_players` | integer | no | `30` |  | Maximum number of players allowed in the session. |

### `player_question_attempts`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `attempt_id` | integer | no | auto number | ; PK | Unique identifier for a player question attempt. |
| `player_id` | integer | no |  | FK REFERENCES players(player_id) ON UPDATE CASCADE ON DELETE CASCADE; ; UNIQUE (player_question_attempts_player_position_unique); UNIQUE (player_question_attempts_player_question_unique) | ID of the player who received this question. |
| `question_id` | integer | no |  | UNIQUE (player_question_attempts_player_question_unique); FK REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE CASCADE;  | ID of the question assigned to this attempt. |
| `sequence_position` | integer | no |  | UNIQUE (player_question_attempts_player_position_unique); CHECK (player_question_attempts_position_check);  | Question position in the game, from 1 to 10. |
| `choice_order` | jsonb | no |  | CHECK (player_question_attempts_choice_order_check);  | JSON array recording the shuffled original answer labels A, B, C, and D. |
| `started_at` | timestamp with time zone | yes |  |  | Date and time when the player started answering the question; null if not started. |
| `answered_at` | timestamp with time zone | yes |  |  | Date and time when the player submitted an answer or the question timed out; null if unanswered. |
| `selected_option` | character varying(1) | yes |  | CHECK (player_question_attempts_selected_option_check) | Original answer label selected by the player: A, B, C, or D; null if unanswered. |
| `is_correct` | boolean | yes |  |  | Indicates whether the selected answer was correct; null if not yet answered. |
| `response_time_ms` | integer | yes |  | CHECK (player_question_attempts_response_time_check) | Time taken to answer the question in milliseconds; null if no response was recorded. |
| `stars_awarded` | integer | no | `0` | ; CHECK (player_question_attempts_stars_check) | Number of stars earned for this attempt: 0, 1, 3, or 5. |
| `createdAt` | timestamp with time zone | no |  |  | Date and time when the attempt record was created. |
| `updatedAt` | timestamp with time zone | no |  |  | Date and time when the attempt record was last updated. |

### `players`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `player_id` | integer | no | auto number | ; PK | Unique identifier for a player participation record. |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(session_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (players_session_id_user_id_unique); UNIQUE (players_session_id_nickname_unique) | ID of the game session the player joined. |
| `user_id` | integer | no |  | ; FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT; UNIQUE (players_session_id_user_id_unique) | ID of the registered user occupying this session seat. |
| `nickname` | character varying(20) | no |  | ; UNIQUE (players_session_id_nickname_unique) | Display name used by the player during the game. |
| `total_stars` | integer | no | `0` |  | Total stars earned by the player in the session. |
| `total_response_time` | double precision | no | `'0'` |  | Accumulated response time recorded for the player. |
| `completed` | boolean | no | `false` |  | Indicates whether the player has completed the game. |
| `createdAt` | timestamp with time zone | no |  |  | Date and time when the player joined the session. |
| `updatedAt` | timestamp with time zone | no |  |  | Date and time when the player record was last updated. |

### `question_sets`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `set_id` | integer | no | auto number | ; PK | Unique identifier for a question set. |
| `title` | character varying(80) | no |  |  | Name or title of the question set. |
| `description` | text | yes |  |  | Optional explanation or details about the question set. |
| `subject` | character varying(50) | no |  |  | School subject or topic covered by the question set. |
| `grade_level` | character varying(20) | yes |  |  | Optional grade level for which the question set is intended. |
| `createdAt` | timestamp with time zone | no |  |  | Date and time when the question set was created. |
| `updatedAt` | timestamp with time zone | no |  |  | Date and time when the question set was last updated. |
| `host_id` | integer | no |  | ; FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT | User ID of the host who owns the question set. |
| `is_public` | boolean | no | `false` |  | Indicates whether the question set is available publicly. |
| `cover_image` | character varying(255) | yes |  |  | Public URL path of the question-set cover image; null when no image has been uploaded. |

### `questions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no | auto number | PK;  | Unique identifier for a question. |
| `set_id` | integer | no |  | FK REFERENCES question_sets(set_id) ON UPDATE CASCADE ON DELETE CASCADE;  | ID of the question set to which this question belongs. |
| `question_text` | text | no |  |  | The question displayed to players during gameplay. |
| `option_a` | character varying(255) | no |  |  | Text of answer choice A. |
| `option_b` | character varying(255) | no |  |  | Text of answer choice B. |
| `option_c` | character varying(255) | no |  |  | Text of answer choice C. |
| `option_d` | character varying(255) | no |  |  | Text of answer choice D. |
| `correct_option` | character varying(1) | no |  | CHECK (questions_correct_option_check);  | Letter of the correct answer: A, B, C, or D. |
| `createdAt` | timestamp with time zone | no |  |  | Date and time when the question record was created. |
| `updatedAt` | timestamp with time zone | no |  |  | Date and time when the question record was last updated. |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | ; PK | Unique identifier for a registered account. |
| `school_id` | character varying(50) | no |  | UNIQUE (users_school_id_key);  | School identification number used to identify and log in to an account. |
| `full_name` | character varying(100) | no |  |  | Full name of the account holder. |
| `email` | character varying(150) | no |  | ; UNIQUE (users_email_key) | Email address associated with the account. |
| `role` | character varying(30) | no | `'player'` |  | Account role used for access control, such as player, host, or admin. |
| `createdAt` | timestamp with time zone | no |  |  | Date and time when the account was created. |
| `updatedAt` | timestamp with time zone | no |  |  | Date and time when the account was last updated. |
| `password_hash` | character varying(60) | yes |  |  | Hashed account password used for authentication; never returned in ordinary user queries. |

