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

  let rank = 0;
  let previousStars = null;

  const leaderboard = players.map((player, index) => {
    const stars = Number(player.total_stars);

    if (index === 0 || stars !== previousStars) {
      rank = index + 1;
    }

    previousStars = stars;

    return {
      rank,
      player_id: player.player_id,
      nickname: player.nickname,
      total_stars: player.total_stars,
      total_response_time: player.total_response_time,
      completed: player.completed,
    };
  });

  return {
    session: {
      code: session.join_code,
      status: session.status,
    },
    leaderboard,
  };
}

module.exports = { getLeaderboard };
