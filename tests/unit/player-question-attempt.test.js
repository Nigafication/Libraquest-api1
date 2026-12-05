const definePlayerQuestionAttempt = require('../../src/models/player-question-attempt');

describe('PlayerQuestionAttempt model', () => {
  let sequelize;
  let attributes;
  let options;
  let model;

  const DataTypes = {
    INTEGER: 'INTEGER',
    JSONB: 'JSONB',
    DATE: 'DATE',
    STRING: jest.fn((length) => `STRING(${length})`),
    BOOLEAN: 'BOOLEAN',
  };

  beforeEach(() => {
    sequelize = {
      define: jest.fn((name, modelAttributes, modelOptions) => {
        attributes = modelAttributes;
        options = modelOptions;
        return { name, attributes: modelAttributes, options: modelOptions };
      }),
    };

    model = definePlayerQuestionAttempt(sequelize, DataTypes);
  });

  test('defines the PlayerQuestionAttempt model with the correct table and timestamps', () => {
    expect(sequelize.define).toHaveBeenCalledWith(
      'PlayerQuestionAttempt',
      expect.any(Object),
      expect.objectContaining({
        tableName: 'player_question_attempts',
        timestamps: true,
        createdAt: 'createdAt',
        updatedAt: 'updatedAt',
      })
    );

    expect(model.name).toBe('PlayerQuestionAttempt');
    expect(options.tableName).toBe('player_question_attempts');
  });

  test('defines the expected fields and data types', () => {
    expect(attributes.attempt_id).toEqual(expect.objectContaining({
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    }));

    expect(attributes.player_id.type).toBe(DataTypes.INTEGER);
    expect(attributes.question_id.type).toBe(DataTypes.INTEGER);
    expect(attributes.sequence_position.type).toBe(DataTypes.INTEGER);
    expect(attributes.choice_order.type).toBe(DataTypes.JSONB);
    expect(attributes.started_at.type).toBe(DataTypes.DATE);
    expect(attributes.answered_at.type).toBe(DataTypes.DATE);
    expect(attributes.selected_option.type).toBe('STRING(1)');
    expect(attributes.is_correct.type).toBe(DataTypes.BOOLEAN);
    expect(attributes.response_time_ms.type).toBe(DataTypes.INTEGER);
    expect(attributes.stars_awarded.type).toBe(DataTypes.INTEGER);
  });

  test('allows sequence positions from 1 through 10', () => {
    expect(attributes.sequence_position.allowNull).toBe(false);
    expect(attributes.sequence_position.validate).toEqual({
      min: 1,
      max: 10,
    });
  });

  describe('choice_order validation', () => {
    const validateChoiceOrder = (value) =>
      attributes.choice_order.validate.isValidChoiceOrder(value);

    test('accepts A, B, C, and D exactly once', () => {
      expect(() => validateChoiceOrder(['A', 'B', 'C', 'D'])).not.toThrow();
    });

    test.each([
      ['a non-array value', null],
      ['an array with fewer than four choices', ['A', 'B', 'C']],
      ['an array with more than four choices', ['A', 'B', 'C', 'D', 'A']],
      ['duplicate choices', ['A', 'B', 'C', 'C']],
      ['an invalid choice', ['A', 'B', 'C', 'X']],
    ])('rejects %s', (_description, value) => {
      expect(() => validateChoiceOrder(value)).toThrow(
        'Choice order must contain A, B, C, and D exactly once.'
      );
    });
  });

  test('makes timestamps and answer fields nullable where intended', () => {
    expect(attributes.started_at.allowNull).toBe(true);
    expect(attributes.answered_at.allowNull).toBe(true);
    expect(attributes.selected_option.allowNull).toBe(true);
    expect(attributes.is_correct.allowNull).toBe(true);
    expect(attributes.response_time_ms.allowNull).toBe(true);
  });

  test('restricts selected options to A, B, C, or D', () => {
    expect(attributes.selected_option.validate.isIn).toEqual([
      ['A', 'B', 'C', 'D'],
    ]);
  });

  test('requires a non-negative response time', () => {
    expect(attributes.response_time_ms.validate.min).toBe(0);
  });

  test('defaults stars to zero and allows only valid star values', () => {
    expect(attributes.stars_awarded.allowNull).toBe(false);
    expect(attributes.stars_awarded.defaultValue).toBe(0);
    expect(attributes.stars_awarded.validate.isIn).toEqual([
      [0, 1, 3, 5],
    ]);
  });
});
