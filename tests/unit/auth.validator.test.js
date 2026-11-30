const { validationResult } = require('express-validator');
const {
  registerRules,
  loginRules,
} = require('../../src/validators/auth.validator');

async function getValidationErrors(rules, body) {
  const req = { body };

  for (const rule of rules) {
    await rule.run(req);
  }

  return validationResult(req).array();
}

describe('Authentication validators', () => {
  const validRegistration = {
    school_id: '9999-8888',
    full_name: 'Jest Test Player',
    email: 'jest@example.com',
    password: 'TestPassword123',
  };

  test('valid registration information passes', async () => {
    const errors = await getValidationErrors(
      registerRules,
      validRegistration
    );

    expect(errors).toHaveLength(0);
  });

  test('invalid registration school ID is rejected', async () => {
    const errors = await getValidationErrors(registerRules, {
      ...validRegistration,
      school_id: 'SOR-1234',
    });

    expect(errors.length).toBeGreaterThan(0);
  });

  test('invalid email is rejected', async () => {
    const errors = await getValidationErrors(registerRules, {
      ...validRegistration,
      email: 'not-an-email',
    });

    expect(errors.length).toBeGreaterThan(0);
  });

  test('weak password is rejected', async () => {
    const errors = await getValidationErrors(registerRules, {
      ...validRegistration,
      password: 'weak',
    });

    expect(errors.length).toBeGreaterThan(0);
  });

  test('password exceeding 72 UTF-8 bytes is rejected', async () => {
    const errors = await getValidationErrors(registerRules, {
      ...validRegistration,
      password: 'A1' + 'é'.repeat(36),
    });

    expect(errors.some((error) => error.path === 'password')).toBe(true);
  });

  test('login accepts a demo school ID format', async () => {
    const errors = await getValidationErrors(loginRules, {
      school_id: 'SOR-0001',
      password: 'anything',
    });

    expect(errors).toHaveLength(0);
  });

  test('login rejects an invalid school ID format', async () => {
    const errors = await getValidationErrors(loginRules, {
      school_id: 'INVALID',
      password: 'anything',
    });

    expect(errors.length).toBeGreaterThan(0);
  });

  test('login requires a password', async () => {
    const errors = await getValidationErrors(loginRules, {
      school_id: 'SOR-0001',
    });

    expect(errors.length).toBeGreaterThan(0);
  });
});
