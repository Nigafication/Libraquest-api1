const { app, request, bearer } = require('../setup/helpers');
const { QuestionSet, Question, sequelize } = require('../../src/models');

describe('Question set API', () => {
  let hostToken;
  let otherHostToken;
  const createdSetIds = [];

  const temporarySets = [
    { title: 'Pagination Alpha', subject: 'SearchSubjectAlpha', description: 'SearchDescriptionAlpha' },
    { title: 'Pagination Charlie', subject: 'SearchSubjectCharlie', description: 'SearchDescriptionCharlie' },
    { title: 'Pagination Bravo', subject: 'SearchSubjectBravo', description: 'SearchDescriptionBravo' },
  ];

  beforeAll(async () => {
    hostToken = await bearer('SOR-0001');
    otherHostToken = await bearer('SOR-0005');

    for (const set of temporarySets) {
      const response = await request(app)
        .post('/api/v1/question-sets')
        .set('Authorization', hostToken)
        .send(set);

      if (response.status !== 201) {
        throw new Error(`Question set creation failed: ${JSON.stringify(response.body)}`);
      }

      createdSetIds.push(response.body.id);
    }
  });

  afterAll(async () => {
    if (createdSetIds.length) {
      await QuestionSet.destroy({
        where: { set_id: createdSetIds },
      });
    }

    await sequelize.close();
  });

  test('host sees only their own question sets', async () => {
    const ownSets = await request(app)
      .get('/api/v1/question-sets')
      .set('Authorization', hostToken);

    const otherSets = await request(app)
      .get('/api/v1/question-sets')
      .set('Authorization', otherHostToken);

    expect(ownSets.status).toBe(200);
    expect(ownSets.body.data.length).toBe(4);
    expect(ownSets.body.data.every((set) => set.host_id === 1)).toBe(true);

    expect(otherSets.status).toBe(200);
    expect(otherSets.body.data.length).toBe(1);
    expect(otherSets.body.data[0].host_id).toBe(5);
  });

  test('includes serialized questions when requested', async () => {
    const setId = createdSetIds[0];
    const question = await Question.create({
      set_id: setId,
      question_text: 'What is the correct answer?',
      option_a: 'Option A',
      option_b: 'Option B',
      option_c: 'Option C',
      option_d: 'Option D',
      correct_option: 'B',
    });

    try {
      const included = await request(app)
        .get(`/api/v1/question-sets/${setId}?include=questions`)
        .set('Authorization', hostToken);

      const omitted = await request(app)
        .get(`/api/v1/question-sets/${setId}`)
        .set('Authorization', hostToken);

      expect(included.status).toBe(200);
      expect(included.body.questions).toHaveLength(1);
      expect(included.body.questions[0]).toEqual(expect.objectContaining({
        question_id: question.question_id,
        set_id: setId,
        question_text: 'What is the correct answer?',
        option_a: 'Option A',
        option_b: 'Option B',
        option_c: 'Option C',
        option_d: 'Option D',
        correct_option: 'B',
        created_at: expect.any(String),
        updated_at: expect.any(String),
      }));

      expect(omitted.status).toBe(200);
      expect(omitted.body).not.toHaveProperty('questions');
    } finally {
      await question.destroy();
    }
  });

  test('list response includes pagination metadata', async () => {
    const response = await request(app)
      .get('/api/v1/question-sets')
      .set('Authorization', hostToken);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('data');
    expect(response.body).toHaveProperty('meta');
    expect(response.body.meta).toEqual({
      page: 1,
      limit: 10,
      total: 4,
      pages: 1,
    });
  });

  test('question sets can be retrieved across separate pages', async () => {
    const firstPage = await request(app)
      .get('/api/v1/question-sets?page=1&limit=2')
      .set('Authorization', hostToken);

    const secondPage = await request(app)
      .get('/api/v1/question-sets?page=2&limit=2')
      .set('Authorization', hostToken);

    expect(firstPage.status).toBe(200);
    expect(secondPage.status).toBe(200);

    expect(firstPage.body.data).toHaveLength(2);
    expect(secondPage.body.data).toHaveLength(2);

    expect(firstPage.body.meta.page).toBe(1);
    expect(secondPage.body.meta.page).toBe(2);
    expect(firstPage.body.meta.total).toBe(4);
    expect(secondPage.body.meta.total).toBe(4);

    const firstIds = firstPage.body.data.map((set) => set.id);
    const secondIds = secondPage.body.data.map((set) => set.id);

    expect(firstIds.some((id) => secondIds.includes(id))).toBe(false);
  });

  test('question sets can be sorted by title', async () => {
    const response = await request(app)
      .get('/api/v1/question-sets?sort=title&order=asc')
      .set('Authorization', hostToken);

    expect(response.status).toBe(200);

    const titles = response.body.data.map((set) => set.title);

    expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b)));
  });

  test.each([
    ['page', '0'],
    ['limit', '51'],
    ['sort', 'invalid_column'],
    ['order', 'sideways'],
  ])('invalid %s query parameter is rejected', async (parameter, value) => {
    const response = await request(app)
      .get(`/api/v1/question-sets?${parameter}=${value}`)
      .set('Authorization', hostToken);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
  });

  test('searches question sets by title', async () => {
    const response = await request(app)
      .get('/api/v1/question-sets?q=Pagination%20Alpha')
      .set('Authorization', hostToken);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].title).toBe('Pagination Alpha');
  });

  test('searches question sets by subject', async () => {
    const response = await request(app)
      .get('/api/v1/question-sets?q=SearchSubjectCharlie')
      .set('Authorization', hostToken);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].title).toBe('Pagination Charlie');
  });

  test('searches question sets by description', async () => {
    const response = await request(app)
      .get('/api/v1/question-sets?q=SearchDescriptionBravo')
      .set('Authorization', hostToken);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].title).toBe('Pagination Bravo');
  });

  test('search is case-insensitive', async () => {
    const response = await request(app)
      .get('/api/v1/question-sets?q=searchsubjectalpha')
      .set('Authorization', hostToken);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].title).toBe('Pagination Alpha');
  });

  test('search preserves host ownership restrictions', async () => {
    const response = await request(app)
      .get('/api/v1/question-sets?q=SearchSubjectAlpha')
      .set('Authorization', otherHostToken);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(0);
  });

  test('rejects a search term longer than 100 characters', async () => {
    const response = await request(app)
      .get(`/api/v1/question-sets?q=${'a'.repeat(101)}`)
      .set('Authorization', hostToken);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
  });
});
