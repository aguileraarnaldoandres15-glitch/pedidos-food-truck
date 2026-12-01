import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OrdersPage from './OrdersPage.jsx';
import * as api from '../services/api.js';

// Se simula src/services/api.js: nunca se llama al backend real.
vi.mock('../services/api.js', () => ({
  getPendingOrders: vi.fn(),
  getOrders: vi.fn(),
  createOrder: vi.fn(),
  updateOrderStatus: vi.fn(),
}));

const buildApiError = (message, code = 'INTERNAL_ERROR') => Object.assign(new Error(message), { code });

const buildOrder = (overrides = {}) => ({
  _id: '6745f1a2b3c4d5e6f7a8b9c0',
  cliente: 'Ana',
  items: [{ nombre: 'Pancho', cantidad: 2, precioUnitario: 1500 }],
  total: 3000,
  estado: 'recibido',
  fecha: '2026-01-01T10:00:00.000Z',
  ...overrides,
});

// Datos para alternar vistas: Ana está pendiente y Dani ya fue entregado (solo aparece en "Todos").
const pendingOrder = buildOrder({ _id: '6745f1a2b3c4d5e6f7a8b9c0', cliente: 'Ana', estado: 'recibido' });
const deliveredOrder = buildOrder({
  _id: '6745f1a2b3c4d5e6f7a8b9c3',
  cliente: 'Dani',
  estado: 'entregado',
  fecha: '2026-01-01T10:15:00.000Z',
});

