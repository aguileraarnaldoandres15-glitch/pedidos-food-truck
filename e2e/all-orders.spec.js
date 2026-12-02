import { test, expect } from './fixtures.js';
import { buildOrder } from './support/db.js';

const pancho = [{ nombre: 'Pancho', cantidad: 1, precioUnitario: 1500 }];

const pedidosPorEstado = [
  { cliente: 'Ana', estado: 'recibido', fecha: '2026-01-01T10:00:00Z' },
  { cliente: 'Beto', estado: 'en preparación', fecha: '2026-01-01T10:05:00Z' },
  { cliente: 'Caro', estado: 'listo', fecha: '2026-01-01T10:10:00Z' },
  { cliente: 'Dani', estado: 'entregado', fecha: '2026-01-01T10:15:00Z' },
];

test('FOOD-04: "Todos" muestra pendientes y entregados, más recientes primero, con etiquetas de estado diferenciadas', async ({
  page,
  db,
}) => {
  await db.insertOrders(pedidosPorEstado.map((pedido) => buildOrder({ ...pedido, items: pancho })));

  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Pedidos pendientes' }).getByRole('heading', { level: 3 })).toHaveText([
    'Ana',
    'Beto',
    'Caro',
  ]);

  await page.getByRole('button', { name: 'Todos' }).click();
  await expect(page.getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Pendientes' })).toHaveAttribute('aria-pressed', 'false');

  const todos = page.getByRole('region', { name: 'Todos los pedidos' });
  await expect(todos.getByRole('heading', { level: 3 })).toHaveText(['Dani', 'Caro', 'Beto', 'Ana']);

  // Cada pedido muestra su etiqueta de estado y solo los no entregados se pueden avanzar.
  const coloresDeEtiqueta = new Set();
  for (const { cliente, estado } of pedidosPorEstado) {
    const pedido = todos.getByRole('article', { name: `Pedido de ${cliente}` });
    const etiqueta = pedido.getByText(estado, { exact: true });
    await expect(etiqueta).toBeVisible();

    if (estado === 'entregado') {
      await expect(pedido.getByRole('button')).toHaveCount(0);
    } else {
      await expect(pedido.getByRole('button', { name: /^Avanzar a / })).toBeVisible();
    }

    const color = await etiqueta.evaluate((element) => {
      const style = getComputedStyle(element);
      return `${style.backgroundColor}|${style.color}`;
    });
    coloresDeEtiqueta.add(color);
  }

  // Diferencia visual: cada estado tiene una combinación de colores propia.
  expect(coloresDeEtiqueta.size).toBe(pedidosPorEstado.length);

  await page.getByRole('button', { name: 'Pendientes' }).click();
  await expect(page.getByRole('button', { name: 'Pendientes' })).toHaveAttribute('aria-pressed', 'true');

  const pendientes = page.getByRole('region', { name: 'Pedidos pendientes' });
  await expect(pendientes.getByRole('heading', { level: 3 })).toHaveText(['Ana', 'Beto', 'Caro']);
  await expect(pendientes.getByRole('article', { name: 'Pedido de Dani' })).toHaveCount(0);
});
