jest.mock('../../src/repositories/session.repository', () => ({
  create: jest.fn(),
  findByCode: jest.fn(),
  update: jest.fn(),
}));

jest.mock('../../src/repositories/question-set.repository', () => ({
  findById: jest.fn(),
}));

const repository = require('../../src/repositories/session.repository');
const questionSetRepository = require('../../src/repositories/question-set.repository');
const service = require('../../src/services/session.service');

describe('session.service', () => {
  let user;
  let session;

  beforeEach(() => {
    jest.clearAllMocks();

    user = { user_id: 10, role: 'USER' };

    session = {
      session_id: 5,
      host_id: 10,
      question_set_id: 20,
      join_code: '123456',
      status: 'LOBBY',
    };

    questionSetRepository.findById.mockResolvedValue({
      question_set_id: 20,
      host_id: 10,
    });

    repository.findByCode.mockResolvedValue(session);
    repository.create.mockImplementation(async (data) => data);
    repository.update.mockImplementation(async (record, changes) => ({
      ...record,
      ...changes,
    }));
  });

  describe('create', () => {
    test('creates a session for the question-set owner', async () => {
      const result = await service.create(20, user);

      expect(questionSetRepository.findById).toHaveBeenCalledWith(20);
      expect(repository.create).toHaveBeenCalledTimes(1);

      const data = repository.create.mock.calls[0][0];

      expect(data).toMatchObject({
        host_id: 10,
        question_set_id: 20,
        status: 'LOBBY',
        started_at: null,
        ended_at: null,
        max_players: 30,
      });
      expect(data.join_code).toMatch(/^\d{6}$/);
      expect(data.createdAt).toBeInstanceOf(Date);
      expect(data.updatedAt).toBe(data.createdAt);
      expect(result).toEqual(data);
    });

    test('rejects a missing question set', async () => {
      questionSetRepository.findById.mockResolvedValue(null);

      await expect(service.create(99, user)).rejects.toMatchObject({
        status: 404,
        code: 'QUESTION_SET_NOT_FOUND',
        message: 'No question set has the id 99.',
      });

      expect(repository.create).not.toHaveBeenCalled();
    });

    test('rejects a user who does not own the question set', async () => {
      questionSetRepository.findById.mockResolvedValue({
        question_set_id: 20,
        host_id: 99,
      });

      await expect(service.create(20, user)).rejects.toMatchObject({
        status: 403,
        code: 'FORBIDDEN',
        message: 'You may start games only from your own question sets.',
      });

      expect(repository.create).not.toHaveBeenCalled();
    });

    test('rejects a non-owner with no role', async () => {
      delete user.role;
      questionSetRepository.findById.mockResolvedValue({
        question_set_id: 20,
        host_id: 99,
      });

      await expect(service.create(20, user)).rejects.toMatchObject({
        status: 403,
        code: 'FORBIDDEN',
      });
      expect(repository.create).not.toHaveBeenCalled();
    });

    test('allows an admin to create a session from another user question set', async () => {
      user.role = 'admin';
      questionSetRepository.findById.mockResolvedValue({
        question_set_id: 20,
        host_id: 99,
      });

      await service.create(20, user);

      expect(repository.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('get', () => {
    test('returns an existing session', async () => {
      await expect(service.get('123456')).resolves.toBe(session);
      expect(repository.findByCode).toHaveBeenCalledWith('123456');
    });

    test('throws SESSION_NOT_FOUND when the session does not exist', async () => {
      repository.findByCode.mockResolvedValue(null);

      await expect(service.get('999999')).rejects.toMatchObject({
        status: 404,
        code: 'SESSION_NOT_FOUND',
        message: 'No game has the join code 999999.',
      });
    });
  });

  describe('changeStatus', () => {
    test('allows the host to start a lobby session', async () => {
      const result = await service.changeStatus('123456', 'RUNNING', user);

      expect(repository.update).toHaveBeenCalledWith(
        session,
        {
          status: 'RUNNING',
          started_at: expect.any(Date),
        }
      );
      expect(result.status).toBe('RUNNING');
    });

    test('allows the host to close a running session', async () => {
      session.status = 'RUNNING';

      const result = await service.changeStatus('123456', 'CLOSED', user);

      expect(repository.update).toHaveBeenCalledWith(
        session,
        {
          status: 'CLOSED',
          ended_at: expect.any(Date),
        }
      );
      expect(result.status).toBe('CLOSED');
    });

    test('rejects a user who is not the host or an admin', async () => {
      session.host_id = 99;
      delete user.role;

      await expect(
        service.changeStatus('123456', 'RUNNING', user)
      ).rejects.toMatchObject({
        status: 403,
        code: 'FORBIDDEN',
        message: 'Only the host may change this game status.',
      });

      expect(repository.update).not.toHaveBeenCalled();
    });

    test('rejects a non-host user with the USER role', async () => {
      session.host_id = 99;
      user.role = 'USER';

      await expect(
        service.changeStatus('123456', 'RUNNING', user)
      ).rejects.toMatchObject({
        status: 403,
        code: 'FORBIDDEN',
        message: 'Only the host may change this game status.',
      });

      expect(repository.update).not.toHaveBeenCalled();
    });
    test('allows an admin to change another host session status', async () => {
      session.host_id = 99;
      user.role = 'ADMIN';

      await service.changeStatus('123456', 'RUNNING', user);

      expect(repository.update).toHaveBeenCalledTimes(1);
    });

    test('rejects an invalid status transition', async () => {
      await expect(
        service.changeStatus('123456', 'CLOSED', user)
      ).rejects.toMatchObject({
        status: 409,
        code: 'INVALID_STATUS_CHANGE',
        message: 'A game cannot change from LOBBY to CLOSED.',
      });

      expect(repository.update).not.toHaveBeenCalled();
    });
  });
});
