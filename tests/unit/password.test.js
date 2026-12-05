const password = require('../../src/security/password');

describe('Password security', () => {
  test('passwords are hashed instead of stored as plain text', async () => {
    const plainPassword = 'TestPassword123';
    const hashedPassword = await password.hash(plainPassword);

    expect(hashedPassword).not.toBe(plainPassword);
    expect(hashedPassword).toMatch(/^\$2[aby]\$/);
  });

  test('a correct password matches its hash', async () => {
    const plainPassword = 'TestPassword123';
    const hashedPassword = await password.hash(plainPassword);

    await expect(
      password.matches(plainPassword, hashedPassword)
    ).resolves.toBe(true);
  });

  test('an incorrect password does not match', async () => {
    const hashedPassword = await password.hash('TestPassword123');

    await expect(
      password.matches('WrongPassword123', hashedPassword)
    ).resolves.toBe(false);
  });

  test('a missing password hash never matches', async () => {
    await expect(
      password.matches('TestPassword123', null)
    ).resolves.toBe(false);
  });
});
