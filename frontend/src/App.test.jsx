import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App.jsx';

// Aísla el test de la red: App monta OrdersPage, que consulta la API al cargarse.
// La promesa queda pendiente para que no haya actualizaciones de estado después del test.
vi.mock('./services/api.js', () => ({
  getPendingOrders: vi.fn(() => new Promise(() => {})),
}));

describe('App', () => {
  it('muestra el título de la aplicación', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Pedidos Food Truck' })).toBeInTheDocument();
  });
});
