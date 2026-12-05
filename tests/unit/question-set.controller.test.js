jest.mock('express-validator', () => ({
  matchedData: jest.fn(),
}));

jest.mock('fs/promises', () => ({
  unlink: jest.fn(),
}));

jest.mock('../../src/services/question-set.service', () => ({
  remove: jest.fn(),
  updateCover: jest.fn(),
}));

const path = require('path');
const { matchedData } = require('express-validator');
const fs = require('fs/promises');
const service = require('../../src/services/question-set.service');
const controller = require('../../src/controllers/question-set.controller');

describe('question-set.controller', () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    jest.clearAllMocks();

    req = {
      user: { user_id: 12 },
      file: { filename: 'cover-test.png' },
      questionSet: { set_id: 7 },
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      end: jest.fn(),
    };

    next = jest.fn();
  });

  describe('remove', () => {
    test('removes the requested question set and returns 204', async () => {
      matchedData.mockReturnValue({ id: 7 });
      service.remove.mockResolvedValue(undefined);

      await controller.remove(req, res);

      expect(service.remove).toHaveBeenCalledWith(7, req.user);
      expect(res.status).toHaveBeenCalledWith(204);
      expect(res.end).toHaveBeenCalled();
    });
  });

  describe('uploadCover', () => {
    test('returns the updated question set after a successful upload', async () => {
      const updated = {
        set_id: 7,
        title: 'Science Quiz',
        cover_image: '/uploads/covers/cover-test.png',
      };
      service.updateCover.mockResolvedValue(updated);

      await controller.uploadCover(req, res, next);

      expect(service.updateCover).toHaveBeenCalledWith(
        req.questionSet,
        '/uploads/covers/cover-test.png'
      );
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        id: 7,
        title: 'Science Quiz',
        cover_image: '/uploads/covers/cover-test.png',
      }));
      expect(fs.unlink).not.toHaveBeenCalled();
      expect(next).not.toHaveBeenCalled();
    });

    test('deletes the uploaded file and forwards the original error when saving fails', async () => {
      const error = new Error('Database update failed');
      service.updateCover.mockRejectedValue(error);
      fs.unlink.mockResolvedValue(undefined);

      await controller.uploadCover(req, res, next);

      expect(fs.unlink).toHaveBeenCalledWith(
        path.join(__dirname, '..', '..', 'uploads', 'covers', 'cover-test.png')
      );
      expect(next).toHaveBeenCalledWith(error);
    });

    test('ignores a missing file during cleanup', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const error = new Error('Database update failed');
      const cleanupError = Object.assign(new Error('File not found'), {
        code: 'ENOENT',
      });

      service.updateCover.mockRejectedValue(error);
      fs.unlink.mockRejectedValue(cleanupError);

      await controller.uploadCover(req, res, next);

      expect(next).toHaveBeenCalledWith(error);
      expect(console.error).not.toHaveBeenCalled();
    });

    test('logs unexpected cleanup errors and forwards the original error', async () => {
      const error = new Error('Database update failed');
      const cleanupError = Object.assign(new Error('Permission denied'), {
        code: 'EACCES',
      });
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      service.updateCover.mockRejectedValue(error);
      fs.unlink.mockRejectedValue(cleanupError);

      await controller.uploadCover(req, res, next);

      expect(consoleSpy).toHaveBeenCalledWith(cleanupError);
      expect(next).toHaveBeenCalledWith(error);

      consoleSpy.mockRestore();
    });
  });
});
