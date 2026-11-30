const { app, request } = require('../setup/helpers');
const { User, sequelize } = require('../../src/models');

const TEST_SCHOOL_ID = '9999-8888';
const TEST_EMAIL = 'auth.jest.test@example.com';
const TEST_PASSWORD = 'TestPassword123';

beforeAll(async () => {
  await User.destroy({
    where: {
      school_id: TEST_SCHOOL_ID,
    },
  });
});

afterAll(async () => {
  await User.destroy({
    where: {
      school_id: TEST_SCHOOL_ID,
    },
  });

  await sequelize.close();
});

describe('Authentication API', () => {
  test('a demo user can log in', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        school_id: 'SOR-0001',
        password: 'Aklat-Demo-2026',
      });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.token_type).toBe('Bearer');
    expect(res.body.user.role).toBe('HOST');
    expect(res.body.user).not.toHaveProperty('password_hash');
  });

  test('invalid credentials are rejected', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        school_id: 'SOR-0001',
        password: 'WrongPassword123',
      });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  test('a new user can register without choosing a privileged role', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        school_id: TEST_SCHOOL_ID,
        full_name: 'Jest Test Player',
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
        role: 'host',
      });

    expect(res.status).toBe(201);
    expect(res.body.user.school_id).toBe(TEST_SCHOOL_ID);
    expect(res.body.user.role).toBe('PLAYER');
    expect(res.body.user).not.toHaveProperty('password_hash');
  });

  test('duplicate school IDs are rejected', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        school_id: TEST_SCHOOL_ID,
        full_name: 'Another Test Player',
        email: 'another.auth.jest@example.com',
        password: TEST_PASSWORD,
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SCHOOL_ID_TAKEN');
  });

  test('duplicate email addresses are rejected', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        school_id: '9999-8889',
        full_name: 'Another Test Player',
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  test('registration rejects invalid input', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        school_id: 'INVALID',
        full_name: 'Jest Test Player',
        email: 'not-an-email',
        password: 'weak',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });

  test('an authenticated user can access their profile', async () => {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({
        school_id: TEST_SCHOOL_ID,
        password: TEST_PASSWORD,
      });

    expect(login.status).toBe(200);

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.school_id).toBe(TEST_SCHOOL_ID);
    expect(res.body.user.role).toBe('PLAYER');
    expect(res.body.user).not.toHaveProperty('password_hash');
  });

  test('an unauthenticated user cannot access their profile', async () => {
    const res = await request(app).get('/api/v1/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });
});

describe('Authentication token edge cases', () => {
  const jwt = require('jsonwebtoken');
  const env = require('../../src/config/env');

  test('a malformed Bearer header is rejected', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });

  test('a forged JWT is rejected', async () => {
    const forgedToken = jwt.sign(
      { sub: '1', role: 'PLAYER' },
      'not-the-application-secret',
      { algorithm: 'HS256', expiresIn: '1h' }
    );

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${forgedToken}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });

  test('an expired JWT is rejected with an expiration message', async () => {
    const expiredToken = jwt.sign(
      { sub: '1', role: 'PLAYER' },
      env.jwt.secret,
      { algorithm: 'HS256', expiresIn: -1 }
    );

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
    expect(res.body.error.message).toMatch(/login has expired/i);
  });

  test('a valid JWT for a nonexistent account is rejected', async () => {
    const tokenForMissingAccount = jwt.sign(
      { sub: String(Number.MAX_SAFE_INTEGER), role: 'PLAYER' },
      env.jwt.secret,
      { algorithm: 'HS256', expiresIn: '1h' }
    );

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tokenForMissingAccount}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });
});
