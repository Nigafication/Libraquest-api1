const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

describe('Session and player API', () => {
  let hostToken;
  let otherHostToken;
  let player2Token;
  let player3Token;
  let player4Token;

  let joinSession;
  let lifecycleSession;
  let runningSession;

  async function createSession(token) {
    const response = await request(app)
      .post('/api/v1/sessions')
      .set('Authorization', token)
      .send({ question_set_id: 1 });

    if (response.status !== 201) {
      throw new Error(`Session creation failed: ${JSON.stringify(response.body)}`);
    }

    return response.body;
  }

  beforeAll(async () => {
    hostToken = await bearer('SOR-0001');
    otherHostToken = await bearer('SOR-0005');
    player2Token = await bearer('SOR-0002');
    player3Token = await bearer('SOR-0003');
    player4Token = await bearer('SOR-0004');

    joinSession = await createSession(hostToken);
    lifecycleSession = await createSession(hostToken);
    runningSession = await createSession(hostToken);

    const joinResponse = await request(app)
      .post(`/api/v1/sessions/${runningSession.code}/players`)
      .set('Authorization', player2Token)
      .send({ nickname: 'Active Player' });

    if (joinResponse.status !== 201) {
      throw new Error(`Could not create active player: ${JSON.stringify(joinResponse.body)}`);
    }

    const response = await request(app)
      .patch(`/api/v1/sessions/${runningSession.code}`)
      .set('Authorization', hostToken)
      .send({ status: 'RUNNING' });

    if (response.status !== 200) {
      throw new Error(`Could not start test session: ${JSON.stringify(response.body)}`);
    }
  });

  afterAll(async () => {
    await sequelize.close();
  });

  test('host can create a session from their own question set', async () => {
    expect(joinSession.code).toMatch(/^[1-9]\d{5}$/);
    expect(joinSession.status).toBe('LOBBY');
  });

  test('player cannot create a session', async () => {
    const response = await request(app)
      .post('/api/v1/sessions')
      .set('Authorization', player2Token)
      .send({ question_set_id: 1 });

    expect(response.status).toBe(403);
  });

  test('another host cannot use someone else question set', async () => {
    const response = await request(app)
      .post('/api/v1/sessions')
      .set('Authorization', otherHostToken)
      .send({ question_set_id: 1 });

    expect(response.status).toBe(403);
  });

  test('player can join a lobby', async () => {
    const response = await request(app)
      .post(`/api/v1/sessions/${joinSession.code}/players`)
      .set('Authorization', player3Token)
      .send({ nickname: 'Test Player' });

    expect(response.status).toBe(201);
    expect(response.body.nickname).toBe('Test Player');
    expect(response.body.rejoined).toBe(false);
  });

  test('rejoining does not create another player seat', async () => {
    const response = await request(app)
      .post(`/api/v1/sessions/${joinSession.code}/players`)
      .set('Authorization', player3Token)
      .send({ nickname: 'Test Player' });

    expect(response.status).toBe(200);
    expect(response.body.rejoined).toBe(true);
  });

  test('duplicate nickname is rejected', async () => {
    const response = await request(app)
      .post(`/api/v1/sessions/${joinSession.code}/players`)
      .set('Authorization', player4Token)
      .send({ nickname: 'Test Player' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('NICKNAME_TAKEN');
  });

  test('player already in another running game cannot join', async () => {
    const response = await request(app)
      .post(`/api/v1/sessions/${joinSession.code}/players`)
      .set('Authorization', player2Token)
      .send({ nickname: 'Second Game' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('ALREADY_IN_GAME');
  });

  test('another host cannot change the session status', async () => {
    const response = await request(app)
      .patch(`/api/v1/sessions/${lifecycleSession.code}`)
      .set('Authorization', otherHostToken)
      .send({ status: 'RUNNING' });

    expect(response.status).toBe(403);
  });

  test('player cannot change the session status', async () => {
    const response = await request(app)
      .patch(`/api/v1/sessions/${lifecycleSession.code}`)
      .set('Authorization', player3Token)
      .send({ status: 'RUNNING' });

    expect(response.status).toBe(403);
  });

  test('session owner can start and close their session', async () => {
    const started = await request(app)
      .patch(`/api/v1/sessions/${lifecycleSession.code}`)
      .set('Authorization', hostToken)
      .send({ status: 'RUNNING' });

    expect(started.status).toBe(200);
    expect(started.body.status).toBe('RUNNING');
    expect(started.body.started_at).toBeTruthy();

    const closed = await request(app)
      .patch(`/api/v1/sessions/${lifecycleSession.code}`)
      .set('Authorization', hostToken)
      .send({ status: 'CLOSED' });

    expect(closed.status).toBe(200);
    expect(closed.body.status).toBe('CLOSED');
    expect(closed.body.ended_at).toBeTruthy();
  });

  test('new player cannot join a closed session', async () => {
    const response = await request(app)
      .post(`/api/v1/sessions/${lifecycleSession.code}/players`)
      .set('Authorization', player4Token)
      .send({ nickname: 'Late Player' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('SESSION_NOT_JOINABLE');
  });

  test('public session information can be retrieved', async () => {
    const response = await request(app)
      .get(`/api/v1/sessions/${joinSession.code}`);

    expect(response.status).toBe(200);
    expect(response.body.code).toBe(joinSession.code);
    expect(response.body.status).toBe('LOBBY');
    expect(response.body).not.toHaveProperty('host_id');
  });
});
