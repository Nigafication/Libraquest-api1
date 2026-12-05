const repository = require('../../src/repositories/question-set.repository');
const service = require('../../src/services/question-set.service');

jest.mock('../../src/repositories/question-set.repository', () => ({
  findPage: jest.fn(),
  findById: jest.fn(),
  hasSessionsForSet: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
}));

describe('question-set.service', () => {
  const host = { user_id: 12, role: 'HOST' };
  const otherHost = { user_id: 34, role: 'HOST' };
  const admin = { user_id: 99, role: 'ADMIN' };
  const questionSet = { set_id: 7, host_id: 12, is_public: false };

  beforeEach(() => jest.clearAllMocks());

  describe('list', () => {
    test('lists the host question sets with default pagination', async () => {
      const rows = [questionSet];
      repository.findPage.mockResolvedValue({ rows, count: 1 });

      const result = await service.list(host);

      expect(repository.findPage).toHaveBeenCalledWith(
        { host_id: 12 },
        { limit: 10, offset: 0, page: 1, sort: 'set_id', order: 'asc' }
      );
      expect(result).toEqual({
        data: rows,
        meta: { page: 1, limit: 10, total: 1, pages: 1 },
      });
    });

    test('allows admins to list all sets with supplied pagination', async () => {
      repository.findPage.mockResolvedValue({ rows: [], count: 0 });

      const result = await service.list(admin, {
        page: 3, limit: 5, sort: 'title', order: 'desc',
      });

      expect(repository.findPage).toHaveBeenCalledWith(
        {},
        { limit: 5, offset: 10, page: 3, sort: 'title', order: 'desc' }
      );
      expect(result.meta).toEqual({
        page: 3, limit: 5, total: 0, pages: 0,
      });
    });

    test('treats a missing role as a non-admin user', async () => {
      repository.findPage.mockResolvedValue({ rows: [], count: 0 });

      await service.list({ user_id: 56 });

      expect(repository.findPage).toHaveBeenCalledWith(
        { host_id: 56 },
        expect.any(Object)
      );
    });
  });

  describe('create', () => {
    test('sets the authenticated user as the question set host', async () => {
      const data = { title: 'Science Quiz' };
      const created = { ...data, host_id: 12 };
      repository.create.mockResolvedValue(created);

      await expect(service.create(data, host)).resolves.toBe(created);
      expect(repository.create).toHaveBeenCalledWith({
        ...data, host_id: 12,
      });
    });
  });

  describe('get', () => {
    test('returns a public set to another host', async () => {
      const publicSet = { ...questionSet, is_public: true };
      repository.findById.mockResolvedValue(publicSet);

      await expect(service.get(7, otherHost)).resolves.toBe(publicSet);
    });

    test('returns a private set to its owner', async () => {
      repository.findById.mockResolvedValue(questionSet);

      await expect(service.get(7, host)).resolves.toBe(questionSet);
    });

    test('allows an admin to retrieve a private set', async () => {
      repository.findById.mockResolvedValue(questionSet);

      await expect(service.get(7, admin)).resolves.toBe(questionSet);
    });

    test('rejects another host from retrieving a private set', async () => {
      repository.findById.mockResolvedValue(questionSet);

      await expect(service.get(7, otherHost)).rejects.toMatchObject({
        status: 403, code: 'FORBIDDEN',
      });
    });

    test("rejects a user without a role from retrieving another host's private set", async () => {
      repository.findById.mockResolvedValue(questionSet);

      await expect(
        service.get(7, { user_id: 56 })
      ).rejects.toMatchObject({
        status: 403,
        code: "FORBIDDEN",
      });
    });


    test('returns QUESTION_SET_NOT_FOUND for a missing set', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.get(404, host)).rejects.toMatchObject({
        status: 404,
        code: 'QUESTION_SET_NOT_FOUND',
        message: 'No question set has the id 404.',
      });
    });
  });

  describe('authorizeCoverUpload', () => {
    test('allows the owner to upload a cover', async () => {
      repository.findById.mockResolvedValue(questionSet);

      await expect(
        service.authorizeCoverUpload(7, host)
      ).resolves.toBe(questionSet);
    });

    test('allows an admin to upload a cover', async () => {
      repository.findById.mockResolvedValue(questionSet);

      await expect(
        service.authorizeCoverUpload(7, admin)
      ).resolves.toBe(questionSet);
    });

    test('rejects another host from uploading a cover', async () => {
      repository.findById.mockResolvedValue(questionSet);

      await expect(
        service.authorizeCoverUpload(7, otherHost)
      ).rejects.toMatchObject({
        status: 403,
        code: 'FORBIDDEN',
        message: 'This question set belongs to another host.',
      });
    });
  });

  describe('updateCover', () => {
    test('updates only the cover_image field', async () => {
      const updated = {
        ...questionSet,
        cover_image: '/uploads/covers/test.png',
      };
      repository.update.mockResolvedValue(updated);

      await expect(
        service.updateCover(questionSet, '/uploads/covers/test.png')
      ).resolves.toBe(updated);

      expect(repository.update).toHaveBeenCalledWith(questionSet, {
        cover_image: '/uploads/covers/test.png',
      });
    });
  });

  describe('update', () => {
    test('allows the owner to update a question set', async () => {
      const changes = { title: 'Updated Quiz' };
      const updated = { ...questionSet, ...changes };
      repository.findById.mockResolvedValue(questionSet);
      repository.update.mockResolvedValue(updated);

      await expect(
        service.update(7, changes, host)
      ).resolves.toBe(updated);

      expect(repository.update).toHaveBeenCalledWith(questionSet, changes);
    });

    test('allows an admin to update another host set', async () => {
      const changes = { is_public: true };
      repository.findById.mockResolvedValue(questionSet);
      repository.update.mockResolvedValue({ ...questionSet, ...changes });

      await service.update(7, changes, admin);

      expect(repository.update).toHaveBeenCalledWith(questionSet, changes);
    });

    test('rejects another host from updating a set', async () => {
      repository.findById.mockResolvedValue(questionSet);

      await expect(
        service.update(7, { title: 'Unauthorized' }, otherHost)
      ).rejects.toMatchObject({
        status: 403, code: 'FORBIDDEN',
      });

      expect(repository.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    test('allows the owner to remove a question set', async () => {
      repository.findById.mockResolvedValue(questionSet);
      repository.remove.mockResolvedValue(undefined);

      await expect(service.remove(7, host)).resolves.toBeUndefined();
      expect(repository.remove).toHaveBeenCalledWith(questionSet);
    });

    test('rejects another host from removing a question set', async () => {
      repository.findById.mockResolvedValue(questionSet);

      await expect(
        service.remove(7, otherHost)
      ).rejects.toMatchObject({
        status: 403, code: 'FORBIDDEN',
      });

      expect(repository.remove).not.toHaveBeenCalled();
    });
  });
});

describe('question-set.service search', () => {
  beforeEach(() => jest.clearAllMocks());

  test('passes the search term while preserving the host ownership filter', async () => {
    repository.findPage.mockResolvedValue({ rows: [], count: 0 });

    await service.list(
      { user_id: 12, role: 'HOST' },
      { q: 'science' }
    );

    expect(repository.findPage).toHaveBeenCalledWith(
      { host_id: 12 },
      expect.objectContaining({
        page: 1,
        limit: 10,
        sort: 'set_id',
        order: 'asc',
        q: 'science',
      })
    );
  });

  test('allows an admin to search without a host ownership filter', async () => {
    repository.findPage.mockResolvedValue({ rows: [], count: 0 });

    await service.list(
      { user_id: 99, role: 'ADMIN' },
      { q: 'science' }
    );

    expect(repository.findPage).toHaveBeenCalledWith(
      {},
      expect.objectContaining({ q: 'science' })
    );
  });
});

describe('question-set.service in-use guards', () => {
  const host = { user_id: 12, role: 'HOST' };
  const questionSet = { set_id: 7, host_id: 12, is_public: false };

  beforeEach(() => {
    jest.clearAllMocks();
    repository.findById.mockResolvedValue(questionSet);
    repository.hasSessionsForSet.mockResolvedValue(true);
  });

  test('blocks cover upload authorization when the set has sessions', async () => {
    await expect(
      service.authorizeCoverUpload(7, host)
    ).rejects.toMatchObject({
      status: 409,
      code: 'QUESTION_SET_IN_USE',
    });

    expect(repository.update).not.toHaveBeenCalled();
  });

  test('blocks updating a question set when it has sessions', async () => {
    await expect(
      service.update(7, { title: 'Updated title' }, host)
    ).rejects.toMatchObject({
      status: 409,
      code: 'QUESTION_SET_IN_USE',
    });

    expect(repository.update).not.toHaveBeenCalled();
  });

  test('blocks removing a question set when it has sessions', async () => {
    await expect(
      service.remove(7, host)
    ).rejects.toMatchObject({
      status: 409,
      code: 'QUESTION_SET_IN_USE',
    });

    expect(repository.remove).not.toHaveBeenCalled();
  });
});
