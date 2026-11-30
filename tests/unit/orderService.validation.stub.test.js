// UNITARIA (sin BD): la validación de entrada del servicio ocurre antes de abrir la transacción.
const mongoose = require('mongoose');
const { createOrder } = require('../../src/services/orderService');
const id = () => new mongoose.Types.ObjectId().toString();

describe('orderService.createOrder - validación de entrada [REG-ORDERS]', () => {
  test('rechaza lista vacía', async () => {
    await expect(createOrder(id(), [])).rejects.toMatchObject({ statusCode: 422, code: 'INVALID_ITEMS' });
  });
  test('rechaza más de 50 líneas', async () => {
    const items = Array.from({ length: 51 }, () => ({ productId: id(), quantity: 1 }));
    await expect(createOrder(id(), items)).rejects.toMatchObject({ statusCode: 422, code: 'INVALID_ITEMS' });
  });
  test.each([0, -1, 1.5, 101, '2'])('rechaza cantidad inválida: %p', async (quantity) => {
    await expect(createOrder(id(), [{ productId: id(), quantity }])).rejects.toMatchObject({ statusCode: 422, code: 'INVALID_ORDER_ITEM' });
  });
  test('rechaza productId inválido', async () => {
    await expect(createOrder(id(), [{ productId: 'abc', quantity: 1 }])).rejects.toMatchObject({ code: 'INVALID_ORDER_ITEM' });
  });
  test('rechaza cantidad acumulada mayor a 100 del mismo producto', async () => {
    const p = id();
    await expect(createOrder(id(), [{ productId: p, quantity: 60 }, { productId: p, quantity: 60 }]))
      .rejects.toMatchObject({ statusCode: 422, code: 'INVALID_QUANTITY' });
  });
});
