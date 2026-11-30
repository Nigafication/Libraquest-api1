const {
  calculateStarsAwarded,
} = require('../../src/utils/gameplay-scoring');

describe('Gameplay star scoring', () => {
  test.each([
    [30000, 0, 5],
    [30000, 7500, 5],
    [30000, 7501, 3],
    [30000, 15000, 3],
    [30000, 15001, 1],
    [30000, 29999, 1],
    [30000, 30000, 0],

    [25000, 0, 5],
    [25000, 6250, 5],
    [25000, 6251, 3],
    [25000, 12500, 3],
    [25000, 12501, 1],
    [25000, 24999, 1],
    [25000, 25000, 0],

    [15000, 0, 5],
    [15000, 3750, 5],
    [15000, 3751, 3],
    [15000, 7500, 3],
    [15000, 7501, 1],
    [15000, 14999, 1],
    [15000, 15000, 0],
  ])(
    'awards the correct stars for a %i ms limit and %i ms response',
    (timeLimitMs, responseTimeMs, expectedStars) => {
      expect(
        calculateStarsAwarded(responseTimeMs, timeLimitMs, true)
      ).toBe(expectedStars);
    }
  );

  test.each([0, 1000, 7500, 15000, 29999])(
    'awards zero stars for an incorrect answer at %i ms',
    (responseTimeMs) => {
      expect(
        calculateStarsAwarded(responseTimeMs, 30000, false)
      ).toBe(0);
    }
  );
});
