const repository = require('../repositories/question-set.repository');
const { forbidden, notFound, conflict } = require('../errors/app-error');
const { toOffset, envelope } = require('../utils/paginate');

async function findOrFail(id, options = {}) {
  const row = await repository.findById(id, options);
  if (!row) throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${id}.`);
  return row;
}

function isOwner(row, user) {
  return row.host_id === user.user_id || String(user.role || '').toUpperCase() === 'ADMIN';
}

async function ensureNotInUse(row) {
  if (await repository.hasSessionsForSet(row.set_id)) {
    throw conflict("QUESTION_SET_IN_USE", "This question set is already used by a game and cannot be modified.");
  }
}

async function list(user, options = {}) {
  const page = options.page ?? 1;
  const limit = options.limit ?? 10;
  const sort = options.sort ?? 'set_id';
  const order = options.order ?? 'asc';

  const where = String(user.role || '').toUpperCase() === 'ADMIN'
    ? {}
    : { host_id: user.user_id };

  const { rows, count } = await repository.findPage(where, {
    ...toOffset({ page, limit }),
    page,
    limit,
    sort,
    ...(options.q ? { q: options.q } : {}),
    order,
  });

  return envelope(rows, count, { page, limit });
}

function create(data, user) {
  return repository.create({ ...data, host_id: user.user_id });
}

async function get(id, user, options = {}) {
  const row = await findOrFail(id, options);
  if (!row.is_public && !isOwner(row, user)) {
    throw forbidden('This question set is private to its host.');
  }
  return row;
}

async function authorizeCoverUpload(id, user) {
  const row = await findOrFail(id);
  if (!isOwner(row, user)) {
    throw forbidden('This question set belongs to another host.');
  }
  await ensureNotInUse(row);
  return row;
}

function updateCover(row, coverImage) {
  return repository.update(row, { cover_image: coverImage });
}

async function update(id, changes, user) {
  const row = await findOrFail(id);
  if (!isOwner(row, user)) {
    throw forbidden('This question set belongs to another host.');
  }
  await ensureNotInUse(row);
  return repository.update(row, changes);
}

async function remove(id, user) {
  const row = await findOrFail(id);
  if (!isOwner(row, user)) {
    throw forbidden('This question set belongs to another host.');
  }
  await ensureNotInUse(row);
  await repository.remove(row);
}

module.exports = { list, get, create, update, remove, authorizeCoverUpload, updateCover };
