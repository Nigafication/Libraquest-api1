const {
  sequelize,
  QuestionSet,
  GameSession,
  Player,
  Question,
  PlayerQuestionAttempt,
} = require('../../src/models');

const { request, bearer } = require('../setup/helpers');

describe('Gameplay API', () => {
  let hostToken;
  let playerToken;
  let testSet;
  let testSession;
  let testPlayer;

  beforeAll(async () => {
    hostToken = await bearer('SOR-0001');
    playerToken = await bearer('SOR-0006');

    testSet = await QuestionSet.create({
      host_id: 1,
      title: 'Gameplay API Test Set',
      description: 'Temporary questions for gameplay API tests.',
      subject: 'Testing',
      grade_level: 'College',
      is_public: false,
    });

    await Question.bulkCreate(
      Array.from({ length: 10 }, (_, index) => ({
        set_id: testSet.set_id,
        question_text: `Question ${index + 1} text`,
        option_a: `Question ${index + 1} option A`,
        option_b: `Question ${index + 1} option B`,
        option_c: `Question ${index + 1} option C`,
        option_d: `Question ${index + 1} option D`,
        correct_option: 'A',
      }))
    );

    const createdSession = await request(require('../../src/app'))
      .post('/api/v1/sessions')
      .set('Authorization', hostToken)
      .send({ question_set_id: testSet.set_id });

    expect(createdSession.status).toBe(201);
    testSession = await GameSession.findOne({
      where: { join_code: createdSession.body.code },
    });

    const joined = await request(require('../../src/app'))
      .post(`/api/v1/sessions/${createdSession.body.code}/players`)
      .set('Authorization', playerToken)
      .send({ nickname: 'Gameplay Tester' });

    expect(joined.status).toBe(201);
    testPlayer = await Player.findByPk(joined.body.player_id);

    const started = await request(require('../../src/app'))
      .patch(`/api/v1/sessions/${createdSession.body.code}`)
      .set('Authorization', hostToken)
      .send({ status: 'RUNNING' });

    expect(started.status).toBe(200);
  });

  afterAll(async () => {
    if (testPlayer) {
      await PlayerQuestionAttempt.destroy({
        where: { player_id: testPlayer.player_id },
      });
      await Player.destroy({
        where: { player_id: testPlayer.player_id },
      });
    }

    if (testSession) {
      await GameSession.destroy({
        where: { session_id: testSession.session_id },
      });
    }

    if (testSet) {
      await Question.destroy({
        where: { set_id: testSet.set_id },
      });
      await QuestionSet.destroy({
        where: { set_id: testSet.set_id },
      });
    }

    await sequelize.close();
  });

  test('persists question order, records timeouts, and accepts correct displayed choices', async () => {
    const code = testSession.join_code;
    const app = require('../../src/app');

    const firstResponse = await request(app)
      .get(`/api/v1/sessions/${code}/questions/current`)
      .set('Authorization', playerToken);

    expect(firstResponse.status).toBe(200);
    expect(firstResponse.body.completed).toBe(false);
    expect(firstResponse.body.position).toBe(1);
    expect(firstResponse.body.options).toHaveLength(4);
    expect(firstResponse.body).not.toHaveProperty('correct_option');

    const refreshedResponse = await request(app)
      .get(`/api/v1/sessions/${code}/questions/current`)
      .set('Authorization', playerToken);

    expect(refreshedResponse.status).toBe(200);
    expect(refreshedResponse.body.question).toBe(firstResponse.body.question);
    expect(refreshedResponse.body.options).toEqual(firstResponse.body.options);

    const firstAttempt = await PlayerQuestionAttempt.findOne({
      where: {
        player_id: testPlayer.player_id,
        sequence_position: 1,
      },
    });

    await firstAttempt.update({
      started_at: new Date(Date.now() - 31000),
    });

    const afterTimeout = await request(app)
      .get(`/api/v1/sessions/${code}/questions/current`)
      .set('Authorization', playerToken);

    expect(afterTimeout.status).toBe(200);
    expect(afterTimeout.body.position).toBe(2);

    await firstAttempt.reload();
    expect(firstAttempt.is_correct).toBe(false);
    expect(firstAttempt.response_time_ms).toBe(30000);
    expect(firstAttempt.stars_awarded).toBe(0);

    for (let index = 0; index < 9; index += 1) {
      const current = await request(app)
        .get(`/api/v1/sessions/${code}/questions/current`)
        .set('Authorization', playerToken);

      expect(current.status).toBe(200);
      expect(current.body.completed).toBe(false);
      expect(current.body.options).toHaveLength(4);
      expect(current.body).not.toHaveProperty('correct_option');

      const questionNumber = Number(
        current.body.question.match(/\d+/)[0]
      );

      const correctDisplayedChoice = current.body.options.find(
        (option) => option.text === `Question ${questionNumber} option A`
      );

      expect(correctDisplayedChoice).toBeTruthy();

      const currentAttempt = await PlayerQuestionAttempt.findOne({
        where: {
          player_id: testPlayer.player_id,
          sequence_position: current.body.position,
        },
      });

      expect(currentAttempt).toBeTruthy();

      await currentAttempt.update({
        started_at: new Date(Date.now() - 100),
      });

      const answered = await request(app)
        .post(
          `/api/v1/sessions/${code}/questions/${current.body.position}/answer`
        )
        .set('Authorization', playerToken)
        .send({ answer: correctDisplayedChoice.label });

      expect(answered.status).toBe(200);
      expect(answered.body.accepted).toBe(true);
      expect(answered.body).not.toHaveProperty('is_correct');
      expect(answered.body.stars_awarded).toBe(5);
      if (index === 0) {
        const duplicateAnswer = await request(app)
          .post(`/api/v1/sessions/${code}/questions/${current.body.position}/answer`)
          .set('Authorization', playerToken)
          .send({ answer: correctDisplayedChoice.label });

        expect(duplicateAnswer.status).toBe(409);
        expect(duplicateAnswer.body.error.code).toBe('QUESTION_NOT_CURRENT');
      }
    }

    const completed = await request(app)
      .get(`/api/v1/sessions/${code}/questions/current`)
      .set('Authorization', playerToken);

    expect(completed.status).toBe(200);
    expect(completed.body.completed).toBe(true);

    const leaderboard = await request(app)
      .get("/api/v1/sessions/" + code + "/leaderboard");

    expect(leaderboard.status).toBe(200);
    expect(leaderboard.body.session.code).toBe(code);
    expect(leaderboard.body.leaderboard).toHaveLength(1);
    expect(leaderboard.body.leaderboard[0]).toMatchObject({
      rank: 1,
      player_id: testPlayer.player_id,
      nickname: "Gameplay Tester",
      completed: true,
    });
    expect(leaderboard.body.leaderboard[0]).toHaveProperty("total_response_time");
    expect(leaderboard.body.leaderboard[0].total_stars).toBe(45);

    const attempts = await PlayerQuestionAttempt.findAll({
      where: { player_id: testPlayer.player_id },
    });

    expect(attempts).toHaveLength(10);
    expect(attempts.filter((attempt) => attempt.is_correct === true)).toHaveLength(9);
    expect(attempts.filter((attempt) => attempt.is_correct === false)).toHaveLength(1);
    expect(
      attempts.reduce((total, attempt) => total + attempt.stars_awarded, 0)
    ).toBe(45);

    await testPlayer.reload();
    expect(testPlayer.completed).toBe(true);
  });
});
