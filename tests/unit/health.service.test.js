jest.mock('../../src/repositories/health.repository', () => ({
  ping: jest.fn(),
}));

const healthRepository = require('../../src/repositories/health.repository');
const healthService = require('../../src/services/health.service');

describe('health.service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns up when the database responds', async () => {
    healthRepository.ping.mockResolvedValue();

    await expect(healthService.checkDatabase()).resolves.toBe('up');
    expect(healthRepository.ping).toHaveBeenCalledTimes(1);
  });

  test('returns down when the database ping fails', async () => {
    healthRepository.ping.mockRejectedValue(new Error('Database unavailable'));

    await expect(healthService.checkDatabase()).resolves.toBe('down');
    expect(healthRepository.ping).toHaveBeenCalledTimes(1);
  });
});
