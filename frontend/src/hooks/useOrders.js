import { useEffect, useState } from 'react';
import { createOrder, getPendingOrders } from '../services/api.js';

const LOAD_ERROR_MESSAGE = 'No se pudieron cargar los pedidos. Intentá de nuevo más tarde.';

// Estado de los pedidos de la pantalla: `status` es 'loading', 'error' o 'success'.
// El estado "vacío" se deriva de status === 'success' con orders.length === 0.
export default function useOrders() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);

  useEffect(() => {
    // Evita aplicar una respuesta que llega después de desmontar el componente.
    let ignore = false;

    async function loadOrders() {
      try {
        const data = await getPendingOrders();
        if (ignore) return;
        setOrders(data);
        setStatus('success');
      } catch (err) {
        if (ignore) return;
        setError(err?.message || LOAD_ERROR_MESSAGE);
        setStatus('error');
      }
    }

    loadOrders();

    return () => {
      ignore = true;
    };
  }, []);

  // Crea el pedido y lo agrega al final de los pendientes (orden de llegada).
  // Si la API falla, el error se propaga para que el formulario lo muestre.
  async function addOrder(orderData) {
    const createdOrder = await createOrder(orderData);
    setOrders((currentOrders) => [...currentOrders, createdOrder]);
    return createdOrder;
  }

  return { orders, status, error, addOrder };
}
