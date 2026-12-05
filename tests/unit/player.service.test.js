const sessionRepository = require('../../src/repositories/session.repository');
const playerRepository = require('../../src/repositories/player.repository');
const service = require('../../src/services/player.service');

jest.mock('../../src/repositories/session.repository', () => ({
  findByCode: jest.fn(),
}));

jest.mock('../../src/repositories/player.repository', () => ({
  findSeat: jest.fn(),
  findRunningSeatElsewhere: jest.fn(),
  countSeats: jest.fn(),
  create: jest.fn(),
  findAllBySession: jest.fn(),
}));

describe('player.service', () => {
  const user = { user_id: 12 };
  const session = {
    session_id: 100,
    status: 'LOBBY',
    max_players: 4,
  };
  const player = {
    player_id: 1,
    session_id: 100,
    user_id: 12,
    nickname: 'PlayerOne',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    sessionRepository.findByCode.mockResolvedValue(session);
    playerRepository.findSeat.mockResolvedValue(null);
    playerRepository.findRunningSeatElsewhere.mockResolvedValue(null);
    playerRepository.countSeats.mockResolvedValue(1);
    playerRepository.create.mockResolvedValue(player);
  });

  describe('join', () => {
    test('throws SESSION_NOT_FOUND when the join code does not exist', async () => {
      sessionRepository.findByCode.mockResolvedValue(null);

      await expect(
        service.join('BAD123', 'PlayerOne', user)
      ).rejects.toMatchObject({
        status: 404,
        code: 'SESSION_NOT_FOUND',
        message: 'No game has the join code BAD123.',
      });

      expect(playerRepository.findSeat).not.toHaveBeenCalled();
    });

    test('returns the existing seat without creating another player', async () => {
      const existing = { ...player, player_id: 5 };
      playerRepository.findSeat.mockResolvedValue(existing);

      await expect(
        service.join('ABC123', 'NewNickname', user)
      ).resolves.toEqual({
        session,
        player: existing,
        created: false,
      });

      expect(playerRepository.findRunningSeatElsewhere).not.toHaveBeenCalled();
      expect(playerRepository.countSeats).not.toHaveBeenCalled();
      expect(playerRepository.create).not.toHaveBeenCalled();
    });

    test('throws ALREADY_IN_GAME when the user has another running seat', async () => {
      playerRepository.findRunningSeatElsewhere.mockResolvedValue({
        player_id: 9,
      });

      await expect(
        service.join('ABC123', 'PlayerOne', user)
      ).rejects.toMatchObject({
        status: 409,
        code: 'ALREADY_IN_GAME',
        message: 'You are still playing another game. Finish it first.',
      });

      expect(playerRepository.countSeats).not.toHaveBeenCalled();
      expect(playerRepository.create).not.toHaveBeenCalled();
    });

    test('throws SESSION_NOT_JOINABLE when the session is not in the lobby', async () => {
      sessionRepository.findByCode.mockResolvedValue({
        ...session,
        status: 'RUNNING',
      });

      await expect(
        service.join('ABC123', 'PlayerOne', user)
      ).rejects.toMatchObject({
        status: 409,
        code: 'SESSION_NOT_JOINABLE',
        message: 'This game has already started or ended.',
      });

      expect(playerRepository.countSeats).not.toHaveBeenCalled();
      expect(playerRepository.create).not.toHaveBeenCalled();
    });

    test('throws SESSION_FULL when all player seats are taken', async () => {
      playerRepository.countSeats.mockResolvedValue(4);

      await expect(
        service.join('ABC123', 'PlayerOne', user)
      ).rejects.toMatchObject({
        status: 409,
        code: 'SESSION_FULL',
        message: 'This game is full.',
      });

      expect(playerRepository.countSeats).toHaveBeenCalledWith(100);
      expect(playerRepository.create).not.toHaveBeenCalled();
    });

    test('creates a player when the session has an available seat', async () => {
      playerRepository.countSeats.mockResolvedValue(3);

      await expect(
        service.join('ABC123', 'PlayerOne', user)
      ).resolves.toEqual({
        session,
        player,
        created: true,
      });

      expect(sessionRepository.findByCode).toHaveBeenCalledWith('ABC123');
      expect(playerRepository.findSeat).toHaveBeenCalledWith(100, 12);
      expect(playerRepository.findRunningSeatElsewhere).toHaveBeenCalledWith(
        12,
        100
      );
      expect(playerRepository.countSeats).toHaveBeenCalledWith(100);
      expect(playerRepository.create).toHaveBeenCalledWith({
        session_id: 100,
        user_id: 12,
        nickname: 'PlayerOne',
        total_stars: 0,
        total_response_time: 0,
        completed: false,
      });
    });

    test('allows joining when the number of seats is below the maximum', async () => {
      playerRepository.countSeats.mockResolvedValue(0);

      await expect(
        service.join('ABC123', 'PlayerOne', user)
      ).resolves.toMatchObject({
        created: true,
        player,
      });
    });
  });

  describe('list', () => {
    test('throws SESSION_NOT_FOUND when the join code does not exist', async () => {
      sessionRepository.findByCode.mockResolvedValue(null);

      await expect(
        service.list('BAD123')
      ).rejects.toMatchObject({
        status: 404,
        code: 'SESSION_NOT_FOUND',
        message: 'No game has the join code BAD123.',
      });

      expect(playerRepository.findAllBySession).not.toHaveBeenCalled();
    });

    test('returns the session and its players', async () => {
      const players = [player, { ...player, player_id: 2 }];
      playerRepository.findAllBySession.mockResolvedValue(players);

      await expect(service.list('ABC123')).resolves.toEqual({
        session,
        players,
      });

      expect(sessionRepository.findByCode).toHaveBeenCalledWith('ABC123');
      expect(playerRepository.findAllBySession).toHaveBeenCalledWith(100);
    });
  });
});
