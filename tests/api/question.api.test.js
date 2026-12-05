const { app, request, bearer } = require('../setup/helpers');
const { QuestionSet, Question, sequelize } = require('../../src/models');

describe('Question API pagination, sorting, and search', () => {
  let hostToken;
  let setId;
  const questionIds = [];

  const questionTexts = [
    'API Search Alpha',
    'API Search Charlie',
    'API Search Bravo',
  ];

  beforeAll(async () => {
    hostToken = await bearer('SOR-0001');

    const setResponse = await request(app)
      .post('/api/v1/question-sets')
      .set('Authorization', hostToken)
      .send({
        title: 'Question API Listing Test',
        subject: 'API Testing',
        description: 'Temporary set for question listing tests',
      });

    if (setResponse.status !== 201) {
      throw new Error(`Question set creation failed: ${JSON.stringify(setResponse.body)}`);
    }

    setId = setResponse.body.id;

    for (const [index, questionText] of questionTexts.entries()) {
      const response = await request(app)
        .post(`/api/v1/question-sets/${setId}/questions`)
        .set('Authorization', hostToken)
        .send({
          question_text: questionText,
          option_a: 'Option A',
          option_b: 'Option B',
          option_c: 'Option C',
          option_d: 'Option D',
          correct_option: 'B',
        });

      if (response.status !== 201) {
        throw new Error(`Question creation failed: ${JSON.stringify(response.body)}`);
      }

      questionIds.push(response.body.question_id);
    }
  });

  afterAll(async () => {
    if (questionIds.length) {
      await Question.destroy({
        where: { question_id: questionIds },
      });
    }

    if (setId) {
      await QuestionSet.destroy({
        where: { set_id: setId },
      });
    }

    await sequelize.close();
  });

  test('lists questions across separate pages', async () => {
    const firstPage = await request(app)
      .get(`/api/v1/question-sets/${setId}/questions?page=1&limit=2&sort=question_text&order=asc`)
      .set('Authorization', hostToken);

    const secondPage = await request(app)
      .get(`/api/v1/question-sets/${setId}/questions?page=2&limit=2&sort=question_text&order=asc`)
      .set('Authorization', hostToken);

    expect(firstPage.status).toBe(200);
    expect(secondPage.status).toBe(200);

    expect(firstPage.body.data).toHaveLength(2);
    expect(secondPage.body.data).toHaveLength(1);

    expect(firstPage.body.meta).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      pages: 2,
    });

    expect(secondPage.body.meta.page).toBe(2);

    const firstIds = firstPage.body.data.map((question) => question.question_id);
    const secondIds = secondPage.body.data.map((question) => question.question_id);

    expect(firstIds.some((id) => secondIds.includes(id))).toBe(false);
  });

  test('sorts questions by question text in ascending order', async () => {
    const response = await request(app)
      .get(`/api/v1/question-sets/${setId}/questions?sort=question_text&order=asc`)
      .set('Authorization', hostToken);

    expect(response.status).toBe(200);

    const texts = response.body.data.map((question) => question.question_text);

    expect(texts).toEqual([
      'API Search Alpha',
      'API Search Bravo',
      'API Search Charlie',
    ]);
  });

  test('searches questions by question text', async () => {
    const response = await request(app)
      .get(`/api/v1/question-sets/${setId}/questions?q=API%20Search%20Bravo`)
      .set('Authorization', hostToken);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].question_text).toBe('API Search Bravo');
  });

  test.each([
    ['page', '0'],
    ['sort', 'invalid_column'],
  ])('rejects invalid %s query parameters', async (parameter, value) => {
    const response = await request(app)
      .get(`/api/v1/question-sets/${setId}/questions?${parameter}=${value}`)
      .set('Authorization', hostToken);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
  });
});
