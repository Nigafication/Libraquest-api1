const errorHandler = require('../../src/middlewares/error-handler');
const {
  UniqueConstraintError,
  ForeignKeyConstraintError,
} = require('sequelize');

function mockResponse() {
  const res = {
    status: jest.fn(),
    json: jest.fn(),
  };

  res.status.mockReturnValue(res);
  return res;
}

describe('Error handler', () => {
  test('maps a known unique constraint to its specific conflict response', () => {
    const error = new UniqueConstraintError({
      message: 'Duplicate player',
      parent: {
        constraint: 'players_session_id_user_id_unique',
      },
    });
    const res = mockResponse();

    errorHandler(error, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'PLAYER_ALREADY_JOINED',
        message: 'This player already has a seat in this game.',
      },
    });
  });

  test('maps an unknown database constraint to a generic conflict', () => {
    const error = new UniqueConstraintError({
      message: 'Unknown duplicate',
      parent: { constraint: 'unknown_constraint' },
    });
    const res = mockResponse();

    errorHandler(error, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'CONFLICT',
        message: 'That change conflicts with data that already exists.',
      },
    });
  });

  test('handles foreign key constraint errors', () => {
    const error = new ForeignKeyConstraintError({
      message: 'Question set is in use',
      parent: {
        constraint: 'game_sessions_question_set_id_fkey',
      },
    });
    const res = mockResponse();

    errorHandler(error, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'QUESTION_SET_IN_USE',
        message: 'This question set is used by a game and cannot be deleted.',
      },
    });
  });

  test('returns a safe response for malformed JSON', () => {
    const error = new Error('Unexpected token');
    error.type = 'entity.parse.failed';
    const res = mockResponse();

    errorHandler(error, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'INVALID_JSON',
        message: 'The request body is not valid JSON.',
      },
    });
  });

  test('returns a client error and includes validation details when present', () => {
    const error = new Error('Invalid request data');
    error.status = 422;
    error.code = 'VALIDATION_FAILED';
    error.details = [{ field: 'email', message: 'Invalid email' }];
    const res = mockResponse();

    errorHandler(error, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(422);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Invalid request data',
        details: [{ field: 'email', message: 'Invalid email' }],
      },
    });
  });

  test('uses BAD_REQUEST when a client error has no explicit code', () => {
    const error = new Error('Bad input');
    error.status = 400;
    const res = mockResponse();

    errorHandler(error, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'BAD_REQUEST',
        message: 'Bad input',
      },
    });
  });

  test('hides internal details for unexpected server errors', () => {
    const error = new Error('Sensitive database connection details');
    const res = mockResponse();
    const next = jest.fn();
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      errorHandler(error, {}, res, next);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Something went wrong on the server.',
        },
      });
      expect(JSON.stringify(res.json.mock.calls)).not.toContain(
        'Sensitive database connection details'
      );
      expect(consoleError).toHaveBeenCalledWith(error);
    } finally {
      consoleError.mockRestore();
    }
  });
});
