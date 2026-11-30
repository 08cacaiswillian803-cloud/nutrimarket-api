/**
 * INTEGRACIÓN BIG BANG.
 * Todos los módulos reales integrados a la vez (rutas, validadores, auth, servicios, modelos, BD)
 * ejecutando el flujo de negocio completo de extremo a extremo.
 */
const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const Product = require('../../../src/models/Product');

const post = (url, token, body) => { const r = request(app).post(url); if (token) r.set('Authorization', `Bearer ${token}`); return r.send(body); };

describe('Big Bang: flujo completo de compra [REG-FLOW]', () => {
  test('registro -> login -> RBAC -> catálogo -> orden -> historial -> privacidad -> stock', async () => {
    // 1. Registro y login de cliente
    const reg = await post('/api/auth/register', null, { name: 'Cliente Uno', email: 'uno@example.com', password: 'Password123!' });
    expect(reg.status).toBe(201);
    const login = await post('/api/auth/login', null, { email: 'uno@example.com', password: 'Password123!' });
    expect(login.status).toBe(200);
    const clientToken = login.body.token;
    const me = await request(app).get('/api/users/me').set('Authorization', `Bearer ${clientToken}`);
    expect(me.body.user.email).toBe('uno@example.com');

    // 2. RBAC: el cliente no administra el catálogo
    expect((await post('/api/categories', clientToken, { name: 'Prohibida' })).status).toBe(403);

    // 3. Admin crea categoría y producto
    await User.create({ name: 'Admin', email: 'admin@example.com', password: 'Admin12345!', role: 'admin' });
    const adminToken = (await post('/api/auth/login', null, { email: 'admin@example.com', password: 'Admin12345!' })).body.token;
    const cat = await post('/api/categories', adminToken, { name: 'Proteínas' });
    expect(cat.status).toBe(201);
    const categoryId = cat.body.category?._id || cat.body._id;
    const prod = await post('/api/products', adminToken, { sku: 'BB-001', name: 'Whey BB', category: String(categoryId), price: 100, stock: 5 });
    expect(prod.status).toBe(201);
    const productId = prod.body.product._id;

    // 4. Catálogo público
    const list = await request(app).get('/api/products');
    expect(list.body.data.map(p => p._id)).toContain(productId);

    // 5. Orden: total del servidor y stock descontado
    const order = await post('/api/orders', clientToken, { items: [{ productId, quantity: 2 }] });
    expect(order.status).toBe(201);
    expect(order.body.order.total).toBe(200);
    expect((await Product.findById(productId)).stock).toBe(3);

    // 6. Historial propio y vista admin
    const mine = await request(app).get('/api/orders/mine').set('Authorization', `Bearer ${clientToken}`);
    expect(mine.body.pagination.total).toBe(1);
    const all = await request(app).get('/api/orders').set('Authorization', `Bearer ${adminToken}`);
    expect(all.status).toBe(200);
    expect((await request(app).get('/api/orders').set('Authorization', `Bearer ${clientToken}`)).status).toBe(403);

    // 7. Privacidad: otro cliente no ve la orden
    await post('/api/auth/register', null, { name: 'Cliente Dos', email: 'dos@example.com', password: 'Password123!' });
    const t2 = (await post('/api/auth/login', null, { email: 'dos@example.com', password: 'Password123!' })).body.token;
    expect((await request(app).get(`/api/orders/${order.body.order._id}`).set('Authorization', `Bearer ${t2}`)).status).toBe(403);

    // 8. Sobreventa rechazada sin alterar stock
    expect((await post('/api/orders', clientToken, { items: [{ productId, quantity: 4 }] })).status).toBe(409);
    expect((await Product.findById(productId)).stock).toBe(3);

    // 9. Producto desactivado ya no se vende
    expect((await request(app).patch(`/api/products/${productId}/deactivate`).set('Authorization', `Bearer ${adminToken}`)).status).toBe(200);
    expect((await post('/api/orders', clientToken, { items: [{ productId, quantity: 1 }] })).status).toBe(422);
  });
});
