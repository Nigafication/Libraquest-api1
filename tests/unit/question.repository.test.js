jest.mock('../../src/models', () => ({
  Question: {
    findAll: jest.fn(),
    findByPk: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    bulkCreate: jest.fn(),
  },
}));

const { Question } = require('../../src/models');
const repository = require('../../src/repositories/question.repository');

describe('question.repository', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('findAllBySet', () => {
    test('finds questions in ascending question ID order', async () => {
      const questions = [{ question_id: 1 }, { question_id: 2 }];
      Question.findAll.mockResolvedValue(questions);

      await expect(repository.findAllBySet(7)).resolves.toBe(questions);

      expect(Question.findAll).toHaveBeenCalledWith({
        where: { set_id: 7 },
        order: [['question_id', 'ASC']],
      });
    });

    test('allows supplied options to override default query options', async () => {
      const options = {
        transaction: { id: 'tx-1' },
        order: [['question_id', 'DESC']],
        where: { set_id: 99 },
      };
      Question.findAll.mockResolvedValue([]);

      await repository.findAllBySet(7, options);

      expect(Question.findAll).toHaveBeenCalledWith({
        where: { set_id: 99 },
        order: [['question_id', 'DESC']],
        transaction: options.transaction,
      });
    });
  });

  describe('findById', () => {
    test('finds a question by primary key with default options', async () => {
      const question = { question_id: 5 };
      Question.findByPk.mockResolvedValue(question);

      await expect(repository.findById(5)).resolves.toBe(question);
      expect(Question.findByPk).toHaveBeenCalledWith(5, {});
    });

    test('passes supplied options to findByPk', async () => {
      const options = { transaction: { id: 'tx-2' }, lock: true };
      Question.findByPk.mockResolvedValue(null);

      await expect(repository.findById(404, options)).resolves.toBeNull();
      expect(Question.findByPk).toHaveBeenCalledWith(404, options);
    });
  });

  describe('findBySetAndId', () => {
    test('finds a question using both set ID and question ID', async () => {
      const question = { question_id: 5, set_id: 7 };
      Question.findOne.mockResolvedValue(question);

      await expect(repository.findBySetAndId(7, 5)).resolves.toBe(question);

      expect(Question.findOne).toHaveBeenCalledWith({
        where: {
          set_id: 7,
          question_id: 5,
        },
      });
    });

    test('returns null when the question is not found', async () => {
      Question.findOne.mockResolvedValue(null);

      await expect(repository.findBySetAndId(7, 404)).resolves.toBeNull();
    });
  });

  describe('create', () => {
    test('creates a question and returns the created record', async () => {
      const data = {
        set_id: 7,
        question_text: 'What is 2 + 2?',
        correct_option: 'B',
      };
      const created = { question_id: 5, ...data };
      Question.create.mockResolvedValue(created);

      await expect(repository.create(data)).resolves.toBe(created);
      expect(Question.create).toHaveBeenCalledWith(data, {});
    });
  });

  describe('bulkCreate', () => {
    test('bulk creates questions with default options', async () => {
      const questions = [
        { set_id: 7, question_text: 'Question 1' },
        { set_id: 7, question_text: 'Question 2' },
      ];
      const created = [{ question_id: 1 }, { question_id: 2 }];
      Question.bulkCreate.mockResolvedValue(created);

      await expect(repository.bulkCreate(questions)).resolves.toBe(created);
      expect(Question.bulkCreate).toHaveBeenCalledWith(questions, {});
    });

    test('passes supplied options to bulkCreate', async () => {
      const questions = [{ set_id: 7, question_text: 'Question' }];
      const options = {
        transaction: { id: 'tx-3' },
        validate: true,
      };
      Question.bulkCreate.mockResolvedValue([]);

      await expect(
        repository.bulkCreate(questions, options)
      ).resolves.toEqual([]);

      expect(Question.bulkCreate).toHaveBeenCalledWith(questions, options);
    });
  });

  describe('update', () => {
    test('updates a question and returns the model result', async () => {
      const changes = { question_text: 'Updated question?' };
      const updated = { question_id: 5, ...changes };
      const question = {
        update: jest.fn().mockResolvedValue(updated),
      };

      await expect(repository.update(question, changes)).resolves.toBe(updated);
      expect(question.update).toHaveBeenCalledWith(changes);
    });
  });

  describe('remove', () => {
    test('destroys a question and returns the model result', async () => {
      const question = {
        destroy: jest.fn().mockResolvedValue(undefined),
      };

      await expect(repository.remove(question)).resolves.toBeUndefined();
      expect(question.destroy).toHaveBeenCalledWith();
    });
  });
});
