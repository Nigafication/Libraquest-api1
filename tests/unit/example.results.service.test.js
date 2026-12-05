jest.mock('../../src/repositories/results.repository', () => ({
  findFinishedGamePlayers: jest.fn(),
}));

const resultsRepository = require('../../src/repositories/results.repository');
const { rankPlayers, listFinishedGames } = require('../../src/services/results.service');

const p = (nickname, score, completed = true) => ({ nickname, score, completed });

test('equal scores share a rank, and the next rank skips', () => {
  const ranked = rankPlayers([p('Rina', 6824), p('Dale', 3900), p('Pao', 3900), p('Ana', 100)]);
  expect(ranked.map((r) => [r.nickname, r.rank])).toEqual([['Rina', 1], ['Dale', 2], ['Pao', 2], ['Ana', 4]]);
});

test('a player who did not complete the game has no rank', () => {
  const ranked = rankPlayers([p('Rina', 100), p('Lia', 9000, false)]);
  expect(ranked.find((r) => r.nickname === 'Lia').rank).toBeNull();
  expect(ranked.find((r) => r.nickname === 'Rina').rank).toBe(1);
});

test('lists finished games in chronological order', async () => {
  resultsRepository.findFinishedGamePlayers.mockResolvedValue([
    {
      session_code: 'LATER',
      started_at: null,
      ended_at: '2026-11-30T11:00:00.000Z',
      school_id: 2,
      nickname: 'Lia',
      score: 800,
      completed: true,
    },
    {
      session_code: 'EARLIER',
      started_at: '2026-11-30T08:00:00.000Z',
      ended_at: '2026-11-30T09:00:00.000Z',
      school_id: 1,
      nickname: 'Rina',
      score: 900,
      completed: true,
    },
  ]);

  const result = await listFinishedGames();

  expect(result.map((game) => game.session_code)).toEqual(['EARLIER', 'LATER']);
  expect(result[1].started_at).toBeNull();
  expect(resultsRepository.findFinishedGamePlayers).toHaveBeenCalledWith(undefined);
});
