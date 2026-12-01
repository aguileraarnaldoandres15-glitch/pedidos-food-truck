import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OrderForm from './OrderForm.jsx';
import * as api from '../services/api.js';

// Se simula src/services/api.js. OrderForm no importa la API: recibe api.createOrder como `onSubmit`,
// igual que en la app real recibe `addOrder` de useOrders (que llama a api.createOrder).
vi.mock('../services/api.js', () => ({
  getPendingOrders: vi.fn(),
  getOrders: vi.fn(),
  createOrder: vi.fn(),
  updateOrderStatus: vi.fn(),
}));

const buildOrder = (overrides = {}) => ({
  _id: '6745f1a2b3c4d5e6f7a8b9c0',
  cliente: 'Ana',
  items: [{ nombre: 'Pancho', cantidad: 2, precioUnitario: 1500 }],
  total: 3000,
  estado: 'recibido',
  fecha: '2026-01-01T10:00:00.000Z',
  ...overrides,
});

async function fillItem(user, position, { nombre, cantidad, precioUnitario }) {
  await user.type(screen.getByLabelText(`Nombre del ítem ${position}`), nombre);
  await user.type(screen.getByLabelText(`Cantidad del ítem ${position}`), cantidad);
  await user.type(screen.getByLabelText(`Precio unitario del ítem ${position}`), precioUnitario);
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('OrderForm', () => {
  describe('FOOD-01 CA5: creación de pedido', () => {
    it('al completar cliente e ítem y enviar, llama a api.createOrder con { cliente, items } sin total', async () => {
      const user = userEvent.setup();
      api.createOrder.mockResolvedValue(buildOrder());
      render(<OrderForm onSubmit={api.createOrder} />);

      await user.type(screen.getByLabelText('Cliente'), 'Ana');
      await fillItem(user, 1, { nombre: 'Pancho', cantidad: '2', precioUnitario: '1500' });
      await user.click(screen.getByRole('button', { name: 'Crear pedido' }));

      expect(api.createOrder).toHaveBeenCalledTimes(1);
      const sentOrder = api.createOrder.mock.calls[0][0];
      expect(sentOrder).toEqual({
        cliente: 'Ana',
        items: [{ nombre: 'Pancho', cantidad: 2, precioUnitario: 1500 }],
      });
      expect(sentOrder).not.toHaveProperty('total');
    });

    it('permite agregar un segundo ítem y envía ambos ítems', async () => {
      const user = userEvent.setup();
      api.createOrder.mockResolvedValue(buildOrder());
      render(<OrderForm onSubmit={api.createOrder} />);

      expect(screen.queryByRole('button', { name: 'Quitar ítem 1' })).not.toBeInTheDocument();

      await user.type(screen.getByLabelText('Cliente'), 'Ana');
      await fillItem(user, 1, { nombre: 'Pancho', cantidad: '2', precioUnitario: '1500' });
      await user.click(screen.getByRole('button', { name: 'Agregar ítem' }));
      await fillItem(user, 2, { nombre: 'Gaseosa', cantidad: '1', precioUnitario: '800.5' });

      expect(screen.getByRole('button', { name: 'Quitar ítem 1' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Quitar ítem 2' })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Crear pedido' }));

      expect(api.createOrder).toHaveBeenCalledTimes(1);
      const sentOrder = api.createOrder.mock.calls[0][0];
      expect(sentOrder.items).toEqual([
        { nombre: 'Pancho', cantidad: 2, precioUnitario: 1500 },
        { nombre: 'Gaseosa', cantidad: 1, precioUnitario: 800.5 },
      ]);
      expect(sentOrder).not.toHaveProperty('total');
    });
  });

  describe('FOOD-05 CA3: validación antes de enviar', () => {
    it('con cliente vacío muestra el error junto al formulario y no llama a api.createOrder', async () => {
      const user = userEvent.setup();
      render(<OrderForm onSubmit={api.createOrder} />);

      await user.type(screen.getByLabelText('Cliente'), '   ');
      await fillItem(user, 1, { nombre: 'Pancho', cantidad: '2', precioUnitario: '1500' });
      await user.click(screen.getByRole('button', { name: 'Crear pedido' }));

      const clienteInput = screen.getByLabelText('Cliente');
      expect(clienteInput).toHaveAttribute('aria-invalid', 'true');
      expect(clienteInput).toHaveAccessibleDescription('El nombre del cliente es obligatorio');
      expect(screen.getByText('El nombre del cliente es obligatorio')).toBeVisible();
      expect(screen.getByLabelText('Nombre del ítem 1')).not.toHaveAttribute('aria-invalid');
      expect(api.createOrder).not.toHaveBeenCalled();

      // Al corregir el campo, su error desaparece.
      await user.type(clienteInput, 'Ana');

      expect(clienteInput).not.toHaveAttribute('aria-invalid');
      expect(screen.queryByText('El nombre del cliente es obligatorio')).not.toBeInTheDocument();
    });

    it('sin ítems válidos o con cantidad o precio en 0 muestra el error y no llama a api.createOrder', async () => {
      const user = userEvent.setup();
      render(<OrderForm onSubmit={api.createOrder} />);

      // Ítem sin completar.
      await user.type(screen.getByLabelText('Cliente'), 'Ana');
      await user.click(screen.getByRole('button', { name: 'Crear pedido' }));

      expect(screen.getByLabelText('Nombre del ítem 1')).toHaveAccessibleDescription(
        'El nombre del ítem 1 es obligatorio',
      );
      expect(screen.getByLabelText('Cantidad del ítem 1')).toHaveAccessibleDescription(
        'La cantidad del ítem 1 debe ser un número entero mayor a 0',
      );
      expect(screen.getByLabelText('Precio unitario del ítem 1')).toHaveAccessibleDescription(
        'El precio unitario del ítem 1 debe ser un número mayor a 0',
      );
      expect(api.createOrder).not.toHaveBeenCalled();

      // Cantidad y precio en 0.
      await fillItem(user, 1, { nombre: 'Pancho', cantidad: '0', precioUnitario: '0' });
      await user.click(screen.getByRole('button', { name: 'Crear pedido' }));

      expect(screen.getByLabelText('Nombre del ítem 1')).not.toHaveAttribute('aria-invalid');
      expect(screen.getByLabelText('Cantidad del ítem 1')).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByLabelText('Cantidad del ítem 1')).toHaveAccessibleDescription(
        'La cantidad del ítem 1 debe ser un número entero mayor a 0',
      );
      expect(screen.getByLabelText('Precio unitario del ítem 1')).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByLabelText('Precio unitario del ítem 1')).toHaveAccessibleDescription(
        'El precio unitario del ítem 1 debe ser un número mayor a 0',
      );
      expect(api.createOrder).not.toHaveBeenCalled();
    });
  });

  describe('FOOD-05 CA4: error devuelto por la API', () => {
    it('cuando api.createOrder rechaza con { code, message } muestra el message al usuario', async () => {
      const user = userEvent.setup();
      const apiError = Object.assign(new Error('Error interno del servidor. Intentá de nuevo más tarde'), {
        code: 'INTERNAL_ERROR',
      });
      api.createOrder.mockRejectedValueOnce(apiError).mockResolvedValueOnce(buildOrder());
      render(<OrderForm onSubmit={api.createOrder} />);

      await user.type(screen.getByLabelText('Cliente'), 'Ana');
      await fillItem(user, 1, { nombre: 'Pancho', cantidad: '2', precioUnitario: '1500' });
      await user.click(screen.getByRole('button', { name: 'Crear pedido' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Error interno del servidor. Intentá de nuevo más tarde',
      );
      // Se conservan los datos cargados para poder reintentar.
      expect(screen.getByLabelText('Cliente')).toHaveValue('Ana');
      expect(screen.getByLabelText('Nombre del ítem 1')).toHaveValue('Pancho');
      expect(screen.getByLabelText('Cantidad del ítem 1')).toHaveValue(2);
      expect(screen.getByLabelText('Precio unitario del ítem 1')).toHaveValue(1500);

      // Al reintentar con éxito, el error desaparece.
      await user.click(screen.getByRole('button', { name: 'Crear pedido' }));

      expect(api.createOrder).toHaveBeenCalledTimes(2);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });
});
