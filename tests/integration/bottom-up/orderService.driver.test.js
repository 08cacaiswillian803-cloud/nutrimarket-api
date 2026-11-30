/**
 * INTEGRACIÓN BOTTOM-UP (con DRIVER).
 * Se empieza por las capas inferiores (modelos + BD real) y luego el servicio.
 * Aquí el propio test actúa como DRIVER: invoca directamente orderService.createOrder
 * (sin HTTP, sin controlador) para validar la lógica de negocio sobre la BD real.
 */
const mongoose = require('mongoose');
const Product = require('../../../src/models/Product');
const Order = require('../../../src/models/Order');
const Category = require('../../../src/models/Category');
const { createOrder } = require('../../../src/services/orderService');
const { makeUser, makeProduct } = require('../../helpers');

describe('Nivel 1 - Modelos contra BD real [REG-CATALOG]', () => {
  test('SKU único: el segundo con el mismo SKU falla (11000)', async () => {
    const cat = await Category.create({ name: 'C1', slug: 'c1' });
    await Product.create({ sku: 'DUP-1', name: 'P1', category: cat._id, price: 10, stock: 1 });
    await expect(Product.create({ sku: 'dup-1', name: 'P2', category: cat._id, price: 10, stock: 1 })).rejects.toMatchObject({ code: 11000 });
  });
  test('stock negativo o decimal es rechazado por el esquema', async () => {
    const cat = await Category.create({ name: 'C2', slug: 'c2' });
    await expect(Product.create({ sku: 'NEG-1', name: 'P', category: cat._id, price: 10, stock: -1 })).rejects.toThrow();
    await expect(Product.create({ sku: 'DEC-1', name: 'P', category: cat._id, price: 10, stock: 1.5 })).rejects.toThrow();
  });
});

describe('Nivel 2 - Servicio de órdenes con DRIVER [REG-ORDERS]', () => {
  test('calcula total en servidor, guarda instantánea y descuenta stock', async () => {
    const user = await makeUser();
    const p = await makeProduct(10, { price: 12.5 });
    const order = await createOrder(user._id, [{ productId: String(p._id), quantity: 4 }]);
    expect(order.total).toBe(50);
    expect(order.items[0]).toMatchObject({ sku: p.sku, unitPrice: 12.5, quantity: 4, subtotal: 50 });
    expect((await Product.findById(p._id)).stock).toBe(6);
  });
  test('líneas repetidas del mismo producto se acumulan', async () => {
    const user = await makeUser(); const p = await makeProduct(10, { price: 10 });
    const order = await createOrder(user._id, [{ productId: String(p._id), quantity: 2 }, { productId: String(p._id), quantity: 3 }]);
    expect(order.items).toHaveLength(1); expect(order.items[0].quantity).toBe(5);
    expect((await Product.findById(p._id)).stock).toBe(5);
  });
  test('ROLLBACK: si el 2.º producto no alcanza, el stock del 1.º no cambia y no hay orden', async () => {
    const user = await makeUser();
    const a = await makeProduct(10); const b = await makeProduct(1);
    await expect(createOrder(user._id, [{ productId: String(a._id), quantity: 3 }, { productId: String(b._id), quantity: 2 }]))
      .rejects.toMatchObject({ statusCode: 409, code: 'INSUFFICIENT_STOCK' });
    expect((await Product.findById(a._id)).stock).toBe(10);
    expect(await Order.countDocuments()).toBe(0);
  });
  test('producto desactivado o inexistente -> 422 PRODUCT_UNAVAILABLE', async () => {
    const user = await makeUser(); const p = await makeProduct(5, { active: false });
    await expect(createOrder(user._id, [{ productId: String(p._id), quantity: 1 }])).rejects.toMatchObject({ code: 'PRODUCT_UNAVAILABLE' });
    await expect(createOrder(user._id, [{ productId: String(new mongoose.Types.ObjectId()), quantity: 1 }])).rejects.toMatchObject({ code: 'PRODUCT_UNAVAILABLE' });
  });
  test('concurrencia: dos órdenes simultáneas por el último producto, solo una se confirma', async () => {
    const u1 = await makeUser(); const u2 = await makeUser(); const p = await makeProduct(1);
    const results = await Promise.allSettled([
      createOrder(u1._id, [{ productId: String(p._id), quantity: 1 }]),
      createOrder(u2._id, [{ productId: String(p._id), quantity: 1 }])
    ]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    expect((await Product.findById(p._id)).stock).toBe(0);
    expect(await Order.countDocuments()).toBe(1);
  });
});
