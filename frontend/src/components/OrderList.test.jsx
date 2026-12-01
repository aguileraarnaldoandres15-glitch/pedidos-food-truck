import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OrderList from './OrderList.jsx';
import { formatDateTime } from '../utils/format.js';

// OrderList solo recibe props y emite eventos: no importa src/services/api.js.

const buildOrder = (overrides = {}) => ({
  _id: '6745f1a2b3c4d5e6f7a8b9c0',
  cliente: 'Ana',
  items: [{ nombre: 'Pancho', cantidad: 2, precioUnitario: 1500 }],
  total: 3000,
  estado: 'recibido',
  fecha: '2026-01-01T10:00:00.000Z',
  ...overrides,
});

describe('OrderList', () => {
  describe('FOOD-02 CA3: detalle de cada pedido', () => {
    it('muestra cliente, ítems con nombre y cantidad (ej. "2 × Pancho"), total, estado y fecha/hora', () => {
      const order = buildOrder({
        items: [
          { nombre: 'Pancho', cantidad: 2, precioUnitario: 1500 },
          { nombre: 'Gaseosa', cantidad: 1, precioUnitario: 800 },
        ],
        total: 3800,
      });

      render(<OrderList orders={[order]} onAdvance={vi.fn()} />);

      const card = screen.getByRole('article', { name: 'Pedido de Ana' });
      expect(within(card).getByRole('heading', { name: 'Ana' })).toBeInTheDocument();
      expect(within(card).getByText('2 × Pancho')).toBeInTheDocument();
      expect(within(card).getByText('1 × Gaseosa')).toBeInTheDocument();
      expect(within(card).getByText(/3\.800,00/)).toBeInTheDocument();
      expect(within(card).getByText('recibido')).toBeInTheDocument();
      expect(within(card).getByText(formatDateTime(order.fecha))).toBeInTheDocument();
    });
  });

  describe('FOOD-04 CA2: estado diferenciado', () => {
    it('muestra una etiqueta de estado distinta para cada pedido según su estado', () => {
      const orders = [
        buildOrder({ _id: '6745f1a2b3c4d5e6f7a8b9c0', cliente: 'Ana', estado: 'recibido' }),
        buildOrder({ _id: '6745f1a2b3c4d5e6f7a8b9c1', cliente: 'Beto', estado: 'en preparación' }),
        buildOrder({ _id: '6745f1a2b3c4d5e6f7a8b9c2', cliente: 'Caro', estado: 'listo' }),
        buildOrder({ _id: '6745f1a2b3c4d5e6f7a8b9c3', cliente: 'Dani', estado: 'entregado' }),
      ];

      render(<OrderList orders={orders} onAdvance={vi.fn()} />);

      orders.forEach(({ cliente, estado }) => {
        const card = screen.getByRole('article', { name: `Pedido de ${cliente}` });
        expect(within(card).getByText(estado)).toBeInTheDocument();
        // Cada tarjeta muestra solo la etiqueta de su propio estado.
        orders
          .filter((other) => other.estado !== estado)
          .forEach((other) => expect(within(card).queryByText(other.estado)).not.toBeInTheDocument());
      });
    });
  });

  describe('FOOD-03 CA5: avanzar estado', () => {
    it('al hacer clic en "Avanzar a en preparación" notifica el pedido y el siguiente estado', async () => {
      const user = userEvent.setup();
      const onAdvance = vi.fn();
      const order = buildOrder({ estado: 'recibido' });

      render(<OrderList orders={[order]} onAdvance={onAdvance} />);

      await user.click(screen.getByRole('button', { name: 'Avanzar a en preparación' }));

      expect(onAdvance).toHaveBeenCalledTimes(1);
      expect(onAdvance).toHaveBeenCalledWith(order._id, 'en preparación');
    });

    it('no muestra el botón de avanzar en un pedido entregado', () => {
      const orders = [
        buildOrder({ _id: '6745f1a2b3c4d5e6f7a8b9c0', cliente: 'Ana', estado: 'entregado' }),
        buildOrder({ _id: '6745f1a2b3c4d5e6f7a8b9c1', cliente: 'Beto', estado: 'listo' }),
      ];

      render(<OrderList orders={orders} onAdvance={vi.fn()} />);

      const deliveredCard = screen.getByRole('article', { name: 'Pedido de Ana' });
      expect(within(deliveredCard).getByText('entregado')).toBeInTheDocument();
      expect(within(deliveredCard).queryByRole('button', { name: /^Avanzar a/ })).not.toBeInTheDocument();

      const readyCard = screen.getByRole('article', { name: 'Pedido de Beto' });
      expect(within(readyCard).getByRole('button', { name: 'Avanzar a entregado' })).toBeInTheDocument();
    });
  });
});
