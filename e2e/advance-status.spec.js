import { test, expect } from './fixtures.js';
import { buildOrder } from './support/db.js';

test('FOOD-03: avanza un pedido paso a paso, el estado persiste al recargar y al entregarse sale de "Pendientes"', async ({
  page,
  db,
}) => {
  await db.insertOrders([
    buildOrder({
      cliente: 'Ana',
      items: [{ nombre: 'Pancho', cantidad: 2, precioUnitario: 1500 }],
      estado: 'recibido',
      fecha: '2026-01-01T10:00:00Z',
    }),
  ]);

  await page.goto('/');
  const pendientes = page.getByRole('region', { name: 'Pedidos pendientes' });
  const pedido = pendientes.getByRole('article', { name: 'Pedido de Ana' });

  await expect(pedido.getByText('recibido', { exact: true })).toBeVisible();

  await pedido.getByRole('button', { name: 'Avanzar a en preparación' }).click();
  await expect(pedido.getByText('en preparación', { exact: true })).toBeVisible();

  // A mitad del recorrido: el estado nuevo se guardó en el backend.
  await page.reload();
  await expect(pedido.getByText('en preparación', { exact: true })).toBeVisible();
  await expect(pedido.getByRole('button', { name: 'Avanzar a listo' })).toBeVisible();

  await pedido.getByRole('button', { name: 'Avanzar a listo' }).click();
  await expect(pedido.getByText('listo', { exact: true })).toBeVisible();

  await pedido.getByRole('button', { name: 'Avanzar a entregado' }).click();
  await expect(pedido).toHaveCount(0);
  await expect(pendientes.getByText('No hay pedidos pendientes.')).toBeVisible();

  const [guardado] = await db.findOrders();
  expect(guardado.estado).toBe('entregado');
});
