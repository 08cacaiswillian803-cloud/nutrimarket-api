/**
 * INTEGRACIÓN TOP-DOWN (con STUBS).
 * Se prueba primero la capa superior (rutas + validadores + controlador + manejador de errores,
 * todo REAL) y las capas inferiores se sustituyen por STUBS:
 *   - middlewares/auth  -> stub que simula un usuario autenticado según la cabecera x-test-role
 *   - services/orderService -> stub (no toca la BD)
 *   - models/Order -> stub de consultas
 * Así se valida el contrato HTTP antes de que existan/funcionen las capas de abajo.
 */
jest.mock('../../../src/middlewares/auth', () => {
  const AppError = require('../../../src/utils/AppError');
  return {
    protect: (req, _res, next) => {
      if (!req.headers.authorization) return next(new AppError('Se requiere un token Bearer', 401, 'AUTH_REQUIRED'));
      req.user = { _id: '507f1f77bcf86cd799439011', role: req.headers['x-test-role'] || 'client' };
      next();
    },
    restrictTo: (...roles) => (req, _res, next) =>
      roles.includes(req.user.role) ? next() : next(new AppError('No tienes permisos para esta acción', 403, 'FORBIDDEN'))
  };
});
jest.mock('../../../src/services/orderService', () => ({ createOrder: jest.fn() }));
jest.mock('../../../src/models/Order', () => ({ find: jest.fn(), countDocuments: jest.fn(), findById: jest.fn() }));

const request = require('supertest');
const app = require('../../../src/app');
const AppError = require('../../../src/utils/AppError');
const { createOrder } = require('../../../src/services/orderService');
const Order = require('../../../src/models/Order');

const PID = '507f1f77bcf86cd799439022';
const auth = (role = 'client') => ({ Authorization: 'Bearer stub', 'x-test-role': role });

describe('Órdenes - Top-down con stubs [REG-ORDERS]', () => {
  test('POST /api/orders: 201 y el servicio recibe usuario e items', async () => {
    createOrder.mockResolvedValue({ _id: 'o1', total: 25 });
    const res = await request(app).post('/api/orders').set(auth()).send({ items: [{ productId: PID, quantity: 2 }] });
    expect(res.status).toBe(201);
    expect(res.body.order.total).toBe(25);
    expect(createOrder).toHaveBeenCalledWith('507f1f77bcf86cd799439011', [{ productId: PID, quantity: 2 }]);
  });
  test('POST /api/orders sin token: 401 y el servicio NO se invoca', async () => {
    const res = await request(app).post('/api/orders').send({ items: [{ productId: PID, quantity: 1 }] });
    expect(res.status).toBe(401);
    expect(createOrder).not.toHaveBeenCalled();
  });
  test('POST /api/orders con cantidad 0: 422 con detalles y sin llamar al servicio', async () => {
    const res = await request(app).post('/api/orders').set(auth()).send({ items: [{ productId: PID, quantity: 0 }] });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.length).toBeGreaterThan(0);
    expect(createOrder).not.toHaveBeenCalled();
  });
  test('el error 409 del servicio se traduce al formato estándar', async () => {
    createOrder.mockRejectedValue(new AppError('Existencias insuficientes', 409, 'INSUFFICIENT_STOCK'));
    const res = await request(app).post('/api/orders').set(auth()).send({ items: [{ productId: PID, quantity: 5 }] });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: { code: 'INSUFFICIENT_STOCK', message: 'Existencias insuficientes' } });
  });
  test('GET /api/orders (listar todas) es solo admin: cliente 403', async () => {
    const res = await request(app).get('/api/orders').set(auth('client'));
    expect(res.status).toBe(403);
  });
  test('GET /api/orders/mine devuelve paginación (modelo stub)', async () => {
    const chain = { sort: () => chain, skip: () => chain, limit: () => Promise.resolve([{ _id: 'o1' }]) };
    Order.find.mockReturnValue(chain); Order.countDocuments.mockResolvedValue(1);
    const res = await request(app).get('/api/orders/mine').set(auth());
    expect(res.status).toBe(200);
    expect(res.body.pagination).toEqual({ page: 1, limit: 20, total: 1, pages: 1 });
  });
  test('GET /api/orders/:id de otro usuario: 403; inexistente: 404', async () => {
    Order.findById.mockResolvedValueOnce({ _id: 'o9', user: '000000000000000000000001' });
    expect((await request(app).get('/api/orders/o9').set(auth())).status).toBe(403);
    Order.findById.mockResolvedValueOnce(null);
    expect((await request(app).get('/api/orders/o10').set(auth())).status).toBe(404);
  });
});
