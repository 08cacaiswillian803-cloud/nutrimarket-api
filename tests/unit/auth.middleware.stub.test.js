// UNITARIA con STUB del modelo User: el middleware protect se prueba aislado.
jest.mock('../../src/models/User', () => ({ findById: jest.fn() }));
const jwt = require('jsonwebtoken');
const User = require('../../src/models/User');
const { protect, restrictTo } = require('../../src/middlewares/auth');
const { signToken } = require('../../src/services/tokenService');

process.env.JWT_SECRET = 'test-secret-key-at-least-32-characters';
const run = async (headers) => {
  const req = { headers }; const next = jest.fn();
  await protect(req, {}, next);
  return { req, next };
};

describe('middleware protect / restrictTo [REG-AUTH]', () => {
  test('sin token -> 401 AUTH_REQUIRED', async () => {
    const { next } = await run({});
    expect(next.mock.calls[0][0]).toMatchObject({ statusCode: 401, code: 'AUTH_REQUIRED' });
  });
  test('token mal firmado -> 401 INVALID_TOKEN', async () => {
    const bad = jwt.sign({ sub: 'x' }, 'otro-secreto-distinto-de-32-caracteres!!', { issuer: 'nutrimarket-api', audience: 'nutrimarket-client' });
    const { next } = await run({ authorization: `Bearer ${bad}` });
    expect(next.mock.calls[0][0]).toMatchObject({ statusCode: 401, code: 'INVALID_TOKEN' });
  });
  test('token expirado -> 401', async () => {
    const old = jwt.sign({ sub: 'x' }, process.env.JWT_SECRET, { expiresIn: -10, issuer: 'nutrimarket-api', audience: 'nutrimarket-client' });
    const { next } = await run({ authorization: `Bearer ${old}` });
    expect(next.mock.calls[0][0]).toMatchObject({ statusCode: 401 });
  });
  test('usuario desactivado -> 401 USER_INACTIVE', async () => {
    User.findById.mockResolvedValue({ _id: 'u1', active: false });
    const token = signToken({ _id: 'u1' });
    const { next } = await run({ authorization: `Bearer ${token}` });
    expect(next.mock.calls[0][0]).toMatchObject({ code: 'USER_INACTIVE' });
  });
  test('token válido y usuario activo -> req.user y next() sin error', async () => {
    const user = { _id: 'u1', active: true, role: 'client' };
    User.findById.mockResolvedValue(user);
    const { req, next } = await run({ authorization: `Bearer ${signToken({ _id: 'u1' })}` });
    expect(req.user).toBe(user);
    expect(next).toHaveBeenCalledWith();
  });
  test('restrictTo: cliente en ruta admin -> 403; admin pasa', () => {
    const next = jest.fn();
    restrictTo('admin')({ user: { role: 'client' } }, {}, next);
    expect(next.mock.calls[0][0]).toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });
    const next2 = jest.fn();
    restrictTo('admin')({ user: { role: 'admin' } }, {}, next2);
    expect(next2).toHaveBeenCalledWith();
  });
});
