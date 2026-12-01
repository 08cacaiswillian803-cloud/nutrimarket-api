// UNITARIA del modelo User (sin conexión a BD).
const bcrypt = require('bcryptjs');
const User = require('../../src/models/User');

describe('modelo User [REG-AUTH]', () => {
  test('valida campos obligatorios y longitud de contraseña', async () => {
    const u = new User({ name: 'A', email: 'a@a.com', password: '123' });
    await expect(u.validate()).rejects.toThrow();
  });
  test('rol por defecto es client y active es true', () => {
    const u = new User({ name: 'Ana', email: 'ANA@Test.com', password: 'Password123!' });
    expect(u.role).toBe('client'); expect(u.active).toBe(true); expect(u.email).toBe('ana@test.com');
  });
  test('toJSON no expone password', () => {
    const u = new User({ name: 'Ana', email: 'a@test.com', password: 'Password123!' });
    expect(u.toJSON().password).toBeUndefined();
  });
  test('comparePassword compara contra el hash bcrypt', async () => {
    const u = new User({ name: 'Ana', email: 'a@test.com', password: await bcrypt.hash('Password123!', 4) });
    expect(await u.comparePassword('Password123!')).toBe(true);
    expect(await u.comparePassword('otra')).toBe(false);
  });
});
