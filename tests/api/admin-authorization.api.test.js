const { app, request } = require('../setup/helpers');
const { User, QuestionSet, sequelize } = require('../../src/models');
const password = require('../../src/security/password');

const ADMIN_SCHOOL_ID = 'SOR-9999';
const ADMIN_EMAIL = 'admin.jest.test@example.com';
const ADMIN_PASSWORD = 'AdminTestPassword123';

describe('Admin authorization API', () => {
  let adminToken;
  let questionSet;
  let questionId;

  beforeAll(async () => {
    await User.destroy({
      where: { school_id: ADMIN_SCHOOL_ID },
    });

    const host = await User.findOne({
      where: { school_id: 'SOR-0001' },
    });

    if (!host) {
      throw new Error('Seeded host account was not found.');
    }

    await User.create({
      school_id: ADMIN_SCHOOL_ID,
      full_name: 'Jest Admin',
      email: ADMIN_EMAIL,
      role: 'admin',
      password_hash: await password.hash(ADMIN_PASSWORD),
    });

    questionSet = await QuestionSet.create({
      host_id: host.user_id,
      title: 'Admin Authorization Test',
      description: 'Temporary private question set',
      subject: 'Testing',
      is_public: false,
    });

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({
        school_id: ADMIN_SCHOOL_ID,
        password: ADMIN_PASSWORD,
      });

    if (login.status !== 200) {
      throw new Error(`Admin login failed: ${JSON.stringify(login.body)}`);
    }

    adminToken = `Bearer ${login.body.token}`;
  });

  afterAll(async () => {
    if (questionSet) {
      await QuestionSet.destroy({
        where: { set_id: questionSet.set_id },
      });
    }

    await User.destroy({
      where: { school_id: ADMIN_SCHOOL_ID },
    });

    await sequelize.close();
  });

  test('lowercase admin can manage another host question set and its questions', async () => {
    const setId = questionSet.set_id;

    const list = await request(app)
      .get('/api/v1/question-sets')
      .set('Authorization', adminToken);

    expect(list.status).toBe(200);
    expect(list.body.data.some((set) => set.id === setId)).toBe(true);

    const details = await request(app)
      .get(`/api/v1/question-sets/${setId}`)
      .set('Authorization', adminToken);

    expect(details.status).toBe(200);
    expect(details.body.id).toBe(setId);

    const updateSet = await request(app)
      .patch(`/api/v1/question-sets/${setId}`)
      .set('Authorization', adminToken)
      .send({ title: 'Updated Admin Test Set' });

    expect(updateSet.status).toBe(200);

    const createQuestion = await request(app)
      .post(`/api/v1/question-sets/${setId}/questions`)
      .set('Authorization', adminToken)
      .send({
        question_text: 'What is 2 + 2?',
        option_a: '3',
        option_b: '4',
        option_c: '5',
        option_d: '6',
        correct_option: 'B',
      });

    expect(createQuestion.status).toBe(201);
    questionId = createQuestion.body.question_id;

    const listQuestions = await request(app)
      .get(`/api/v1/question-sets/${setId}/questions`)
      .set('Authorization', adminToken);

    expect(listQuestions.status).toBe(200);
    expect(listQuestions.body.data).toHaveLength(1);

    const updateQuestion = await request(app)
      .patch(`/api/v1/question-sets/${setId}/questions/${questionId}`)
      .set('Authorization', adminToken)
      .send({ question_text: 'What is 3 + 3?' });

    expect(updateQuestion.status).toBe(200);
    expect(updateQuestion.body.question_text).toBe('What is 3 + 3?');

    const deleteQuestion = await request(app)
      .delete(`/api/v1/question-sets/${setId}/questions/${questionId}`)
      .set('Authorization', adminToken);

    expect(deleteQuestion.status).toBe(204);
  });
});
