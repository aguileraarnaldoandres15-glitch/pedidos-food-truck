import { test, expect } from './fixtures.js';
import { API_URL } from './support/e2eEnv.js';

test('FOOD-05: el formulario con datos inválidos muestra los errores y no crea ningún pedido', async ({ page, db }) => {
  // Registra cualquier intento de crear un pedido contra la API.
  const createRequests = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().startsWith(`${API_URL}/pedidos`)) {
      createRequests.push(request.url());
    }
  });

  await page.goto('/');
  const pendientes = page.getByRole('region', { name: 'Pedidos pendientes' });
  await expect(pendientes.getByText('No hay pedidos pendientes.')).toBeVisible();

  const cliente = page.getByLabel('Cliente', { exact: true });
  const crear = page.getByRole('button', { name: 'Crear pedido' });

  // 1) Cliente vacío, con un ítem válido.
  await page.getByLabel('Nombre del ítem 1').fill('Pancho');
  await page.getByLabel('Cantidad del ítem 1').fill('2');
  await page.getByLabel('Precio unitario del ítem 1').fill('1500');
  await crear.click();

  await expect(page.getByText('El nombre del cliente es obligatorio')).toBeVisible();
  await expect(cliente).toHaveAttribute('aria-invalid', 'true');
  await expect(cliente).toHaveAccessibleDescription('El nombre del cliente es obligatorio');

  // 2) Cliente válido, pero cantidad y precio inválidos.
  await cliente.fill('Ana');
  await page.getByLabel('Cantidad del ítem 1').fill('0');
  await page.getByLabel('Precio unitario del ítem 1').fill('-5');
  await crear.click();

  await expect(page.getByText('El nombre del cliente es obligatorio')).toHaveCount(0);
  await expect(page.getByLabel('Cantidad del ítem 1')).toHaveAccessibleDescription(
    'La cantidad del ítem 1 debe ser un número entero mayor a 0',
  );
  await expect(page.getByLabel('Precio unitario del ítem 1')).toHaveAccessibleDescription(
    'El precio unitario del ítem 1 debe ser un número mayor a 0',
  );

  // Los datos cargados se conservan para poder corregirlos.
  await expect(cliente).toHaveValue('Ana');

  // No se envió ningún pedido a la API ni se guardó nada en la base.
  expect(createRequests).toEqual([]);
  expect(await db.countOrders()).toBe(0);
  await expect(pendientes.getByText('No hay pedidos pendientes.')).toBeVisible();
});
