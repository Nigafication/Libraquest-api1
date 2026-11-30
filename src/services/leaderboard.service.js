const sessionRepository = require('../repositories/session.repository');
const playerRepository = require('../repositories/player.repository');
const { notFound } = require('../errors/app-error');

async function getLeaderboard(code) {
  const session = await sessionRepository.findByCode(code);

  if (!session) {
    throw notFound(
      'SESSION_NOT_FOUND',
      `No game has the join code ${code}.`
    );
  }

  const players = await playerRepository.findAllBySession(session.session_id);

  return {
    session: {
      code: session.join_code,
      status: session.status,
    },
    leaderboard: players.map((player, index) => ({
      rank: index + 1,
      player_id: player.player_id,
      nickname: player.nickname,
      total_stars: player.total_stars,
      total_response_time: player.total_response_time,
      completed: player.completed,
    })),
  };
}

module.exports = { getLeaderboard };
