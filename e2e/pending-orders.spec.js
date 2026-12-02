import { test, expect } from './fixtures.js';
import { buildOrder } from './support/db.js';

const pancho = [{ nombre: 'Pancho', cantidad: 1, precioUnitario: 1500 }];

test('FOOD-02: "Pendientes" muestra solo los pedidos no entregados, del más antiguo al más nuevo', async ({
  page,
  db,
}) => {
  // Se insertan desordenados para comprobar que el orden lo define la fecha.
  await db.insertOrders([
    buildOrder({ cliente: 'Caro', items: pancho, estado: 'recibido', fecha: '2026-01-01T10:10:00Z' }),
    buildOrder({ cliente: 'Ana', items: pancho, estado: 'listo', fecha: '2026-01-01T10:00:00Z' }),
    buildOrder({ cliente: 'Dani', items: pancho, estado: 'entregado', fecha: '2026-01-01T10:02:00Z' }),
    buildOrder({ cliente: 'Beto', items: pancho, estado: 'en preparación', fecha: '2026-01-01T10:05:00Z' }),
  ]);

  await page.goto('/');

  await expect(page.getByRole('button', { name: 'Pendientes' })).toHaveAttribute('aria-pressed', 'true');
  const pendientes = page.getByRole('region', { name: 'Pedidos pendientes' });

  await expect(pendientes.getByRole('heading', { level: 3 })).toHaveText(['Ana', 'Beto', 'Caro']);
  await expect(pendientes.getByRole('article', { name: 'Pedido de Dani' })).toHaveCount(0);

  await expect(pendientes.getByRole('article', { name: 'Pedido de Ana' }).getByText('listo', { exact: true })).toBeVisible();
  await expect(
    pendientes.getByRole('article', { name: 'Pedido de Beto' }).getByText('en preparación', { exact: true }),
  ).toBeVisible();
  await expect(
    pendientes.getByRole('article', { name: 'Pedido de Caro' }).getByText('recibido', { exact: true }),
  ).toBeVisible();
});
