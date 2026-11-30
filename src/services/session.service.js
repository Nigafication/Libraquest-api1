const repository = require('../repositories/session.repository');
const questionSetRepository = require('../repositories/question-set.repository');
const { forbidden, notFound, conflict } = require('../errors/app-error');

function newCode() { return String(Math.floor(100000 + Math.random() * 900000)); }
async function create(questionSetId, user) {
  const set = await questionSetRepository.findById(questionSetId);
  if (!set) throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${questionSetId}.`);
  if (set.host_id !== user.user_id && String(user.role || '').toUpperCase() !== 'ADMIN') throw forbidden('You may start games only from your own question sets.');
  const now = new Date();
  return repository.create({ host_id: user.user_id, question_set_id: questionSetId, join_code: newCode(), status: 'LOBBY', started_at: null, ended_at: null, max_players: 30, createdAt: now, updatedAt: now });
}
async function get(code) {
  const session = await repository.findByCode(code);
  if (!session) throw notFound('SESSION_NOT_FOUND', `No game has the join code ${code}.`);
  return session;
}
async function changeStatus(code, nextStatus, user) {
  const session = await get(code);
  if (session.host_id !== user.user_id && String(user.role || '').toUpperCase() !== 'ADMIN') throw forbidden('Only the host may change this game status.');
  if (session.status === 'LOBBY' && nextStatus === 'RUNNING') return repository.update(session, { status: nextStatus, started_at: new Date() });
  if (session.status === 'RUNNING' && nextStatus === 'CLOSED') return repository.update(session, { status: nextStatus, ended_at: new Date() });
  throw conflict('INVALID_STATUS_CHANGE', `A game cannot change from ${session.status} to ${nextStatus}.`);
}
module.exports = { create, get, changeStatus };
