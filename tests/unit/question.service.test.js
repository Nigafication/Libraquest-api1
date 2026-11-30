const questionRepository = require('../../src/repositories/question.repository');
const questionSetRepository = require('../../src/repositories/question-set.repository');
const service = require('../../src/services/question.service');

jest.mock('../../src/repositories/question.repository', () => ({
  findAllBySet: jest.fn(),
  findBySetAndId: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
}));

jest.mock('../../src/repositories/question-set.repository', () => ({
  findById: jest.fn(),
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
  });

  describe('list', () => {
    test('returns serialized questions to the owner', async () => {
      questionRepository.findAllBySet.mockResolvedValue([question]);

      await expect(service.list(7, host)).resolves.toEqual([
        expectedQuestion,
      ]);

      expect(questionSetRepository.findById).toHaveBeenCalledWith(7);
      expect(questionRepository.findAllBySet).toHaveBeenCalledWith(7);
    });

    test('allows an admin to list questions', async () => {
      questionRepository.findAllBySet.mockResolvedValue([]);

      await expect(service.list(7, admin)).resolves.toEqual([]);
    });

    test('allows an admin role with different capitalization', async () => {
      questionRepository.findAllBySet.mockResolvedValue([]);

      await expect(
        service.list(7, { user_id: 99, role: 'admin' })
      ).resolves.toEqual([]);
    });

    test('rejects another host from listing questions', async () => {
      await expect(service.list(7, otherHost)).rejects.toMatchObject({
        status: 403,
        code: 'FORBIDDEN',
      });

      expect(questionRepository.findAllBySet).not.toHaveBeenCalled();
    });

    test('rejects listing questions from a missing question set', async () => {
      questionSetRepository.findById.mockResolvedValue(null);

      await expect(service.list(404, host)).rejects.toMatchObject({
        status: 404,
        code: 'QUESTION_SET_NOT_FOUND',
        message: 'No question set has the id 404.',
      });

      expect(questionRepository.findAllBySet).not.toHaveBeenCalled();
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

      expect(questionRepository.create).toHaveBeenCalledWith({
        ...data,
        set_id: 7,
      });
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
  test("rejects a user without a role", async () => {
    await expect(service.list(7, { user_id: 34 })).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });

    expect(questionRepository.findAllBySet).not.toHaveBeenCalled();
  });

});
