import { useEffect, useState } from 'react';
import { createOrder, getPendingOrders, updateOrderStatus } from '../services/api.js';
import { DELIVERED_STATUS } from '../utils/orderStatus.js';

const LOAD_ERROR_MESSAGE = 'No se pudieron cargar los pedidos. Intentá de nuevo más tarde.';
const ADVANCE_ERROR_MESSAGE = 'No se pudo actualizar el estado del pedido. Intentá de nuevo.';

// Estado de los pedidos de la pantalla: `status` es 'loading', 'error' o 'success'.
// El estado "vacío" se deriva de status === 'success' con orders.length === 0.
export default function useOrders() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  // Error de una acción sobre un pedido (avanzar estado): se muestra sin ocultar la lista.
  const [actionError, setActionError] = useState(null);
  // Id del pedido cuyo avance está en curso, para deshabilitar su botón.
  const [advancingId, setAdvancingId] = useState(null);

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

  // Avanza el pedido al siguiente estado y actualiza la lista sin recargar.
  // En la vista de pendientes, un pedido que pasa a entregado deja de mostrarse.
  async function advanceOrder(id, nextEstado) {
    setActionError(null);
    setAdvancingId(id);
    try {
      const updatedOrder = await updateOrderStatus(id, nextEstado);
      setOrders((currentOrders) =>
        updatedOrder.estado === DELIVERED_STATUS
          ? currentOrders.filter((order) => order._id !== id)
          : currentOrders.map((order) => (order._id === id ? updatedOrder : order)),
      );
    } catch (err) {
      setActionError(err?.message || ADVANCE_ERROR_MESSAGE);
    } finally {
      // Solo se libera si no empezó otro avance mientras tanto.
      setAdvancingId((currentId) => (currentId === id ? null : currentId));
    }
  }

  return { orders, status, error, actionError, advancingId, addOrder, advanceOrder };
}
