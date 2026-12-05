jest.mock('express-validator', () => ({
  matchedData: jest.fn(),
}));

jest.mock('../../src/services/player.service', () => ({
  join: jest.fn(),
  list: jest.fn(),
}));

const { matchedData } = require('express-validator');
const service = require('../../src/services/player.service');
const controller = require('../../src/controllers/player.controller');

describe('player.controller', () => {
  let req;
  let res;

  const session = {
    join_code: 'ABC123',
    status: 'LOBBY',
    started_at: null,
    ended_at: null,
  };

  const player = {
    player_id: 1,
    nickname: 'PlayerOne',
    total_stars: 10,
    completed: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    req = {
      user: { user_id: 12 },
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  describe('join', () => {
    test('returns 201 when a new player joins', async () => {
      matchedData.mockReturnValue({
        code: 'ABC123',
        nickname: 'PlayerOne',
      });
      service.join.mockResolvedValue({
        player,
        session,
        created: true,
      });

      await controller.join(req, res);

      expect(service.join).toHaveBeenCalledWith(
        'ABC123',
        'PlayerOne',
        req.user
      );
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        player_id: 1,
        nickname: 'PlayerOne',
        score: 10,
        completed: false,
        rejoined: false,
        session: {
          code: 'ABC123',
          status: 'LOBBY',
          started_at: null,
          ended_at: null,
        },
      });
    });

    test('returns 200 when an existing player rejoins', async () => {
      matchedData.mockReturnValue({
        code: 'ABC123',
        nickname: 'PlayerOne',
      });
      service.join.mockResolvedValue({
        player,
        session: {
          ...session,
          status: 'RUNNING',
          started_at: '2026-11-30T10:00:00.000Z',
        },
        created: false,
      });

      await controller.join(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        player_id: 1,
        nickname: 'PlayerOne',
        score: 10,
        completed: false,
        rejoined: true,
        session: {
          code: 'ABC123',
          status: 'RUNNING',
          started_at: '2026-11-30T10:00:00.000Z',
          ended_at: null,
        },
      });
    });
  });

  describe('list', () => {
    test('returns the session and formatted player list', async () => {
      const secondPlayer = {
        player_id: 2,
        nickname: 'PlayerTwo',
        total_stars: 5,
        completed: true,
      };

      matchedData.mockReturnValue({ code: 'ABC123' });
      service.list.mockResolvedValue({
        session: {
          ...session,
          status: 'CLOSED',
          started_at: '2026-11-30T10:00:00.000Z',
          ended_at: '2026-11-30T10:15:00.000Z',
        },
        players: [player, secondPlayer],
      });

      await controller.list(req, res);

      expect(service.list).toHaveBeenCalledWith('ABC123');
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        session: {
          code: 'ABC123',
          status: 'CLOSED',
          started_at: '2026-11-30T10:00:00.000Z',
          ended_at: '2026-11-30T10:15:00.000Z',
        },
        players: [
          {
            player_id: 1,
            nickname: 'PlayerOne',
            score: 10,
            completed: false,
          },
          {
            player_id: 2,
            nickname: 'PlayerTwo',
            score: 5,
            completed: true,
          },
        ],
      });
    });

    test('returns an empty player list when the session has no players', async () => {
      matchedData.mockReturnValue({ code: 'EMPTY1' });
      service.list.mockResolvedValue({
        session: {
          join_code: 'EMPTY1',
          status: 'LOBBY',
          started_at: null,
          ended_at: null,
        },
        players: [],
      });

      await controller.list(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        session: {
          code: 'EMPTY1',
          status: 'LOBBY',
          started_at: null,
          ended_at: null,
        },
        players: [],
      });
    });
  });
});
