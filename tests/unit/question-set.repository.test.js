jest.mock('../../src/models', () => ({
  Question: {},
  QuestionSet: {
    findAndCountAll: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn(),
  },
}));

const { QuestionSet, Question } = require('../../src/models');
const repository = require('../../src/repositories/question-set.repository');

describe('question-set.repository', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('findPage', () => {
    test('adds set_id as a stable secondary sort', async () => {
      const where = { user_id: 12 };
      const options = {
        limit: 10,
        offset: 20,
        sort: 'created_at',
        order: 'desc',
      };
      const result = { count: 1, rows: [{ set_id: 5 }] };
      QuestionSet.findAndCountAll.mockResolvedValue(result);

      await expect(
        repository.findPage(where, options)
      ).resolves.toBe(result);

      expect(QuestionSet.findAndCountAll).toHaveBeenCalledWith({
        where,
        limit: 10,
        offset: 20,
        order: [
          ['created_at', 'DESC'],
          ['set_id', 'ASC'],
        ],
      });
    });

    test('does not add a secondary sort when sorting by set_id', async () => {
      const where = {};
      const options = {
        limit: 5,
        offset: 0,
        sort: 'set_id',
        order: 'asc',
      };
      QuestionSet.findAndCountAll.mockResolvedValue({
        count: 0,
        rows: [],
      });

      await repository.findPage(where, options);

      expect(QuestionSet.findAndCountAll).toHaveBeenCalledWith({
        where,
        limit: 5,
        offset: 0,
        order: [['set_id', 'ASC']],
      });
    });

    test('converts the requested sort order to uppercase', async () => {
      QuestionSet.findAndCountAll.mockResolvedValue({
        count: 0,
        rows: [],
      });

      await repository.findPage({}, {
        limit: 10,
        offset: 0,
        sort: 'title',
        order: 'asc',
      });

      expect(QuestionSet.findAndCountAll).toHaveBeenCalledWith(
        expect.objectContaining({
          order: [
            ['title', 'ASC'],
            ['set_id', 'ASC'],
          ],
        })
      );
    });
  });

  describe('findById', () => {
    test('finds a question set by primary key', async () => {
      const questionSet = { set_id: 5 };
      QuestionSet.findByPk.mockResolvedValue(questionSet);

      await expect(repository.findById(5)).resolves.toBe(questionSet);

      expect(QuestionSet.findByPk).toHaveBeenCalledWith(5, {});
    });

    test('includes questions when requested', async () => {
      const questionSet = { set_id: 5 };
      QuestionSet.findByPk.mockResolvedValue(questionSet);

      await expect(
        repository.findById(5, { includeQuestions: true })
      ).resolves.toBe(questionSet);

      expect(QuestionSet.findByPk).toHaveBeenCalledWith(5, {
        include: [{ model: Question }],
      });
    });

    test('returns null when the question set does not exist', async () => {
      QuestionSet.findByPk.mockResolvedValue(null);

      await expect(repository.findById(99)).resolves.toBeNull();
    });
  });

  describe('create', () => {
    test('creates a question set', async () => {
      const data = { title: 'General Knowledge', user_id: 12 };
      const created = { set_id: 5, ...data };
      QuestionSet.create.mockResolvedValue(created);

      await expect(repository.create(data)).resolves.toBe(created);

      expect(QuestionSet.create).toHaveBeenCalledWith(data);
    });
  });

  describe('update', () => {
    test('updates a question set with the supplied changes', async () => {
      const changes = { title: 'Updated Title' };
      const updated = { set_id: 5, ...changes };
      const questionSet = {
        update: jest.fn().mockResolvedValue(updated),
      };

      await expect(
        repository.update(questionSet, changes)
      ).resolves.toBe(updated);

      expect(questionSet.update).toHaveBeenCalledWith(changes);
    });
  });

  describe('remove', () => {
    test('deletes a question set', async () => {
      const questionSet = {
        destroy: jest.fn().mockResolvedValue(undefined),
      };

      await expect(repository.remove(questionSet)).resolves.toBeUndefined();

      expect(questionSet.destroy).toHaveBeenCalledTimes(1);
    });
  });
});

describe('question-set.repository search', () => {
  const { Op } = require('sequelize');

  beforeEach(() => jest.clearAllMocks());

  test('searches title, subject, and description case-insensitively', async () => {
    const where = { host_id: 12 };
    QuestionSet.findAndCountAll.mockResolvedValue({ rows: [], count: 0 });

    await repository.findPage(where, {
      limit: 10,
      offset: 0,
      sort: 'set_id',
      order: 'asc',
      q: 'science',
    });

    const query = QuestionSet.findAndCountAll.mock.calls[0][0];

    expect(query.where.host_id).toBe(12);
    expect(query.where[Op.or]).toEqual([
      { title: { [Op.iLike]: '%science%' } },
      { subject: { [Op.iLike]: '%science%' } },
      { description: { [Op.iLike]: '%science%' } },
    ]);
  });

  test('does not add search conditions when q is omitted', async () => {
    const where = { host_id: 12 };
    QuestionSet.findAndCountAll.mockResolvedValue({ rows: [], count: 0 });

    await repository.findPage(where, {
      limit: 10,
      offset: 0,
      sort: 'set_id',
      order: 'asc',
    });

    expect(where[Op.or]).toBeUndefined();
  });
});
