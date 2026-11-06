const sessionRepository = require('../repositories/session.repository');
const playerRepository = require('../repositories/player.repository');
const { notFound, conflict } = require('../errors/app-error');

async function join(code, nickname, user) {
  const session = await sessionRepository.findByCode(code);
  if (!session) throw notFound('SESSION_NOT_FOUND', `No game has the join code ${code}.`);
  const existing = await playerRepository.findSeat(session.session_id, user.user_id);
  if (existing) return { session, player: existing, created: false };
  const elsewhere = await playerRepository.findRunningSeatElsewhere(user.user_id, session.session_id);
  if (elsewhere) throw conflict('ALREADY_IN_GAME', 'You are still playing another game. Finish it first.');
  if (session.status !== 'LOBBY') throw conflict('SESSION_NOT_JOINABLE', 'This game has already started or ended.');
  const seatsTaken = await playerRepository.countSeats(session.session_id);
  if (seatsTaken >= session.max_players) throw conflict('SESSION_FULL', 'This game is full.');
  return { session, player: await playerRepository.create({ session_id: session.session_id, user_id: user.user_id, nickname, total_stars: 0, total_response_time: 0, completed: false }), created: true };
}
async function list(code) {
  const session = await sessionRepository.findByCode(code);
  if (!session) throw notFound('SESSION_NOT_FOUND', `No game has the join code ${code}.`);
  return { session, players: await playerRepository.findAllBySession(session.session_id) };
}
module.exports = { join, list };
