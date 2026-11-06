const repository = require('../repositories/question-set.repository');
const { forbidden, notFound } = require('../errors/app-error');

async function findOrFail(id) {
  const row = await repository.findById(id);
  if (!row) throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${id}.`);
  return row;
}
function isOwner(row, user) { return row.host_id === user.user_id || user.role === 'ADMIN'; }
async function list(user) { return user.role === 'ADMIN' ? repository.findAll() : repository.findAllByHost(user.user_id); }
function create(data, user) { return repository.create({ ...data, host_id: user.user_id }); }
async function get(id, user) {
  const row = await findOrFail(id);
  if (!row.is_public && !isOwner(row, user)) throw forbidden('This question set is private to its host.');
  return row;
}
async function update(id, changes, user) {
  const row = await findOrFail(id);
  if (!isOwner(row, user)) throw forbidden('This question set belongs to another host.');
  return repository.update(row, changes);
}
async function remove(id, user) {
  const row = await findOrFail(id);
  if (!isOwner(row, user)) throw forbidden('This question set belongs to another host.');
  await repository.remove(row);
}
module.exports = { list, get, create, update, remove };
