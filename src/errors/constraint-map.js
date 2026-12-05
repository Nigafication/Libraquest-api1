module.exports = {
  players_session_id_user_id_unique: {
    status: 409,
    code: 'PLAYER_ALREADY_JOINED',
    message: 'This player already has a seat in this game.',
  },
  players_session_id_nickname_unique: {
    status: 409,
    code: 'NICKNAME_TAKEN',
    message: 'That nickname is already used in this game.',
  },
  game_sessions_question_set_id_fkey: {
    status: 409,
    code: 'QUESTION_SET_IN_USE',
    message: 'This question set is used by a game and cannot be deleted.',
  },
  game_sessions_join_code_key: {
    status: 409,
    code: 'JOIN_CODE_TAKEN',
    message: 'That join code is already in use. Please try again.',
  },
};