// Promesa controlable desde el test para observar el estado intermedio (por ejemplo, botón deshabilitado).
function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('OrdersPage', () => {
  describe('FOOD-01 CA5: pedido creado visible y persistente', () => {
    it('cuando api.createOrder resuelve, el nuevo pedido aparece en la lista', async () => {
      const user = userEvent.setup();
      const existingOrder = buildOrder();
      const createdOrder = buildOrder({
        _id: '6745f1a2b3c4d5e6f7a8b9c1',
        cliente: 'Beto',
        items: [{ nombre: 'Hamburguesa', cantidad: 1, precioUnitario: 4200 }],
        total: 4200,
        fecha: '2026-01-01T10:05:00.000Z',
      });
      api.getPendingOrders.mockResolvedValue([existingOrder]);
      api.createOrder.mockResolvedValue(createdOrder);

      render(<OrdersPage />);
      await screen.findByRole('article', { name: 'Pedido de Ana' });

      await user.type(screen.getByLabelText('Cliente'), 'Beto');
      await user.type(screen.getByLabelText('Nombre del ítem 1'), 'Hamburguesa');
      await user.type(screen.getByLabelText('Cantidad del ítem 1'), '1');
      await user.type(screen.getByLabelText('Precio unitario del ítem 1'), '4200');
      await user.click(screen.getByRole('button', { name: 'Crear pedido' }));

      expect(api.createOrder).toHaveBeenCalledWith({
        cliente: 'Beto',
        items: [{ nombre: 'Hamburguesa', cantidad: 1, precioUnitario: 4200 }],
      });
      expect(await screen.findByRole('article', { name: 'Pedido de Beto' })).toBeInTheDocument();
      expect(screen.getByRole('article', { name: 'Pedido de Ana' })).toBeInTheDocument();
      // Pendientes en orden de llegada: el pedido nuevo queda último.
      const clientHeadings = screen.getAllByRole('heading', { level: 3 });
      expect(clientHeadings.map((heading) => heading.textContent)).toEqual(['Ana', 'Beto']);
      // El formulario queda listo para el próximo pedido.
      expect(screen.getByLabelText('Cliente')).toHaveValue('');
      expect(api.getPendingOrders).toHaveBeenCalledTimes(1);
    });

    it('al montarse de nuevo (simula recarga) obtiene los pedidos desde la API y los muestra', async () => {
      api.getPendingOrders.mockResolvedValue([buildOrder()]);

      const { unmount } = render(<OrdersPage />);
      expect(await screen.findByRole('article', { name: 'Pedido de Ana' })).toBeInTheDocument();
      unmount();

      render(<OrdersPage />);

      expect(await screen.findByRole('article', { name: 'Pedido de Ana' })).toBeInTheDocument();
      expect(api.getPendingOrders).toHaveBeenCalledTimes(2);
    });
  });

  describe('FOOD-02 CA4 y CA5: estados de la vista de pendientes', () => {
    it('muestra un indicador de carga mientras se obtienen los pendientes', () => {
      api.getPendingOrders.mockReturnValue(new Promise(() => {}));

      render(<OrdersPage />);

      expect(api.getPendingOrders).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('status')).toHaveTextContent('Cargando pedidos…');
    });

    it('muestra un mensaje de lista vacía cuando no hay pedidos pendientes', async () => {
      api.getPendingOrders.mockResolvedValue([]);

      render(<OrdersPage />);

      expect(await screen.findByText('No hay pedidos pendientes.')).toBeInTheDocument();
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
      expect(screen.queryByRole('article')).not.toBeInTheDocument();
    });

    it('muestra el message del error cuando falla la consulta a la API', async () => {
      api.getPendingOrders.mockRejectedValue(
        buildApiError('Error interno del servidor. Intentá de nuevo más tarde'),
      );

      render(<OrdersPage />);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Error interno del servidor. Intentá de nuevo más tarde',
      );
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
  });

  describe('FOOD-03 CA5: actualización inmediata del estado', () => {
    it('cuando api.updateOrderStatus resuelve, muestra el nuevo estado sin recargar', async () => {
      const user = userEvent.setup();
      const order = buildOrder({ estado: 'recibido' });
      const pendingUpdate = createDeferred();
      api.getPendingOrders.mockResolvedValue([order]);
      api.updateOrderStatus.mockReturnValue(pendingUpdate.promise);

      render(<OrdersPage />);
      const card = await screen.findByRole('article', { name: 'Pedido de Ana' });

      await user.click(within(card).getByRole('button', { name: 'Avanzar a en preparación' }));

      expect(api.updateOrderStatus).toHaveBeenCalledWith(order._id, 'en preparación');
      // Mientras la API responde, el botón queda deshabilitado para evitar dobles avances.
      expect(within(card).getByRole('button', { name: 'Avanzar a en preparación' })).toBeDisabled();

      await act(async () => {
        pendingUpdate.resolve({ ...order, estado: 'en preparación' });
      });

      expect(within(card).getByText('en preparación')).toBeInTheDocument();
      expect(within(card).queryByText('recibido')).not.toBeInTheDocument();
      expect(within(card).getByRole('button', { name: 'Avanzar a listo' })).toBeEnabled();
      expect(api.getPendingOrders).toHaveBeenCalledTimes(1);
    });

    it('al avanzar un pedido a entregado, deja de mostrarse en la vista de pendientes', async () => {
      const user = userEvent.setup();
      const readyOrder = buildOrder({ _id: '6745f1a2b3c4d5e6f7a8b9c0', cliente: 'Ana', estado: 'listo' });
      const otherOrder = buildOrder({ _id: '6745f1a2b3c4d5e6f7a8b9c1', cliente: 'Beto', estado: 'recibido' });
      api.getPendingOrders.mockResolvedValue([readyOrder, otherOrder]);
      api.updateOrderStatus.mockResolvedValue({ ...readyOrder, estado: 'entregado' });

      render(<OrdersPage />);
      const card = await screen.findByRole('article', { name: 'Pedido de Ana' });

      await user.click(within(card).getByRole('button', { name: 'Avanzar a entregado' }));

      expect(api.updateOrderStatus).toHaveBeenCalledWith(readyOrder._id, 'entregado');
      await waitFor(() => {
        expect(screen.queryByRole('article', { name: 'Pedido de Ana' })).not.toBeInTheDocument();
      });
      expect(screen.getByRole('article', { name: 'Pedido de Beto' })).toBeInTheDocument();
      expect(api.getPendingOrders).toHaveBeenCalledTimes(1);
    });

    it('cuando api.updateOrderStatus rechaza, muestra el message del error', async () => {
      const user = userEvent.setup();
      const order = buildOrder({ estado: 'recibido' });
      api.getPendingOrders.mockResolvedValue([order]);
      api.updateOrderStatus.mockRejectedValue(
        buildApiError(
          'El estado del pedido cambió mientras se actualizaba. Intentá de nuevo',
          'INVALID_TRANSITION',
        ),
      );

      render(<OrdersPage />);
      const card = await screen.findByRole('article', { name: 'Pedido de Ana' });

      await user.click(within(card).getByRole('button', { name: 'Avanzar a en preparación' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'El estado del pedido cambió mientras se actualizaba. Intentá de nuevo',
      );
      // El pedido sigue visible, sin cambios, y se puede reintentar.
      expect(screen.getByRole('article', { name: 'Pedido de Ana' })).toBeInTheDocument();
      expect(within(card).getByText('recibido')).toBeInTheDocument();
      expect(within(card).getByRole('button', { name: 'Avanzar a en preparación' })).toBeEnabled();
    });
  });

  describe('FOOD-04 CA3: alternar entre pendientes y listado completo', () => {
    it('al elegir "Todos" llama a api.getOrders y muestra el listado completo', async () => {
      const user = userEvent.setup();
      api.getPendingOrders.mockResolvedValue([pendingOrder]);
      api.getOrders.mockResolvedValue([deliveredOrder, pendingOrder]);

      render(<OrdersPage />);
      await screen.findByRole('article', { name: 'Pedido de Ana' });

      const viewSelector = screen.getByRole('group', { name: 'Vista' });
      expect(within(viewSelector).getByRole('button', { name: 'Pendientes' })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.queryByRole('article', { name: 'Pedido de Dani' })).not.toBeInTheDocument();

      await user.click(within(viewSelector).getByRole('button', { name: 'Todos' }));

      expect(api.getOrders).toHaveBeenCalledTimes(1);
      expect(await screen.findByRole('article', { name: 'Pedido de Dani' })).toBeInTheDocument();
      expect(screen.getByRole('article', { name: 'Pedido de Ana' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Todos los pedidos' })).toBeInTheDocument();
      expect(within(viewSelector).getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'true');
      expect(within(viewSelector).getByRole('button', { name: 'Pendientes' })).toHaveAttribute('aria-pressed', 'false');
    });

    it('al volver a "Pendientes" llama a api.getPendingOrders y muestra solo los pendientes', async () => {
      const user = userEvent.setup();
      api.getPendingOrders.mockResolvedValue([pendingOrder]);
      api.getOrders.mockResolvedValue([deliveredOrder, pendingOrder]);

      render(<OrdersPage />);
      await screen.findByRole('article', { name: 'Pedido de Ana' });
      await user.click(screen.getByRole('button', { name: 'Todos' }));
      await screen.findByRole('article', { name: 'Pedido de Dani' });

      await user.click(screen.getByRole('button', { name: 'Pendientes' }));

      expect(api.getPendingOrders).toHaveBeenCalledTimes(2);
      expect(await screen.findByRole('heading', { name: 'Pedidos pendientes' })).toBeInTheDocument();
      expect(await screen.findByRole('article', { name: 'Pedido de Ana' })).toBeInTheDocument();
      expect(screen.queryByRole('article', { name: 'Pedido de Dani' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Pendientes' })).toHaveAttribute('aria-pressed', 'true');
    });
  });

  describe('FOOD-04 CA4: estados de la vista del listado completo', () => {
    it('muestra un indicador de carga mientras se obtiene el listado completo', async () => {
      const user = userEvent.setup();
      api.getPendingOrders.mockResolvedValue([]);
      api.getOrders.mockReturnValue(new Promise(() => {}));

      render(<OrdersPage />);
      await screen.findByText('No hay pedidos pendientes.');

      await user.click(screen.getByRole('button', { name: 'Todos' }));

      expect(api.getOrders).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('status')).toHaveTextContent('Cargando pedidos…');
      expect(screen.queryByText('No hay pedidos pendientes.')).not.toBeInTheDocument();
    });

    it('muestra un mensaje de lista vacía cuando todavía no hay pedidos', async () => {
      const user = userEvent.setup();
      api.getPendingOrders.mockResolvedValue([]);
      api.getOrders.mockResolvedValue([]);

      render(<OrdersPage />);
      await screen.findByText('No hay pedidos pendientes.');

      await user.click(screen.getByRole('button', { name: 'Todos' }));

      expect(await screen.findByText('Todavía no hay pedidos.')).toBeInTheDocument();
      expect(screen.queryByText('No hay pedidos pendientes.')).not.toBeInTheDocument();
      expect(screen.queryByRole('article')).not.toBeInTheDocument();
    });

    it('muestra el message del error cuando falla la consulta a la API', async () => {
      const user = userEvent.setup();
      api.getPendingOrders.mockResolvedValue([pendingOrder]);
      api.getOrders.mockRejectedValue(buildApiError('Error interno del servidor. Intentá de nuevo más tarde'));

      render(<OrdersPage />);
      await screen.findByRole('article', { name: 'Pedido de Ana' });

      await user.click(screen.getByRole('button', { name: 'Todos' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Error interno del servidor. Intentá de nuevo más tarde',
      );
      expect(screen.queryByRole('article')).not.toBeInTheDocument();
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
  });
});
