const gameInfo = require('../../src/config/game-info');
const controller = require('../../src/controllers/game-info.controller');

describe('game-info.controller', () => {
  test('returns game information with HTTP 200', () => {
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    controller.getGameInfo({}, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(gameInfo);
  });
});
