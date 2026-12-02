import { test, expect } from './fixtures.js';

test('FOOD-01: crea un pedido con varios ítems, muestra el total del backend y persiste al recargar', async ({
  page,
  db,
}) => {
  await page.goto('/');
  const pendientes = page.getByRole('region', { name: 'Pedidos pendientes' });
  await expect(pendientes.getByText('No hay pedidos pendientes.')).toBeVisible();

  await page.getByLabel('Cliente', { exact: true }).fill('Ana');
  await page.getByLabel('Nombre del ítem 1').fill('Pancho');
  await page.getByLabel('Cantidad del ítem 1').fill('2');
  await page.getByLabel('Precio unitario del ítem 1').fill('1500');

  await page.getByRole('button', { name: 'Agregar ítem' }).click();
  await page.getByLabel('Nombre del ítem 2').fill('Gaseosa');
  await page.getByLabel('Cantidad del ítem 2').fill('1');
  await page.getByLabel('Precio unitario del ítem 2').fill('800');

  await page.getByRole('button', { name: 'Crear pedido' }).click();

  // 2 × 1500 + 1 × 800 = 3800, calculado por el backend.
  const pedido = pendientes.getByRole('article', { name: 'Pedido de Ana' });
  await expect(pedido).toBeVisible();
  await expect(pedido.getByText('2 × Pancho')).toBeVisible();
  await expect(pedido.getByText('1 × Gaseosa')).toBeVisible();
  await expect(pedido.getByText('recibido', { exact: true })).toBeVisible();
  await expect(pedido).toContainText(/Total:\s*\$\s*3\.800,00/);

  // El formulario se vacía después de crear el pedido.
  await expect(page.getByLabel('Cliente', { exact: true })).toHaveValue('');

  // El pedido quedó guardado en la base e2e con el total del backend.
  const guardados = await db.findOrders();
  expect(guardados).toHaveLength(1);
  expect(guardados[0]).toMatchObject({
    cliente: 'Ana',
    items: [
      { nombre: 'Pancho', cantidad: 2, precioUnitario: 1500 },
      { nombre: 'Gaseosa', cantidad: 1, precioUnitario: 800 },
    ],
    total: 3800,
    estado: 'recibido',
  });

  await page.reload();

  const pedidoRecargado = page.getByRole('region', { name: 'Pedidos pendientes' }).getByRole('article', {
    name: 'Pedido de Ana',
  });
  await expect(pedidoRecargado).toBeVisible();
  await expect(pedidoRecargado.getByText('2 × Pancho')).toBeVisible();
  await expect(pedidoRecargado.getByText('1 × Gaseosa')).toBeVisible();
  await expect(pedidoRecargado).toContainText(/Total:\s*\$\s*3\.800,00/);
});
