jest.mock("../../src/models", () => ({
  sequelize: {
    transaction: jest.fn(async (callback) => callback({ transactionId: "test" })),
  },
}));

const questionRepository = require('../../src/repositories/question.repository');
const questionSetRepository = require('../../src/repositories/question-set.repository');
const { sequelize } = require('../../src/models');
const service = require('../../src/services/question.service');

jest.mock('../../src/repositories/question.repository', () => ({
  findPageBySet: jest.fn(),
  findBySetAndId: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
}));

jest.mock('../../src/repositories/question-set.repository', () => ({
  findById: jest.fn(),
  hasSessionsForSet: jest.fn(),
}));

describe('question.service', () => {
  const host = { user_id: 12, role: 'HOST' };
  const otherHost = { user_id: 34, role: 'HOST' };
  const admin = { user_id: 99, role: 'ADMIN' };
  const questionSet = { set_id: 7, host_id: 12 };

  const question = {
    question_id: 5,
    set_id: 7,
    question_text: 'What is 2 + 2?',
    option_a: '3',
    option_b: '4',
    option_c: '5',
    option_d: '6',
    correct_option: 'B',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-02T00:00:00Z'),
  };

  const expectedQuestion = {
    question_id: 5,
    set_id: 7,
    question_text: 'What is 2 + 2?',
    option_a: '3',
    option_b: '4',
    option_c: '5',
    option_d: '6',
    correct_option: 'B',
    created_at: question.createdAt,
    updated_at: question.updatedAt,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    questionSetRepository.findById.mockResolvedValue(questionSet);
    questionSetRepository.hasSessionsForSet.mockResolvedValue(false);
  });

  describe('list', () => {
    test('returns serialized questions to the owner', async () => {
      questionRepository.findPageBySet.mockResolvedValue({ rows: [question], count: 1 });

      await expect(service.list(7, host)).resolves.toEqual({ data: [
        expectedQuestion,
      ], meta: { page: 1, limit: 10, total: 1, pages: 1 } });

      expect(questionSetRepository.findById).toHaveBeenCalledWith(7);
      expect(questionRepository.findPageBySet).toHaveBeenCalledWith(7, { limit: 10, offset: 0, sort: 'question_id', order: 'asc', q: undefined });
    });

    test("supports custom pagination, sorting, and search", async () => {
      questionRepository.findPageBySet.mockResolvedValue({ rows: [question], count: 21 });

      await expect(service.list(7, host, {
        page: 2,
        limit: 5,
        sort: "question_text",
        order: "desc",
        q: "math",
      })).resolves.toEqual({
        data: [expectedQuestion],
        meta: { page: 2, limit: 5, total: 21, pages: 5 },
      });

      expect(questionRepository.findPageBySet).toHaveBeenCalledWith(7, {
        limit: 5,
        offset: 5,
        sort: "question_text",
        order: "desc",
        q: "math",
      });
    });

    test('allows an admin to list questions', async () => {
      questionRepository.findPageBySet.mockResolvedValue({ rows: [], count: 0 });

      await expect(service.list(7, admin)).resolves.toEqual({ data: [], meta: { page: 1, limit: 10, total: 0, pages: 0 } });
    });

    test('allows an admin role with different capitalization', async () => {
      questionRepository.findPageBySet.mockResolvedValue({ rows: [], count: 0 });

      await expect(
        service.list(7, { user_id: 99, role: 'admin' })
      ).resolves.toEqual({ data: [], meta: { page: 1, limit: 10, total: 0, pages: 0 } });
    });

    test('rejects another host from listing questions', async () => {
      await expect(service.list(7, otherHost)).rejects.toMatchObject({
        status: 403,
        code: 'FORBIDDEN',
      });

      expect(questionRepository.findPageBySet).not.toHaveBeenCalled();
    });

    test('rejects listing questions from a missing question set', async () => {
      questionSetRepository.findById.mockResolvedValue(null);

      await expect(service.list(404, host)).rejects.toMatchObject({
        status: 404,
        code: 'QUESTION_SET_NOT_FOUND',
        message: 'No question set has the id 404.',
      });

      expect(questionRepository.findPageBySet).not.toHaveBeenCalled();
    });
  });

  describe('create', () => {
    test('creates a question with the supplied set ID and serializes it', async () => {
      const data = {
        question_text: 'What is 2 + 2?',
        option_a: '3',
        option_b: '4',
        option_c: '5',
        option_d: '6',
        correct_option: 'B',
      };
      questionRepository.create.mockResolvedValue(question);

      await expect(service.create(7, data, host)).resolves.toEqual(
        expectedQuestion
      );

      expect(sequelize.transaction).toHaveBeenCalledTimes(1);
      expect(questionRepository.create).toHaveBeenCalledWith(
        { ...data, set_id: 7 },
        { transaction: { transactionId: "test" } }
      );
    });

    test('allows an admin to create a question', async () => {
      questionRepository.create.mockResolvedValue(question);

      await expect(
        service.create(7, { question_text: 'Question' }, admin)
      ).resolves.toEqual(expectedQuestion);
    });

    test('rejects another host from creating a question', async () => {
      await expect(
        service.create(7, { question_text: 'Unauthorized' }, otherHost)
      ).rejects.toMatchObject({
        status: 403,
        code: 'FORBIDDEN',
      });

      expect(questionRepository.create).not.toHaveBeenCalled();
    });

    test('rejects creating a question in a missing set', async () => {
      questionSetRepository.findById.mockResolvedValue(null);

      await expect(
        service.create(404, { question_text: 'Question' }, host)
      ).rejects.toMatchObject({
        status: 404,
        code: 'QUESTION_SET_NOT_FOUND',
      });

      expect(questionRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    test('updates a question and returns its serialized representation', async () => {
      const changes = { question_text: 'Updated question?' };
      questionRepository.findBySetAndId.mockResolvedValue(question);
      questionRepository.update.mockResolvedValue(undefined);

      await expect(service.update(7, 5, changes, host)).resolves.toEqual(
        expectedQuestion
      );

      expect(questionRepository.findBySetAndId).toHaveBeenCalledWith(7, 5);
      expect(questionRepository.update).toHaveBeenCalledWith(
        question,
        changes
      );
    });

    test('allows an admin to update a question', async () => {
      questionRepository.findBySetAndId.mockResolvedValue(question);

      await expect(
        service.update(7, 5, { option_a: 'Updated' }, admin)
      ).resolves.toEqual(expectedQuestion);
    });

    test('rejects an empty update', async () => {
      await expect(
        service.update(7, 5, {}, host)
      ).rejects.toMatchObject({
        status: 400,
        code: 'EMPTY_UPDATE',
        message: 'Provide at least one question field to update.',
      });

      expect(questionRepository.findBySetAndId).not.toHaveBeenCalled();
      expect(questionRepository.update).not.toHaveBeenCalled();
    });

    test('rejects updating a question that does not exist in the set', async () => {
      questionRepository.findBySetAndId.mockResolvedValue(null);

      await expect(
        service.update(7, 404, { question_text: 'Updated' }, host)
      ).rejects.toMatchObject({
        status: 404,
        code: 'QUESTION_NOT_FOUND',
        message: 'No question has the id 404 in this question set.',
      });

      expect(questionRepository.update).not.toHaveBeenCalled();
    });

    test('rejects another host from updating a question', async () => {
      await expect(
        service.update(7, 5, { question_text: 'Unauthorized' }, otherHost)
      ).rejects.toMatchObject({
        status: 403,
        code: 'FORBIDDEN',
      });

      expect(questionRepository.findBySetAndId).not.toHaveBeenCalled();
    });

    test('rejects updating a question in a missing set', async () => {
      questionSetRepository.findById.mockResolvedValue(null);

      await expect(
        service.update(404, 5, { question_text: 'Updated' }, host)
      ).rejects.toMatchObject({
        status: 404,
        code: 'QUESTION_SET_NOT_FOUND',
      });

      expect(questionRepository.findBySetAndId).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    test('removes an existing question', async () => {
      questionRepository.findBySetAndId.mockResolvedValue(question);
      questionRepository.remove.mockResolvedValue(undefined);

      await expect(service.remove(7, 5, host)).resolves.toBeUndefined();

      expect(questionRepository.findBySetAndId).toHaveBeenCalledWith(7, 5);
      expect(questionRepository.remove).toHaveBeenCalledWith(question);
    });

    test('allows an admin to remove a question', async () => {
      questionRepository.findBySetAndId.mockResolvedValue(question);

      await expect(service.remove(7, 5, admin)).resolves.toBeUndefined();
    });

    test('rejects removing a question that does not exist', async () => {
      questionRepository.findBySetAndId.mockResolvedValue(null);

      await expect(service.remove(7, 404, host)).rejects.toMatchObject({
        status: 404,
        code: 'QUESTION_NOT_FOUND',
        message: 'No question has the id 404 in this question set.',
      });

      expect(questionRepository.remove).not.toHaveBeenCalled();
    });

    test('rejects another host from removing a question', async () => {
      await expect(service.remove(7, 5, otherHost)).rejects.toMatchObject({
        status: 403,
        code: 'FORBIDDEN',
      });

      expect(questionRepository.findBySetAndId).not.toHaveBeenCalled();
    });

    test('rejects removing a question from a missing set', async () => {
      questionSetRepository.findById.mockResolvedValue(null);

      await expect(service.remove(404, 5, host)).rejects.toMatchObject({
        status: 404,
        code: 'QUESTION_SET_NOT_FOUND',
      });

      expect(questionRepository.findBySetAndId).not.toHaveBeenCalled();
    });
  });
  test("blocks question changes when the set is already in use", async () => {
    questionSetRepository.hasSessionsForSet.mockResolvedValue(true);

    await expect(service.create(7, { question_text: "New question" }, host))
      .rejects.toMatchObject({ status: 409, code: "QUESTION_SET_IN_USE" });

    await expect(service.update(7, 5, { question_text: "Updated" }, host))
      .rejects.toMatchObject({ status: 409, code: "QUESTION_SET_IN_USE" });

    await expect(service.remove(7, 5, host))
      .rejects.toMatchObject({ status: 409, code: "QUESTION_SET_IN_USE" });

    expect(questionRepository.create).not.toHaveBeenCalled();
    expect(questionRepository.findBySetAndId).not.toHaveBeenCalled();
    expect(questionRepository.remove).not.toHaveBeenCalled();
  });

  test("rejects a user without a role", async () => {
    await expect(service.list(7, { user_id: 34 })).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });

    expect(questionRepository.findPageBySet).not.toHaveBeenCalled();
  });

});
