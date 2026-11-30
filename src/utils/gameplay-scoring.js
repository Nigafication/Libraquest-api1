function calculateStarsAwarded(responseTimeMs, timeLimitMs, isCorrect) {
  if (!isCorrect || responseTimeMs >= timeLimitMs) {
    return 0;
  }

  if (responseTimeMs <= timeLimitMs * 0.25) {
    return 5;
  }

  if (responseTimeMs <= timeLimitMs * 0.5) {
    return 3;
  }

  return 1;
}

module.exports = { calculateStarsAwarded };
