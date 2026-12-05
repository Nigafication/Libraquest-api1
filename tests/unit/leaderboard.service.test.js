jest.mock('../../src/repositories/session.repository', () => ({
  findByCode: jest.fn(),
}));

jest.mock('../../src/repositories/player.repository', () => ({
  findAllBySession: jest.fn(),
}));

const sessionRepository = require('../../src/repositories/session.repository');
const playerRepository = require('../../src/repositories/player.repository');
const service = require('../../src/services/leaderboard.service');

describe('leaderboard.service', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    sessionRepository.findByCode.mockResolvedValue({
      session_id: 5,
      join_code: 'ABC123',
      status: 'CLOSED',
    });

    playerRepository.findAllBySession.mockResolvedValue([
      {
        player_id: 10,
        nickname: 'Rina',
        total_stars: 45,
        total_response_time: 12000,
        completed: true,
      },
      {
        player_id: 11,
        nickname: 'Dale',
        total_stars: 30,
        total_response_time: 15000,
        completed: false,
      },
    ]);
  });

  test('throws SESSION_NOT_FOUND when the session does not exist', async () => {
    sessionRepository.findByCode.mockResolvedValue(null);

    await expect(service.getLeaderboard('BAD123')).rejects.toMatchObject({
      status: 404,
      code: 'SESSION_NOT_FOUND',
      message: 'No game has the join code BAD123.',
    });

    expect(playerRepository.findAllBySession).not.toHaveBeenCalled();
  });

  test('returns the session and ranked player information', async () => {
    const result = await service.getLeaderboard('ABC123');

    expect(sessionRepository.findByCode).toHaveBeenCalledWith('ABC123');
    expect(playerRepository.findAllBySession).toHaveBeenCalledWith(5);

    expect(result).toEqual({
      session: {
        code: 'ABC123',
        status: 'CLOSED',
      },
      leaderboard: [
        {
          rank: 1,
          player_id: 10,
          nickname: 'Rina',
          total_stars: 45,
          total_response_time: 12000,
          completed: true,
        },
        {
          rank: 2,
          player_id: 11,
          nickname: 'Dale',
          total_stars: 30,
          total_response_time: 15000,
          completed: false,
        },
      ],
    });
  });

  test('assigns shared ranks to players with equal stars', async () => {
    playerRepository.findAllBySession.mockResolvedValue([
      { player_id: 10, nickname: 'Rina', total_stars: 45, total_response_time: 12000, completed: true },
      { player_id: 11, nickname: 'Dale', total_stars: 30, total_response_time: 15000, completed: true },
      { player_id: 12, nickname: 'Pao', total_stars: 30, total_response_time: 16000, completed: true },
      { player_id: 13, nickname: 'Ana', total_stars: 10, total_response_time: 18000, completed: true },
    ]);

    const result = await service.getLeaderboard('ABC123');

    expect(result.leaderboard.map((player) => player.rank)).toEqual([1, 2, 2, 4]);
  });

  test('returns an empty leaderboard when the session has no players', async () => {
    playerRepository.findAllBySession.mockResolvedValue([]);

    const result = await service.getLeaderboard('ABC123');

    expect(result).toEqual({
      session: {
        code: 'ABC123',
        status: 'CLOSED',
      },
      leaderboard: [],
    });
  });
});
