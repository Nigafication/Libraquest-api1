const fs = require('fs/promises');
const path = require('path');
const { app, request, bearer } = require('../setup/helpers');
const { QuestionSet, sequelize } = require('../../src/models');

const coverFixture = path.join(__dirname, '..', '..', 'postman', 'fixtures', 'cover.png');
const invalidFixture = path.join(__dirname, '..', '..', 'postman', 'fixtures', 'not-a-picture.txt');
const coversDirectory = path.join(__dirname, '..', '..', 'uploads', 'covers');

describe('Question set cover upload API', () => {
  let hostToken;
  let otherHostToken;
  let questionSetId;
  let uploadedFile;

  beforeAll(async () => {
    hostToken = await bearer('SOR-0001');
    otherHostToken = await bearer('SOR-0005');

    const response = await request(app)
      .post('/api/v1/question-sets')
      .set('Authorization', hostToken)
      .send({ title: 'Cover Upload Test Set', subject: 'Testing' });

    if (response.status !== 201) {
      throw new Error(`Question set creation failed: ${JSON.stringify(response.body)}`);
    }

    questionSetId = response.body.id;
  });

  afterAll(async () => {
    if (uploadedFile) {
      await fs.unlink(path.join(coversDirectory, uploadedFile)).catch((error) => {
        if (error.code !== 'ENOENT') throw error;
      });
    }

    if (questionSetId) {
      await QuestionSet.destroy({ where: { set_id: questionSetId } });
    }

    await sequelize.close();
  });

  test('owner can upload a PNG cover and retrieve it from the public uploads path', async () => {
    const response = await request(app)
      .post(`/api/v1/question-sets/${questionSetId}/cover`)
      .set('Authorization', hostToken)
      .attach('cover', coverFixture);

    expect(response.status).toBe(200);
    expect(response.body.cover_image).toMatch(/^\/uploads\/covers\/set-\d+-[0-9a-f-]+\.png$/i);
    expect(path.basename(response.body.cover_image)).not.toBe('cover.png');

    uploadedFile = path.basename(response.body.cover_image);

    const savedSet = await QuestionSet.findByPk(questionSetId);
    expect(savedSet.cover_image).toBe(response.body.cover_image);

    const imageResponse = await request(app).get(response.body.cover_image);
    expect(imageResponse.status).toBe(200);
    expect(imageResponse.headers['content-type']).toMatch(/^image\/png/);
  });

  test('another host cannot upload a cover to a question set they do not own', async () => {
    const response = await request(app)
      .post(`/api/v1/question-sets/${questionSetId}/cover`)
      .set('Authorization', otherHostToken)
      .attach('cover', coverFixture);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  test('rejects files that are not PNG or JPEG images', async () => {
    const response = await request(app)
      .post(`/api/v1/question-sets/${questionSetId}/cover`)
      .set('Authorization', hostToken)
      .attach('cover', invalidFixture);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_FILE_TYPE');
  });

  test('rejects uploads larger than 1 MB', async () => {
    const oversizedImage = Buffer.alloc(1024 * 1024 + 1, 0);
    const response = await request(app)
      .post(`/api/v1/question-sets/${questionSetId}/cover`)
      .set('Authorization', hostToken)
      .attach('cover', oversizedImage, {
        filename: 'oversized.png',
        contentType: 'image/png',
      });

    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('FILE_TOO_LARGE');
  });

  test('requires a file in the cover form field', async () => {
    const response = await request(app)
      .post(`/api/v1/question-sets/${questionSetId}/cover`)
      .set('Authorization', hostToken)
      .field('note', 'No file attached');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('COVER_REQUIRED');
  });
});
