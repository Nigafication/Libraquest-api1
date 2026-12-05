jest.mock('../../src/services/results.service', () => ({
  listFinishedGames: jest.fn(),
}));

const gameInfo = require('../../src/config/game-info');
const resultsService = require('../../src/services/results.service');
const controller = require('../../src/controllers/results.controller');

describe('results.controller', () => {
  let req;
  let res;

  beforeEach(() => {
    jest.clearAllMocks();

    req = { query: {} };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  test('returns 400 when since is not a valid date', async () => {
    req.query.since = 'not-a-date';

    await controller.getResults(req, res);

    expect(resultsService.listFinishedGames).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'INVALID_SINCE',
        message: 'since must be a date and time, for example 2026-10-20T00:00:00Z.',
      },
    });
  });

  test('passes a valid since date to the service', async () => {
    const since = '2026-10-20T00:00:00Z';
    const results = [{ session_id: 10, players: [] }];

    req.query.since = since;
    resultsService.listFinishedGames.mockResolvedValue(results);

    await controller.getResults(req, res);

    expect(resultsService.listFinishedGames).toHaveBeenCalledWith(new Date(since));
    expect(res.status).toHaveBeenCalledWith(200);

    const response = res.json.mock.calls[0][0];

    expect(response).toEqual({
      game: gameInfo.slug,
      developer: gameInfo.developer,
      generated_at: expect.any(String),
      results,
    });
    expect(Number.isNaN(Date.parse(response.generated_at))).toBe(false);
  });

  test('passes null when since is omitted', async () => {
    const results = [];

    resultsService.listFinishedGames.mockResolvedValue(results);

    await controller.getResults(req, res);

    expect(resultsService.listFinishedGames).toHaveBeenCalledWith(null);
    expect(res.status).toHaveBeenCalledWith(200);

    const response = res.json.mock.calls[0][0];

    expect(response).toEqual({
      game: gameInfo.slug,
      developer: gameInfo.developer,
      generated_at: expect.any(String),
      results: [],
    });
    expect(Number.isNaN(Date.parse(response.generated_at))).toBe(false);
  });
});
