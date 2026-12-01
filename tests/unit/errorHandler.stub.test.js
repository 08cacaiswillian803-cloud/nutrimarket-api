// UNITARIA: traducción de errores a respuestas HTTP estándar.
const AppError = require('../../src/utils/AppError');
const { errorHandler, notFound } = require('../../src/middlewares/errorHandler');
const call = (err) => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  errorHandler(err, { headers: {} }, res, jest.fn());
  return { status: res.status.mock.calls[0][0], body: res.json.mock.calls[0][0] };
};

describe('errorHandler', () => {
  test('AppError conserva código y estado', () => {
    expect(call(new AppError('x', 409, 'DUP'))).toEqual({ status: 409, body: { error: { code: 'DUP', message: 'x' } } });
  });
  test('ValidationError de Mongoose -> 400', () => {
    const e = { name: 'ValidationError', errors: { a: { message: 'falta a' } } };
    expect(call(e).status).toBe(400);
  });
  test('CastError -> 400 INVALID_ID', () => {
    expect(call({ name: 'CastError' }).body.error.code).toBe('INVALID_ID');
  });
  test('clave duplicada 11000 -> 409', () => {
    expect(call({ code: 11000, keyValue: { sku: 'A' } }).status).toBe(409);
  });
  test('error desconocido -> 500 sin filtrar detalles internos', () => {
    const r = call(new Error('secreto interno'));
    expect(r.status).toBe(500);
    expect(JSON.stringify(r.body)).not.toMatch(/secreto interno/);
  });
  test('notFound crea 404', () => {
    const next = jest.fn(); notFound({ method: 'GET', originalUrl: '/x' }, {}, next);
    expect(next.mock.calls[0][0]).toMatchObject({ statusCode: 404 });
  });
});
