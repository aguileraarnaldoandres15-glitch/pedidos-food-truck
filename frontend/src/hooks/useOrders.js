import { useEffect, useState } from 'react';
import { createOrder, getOrders, getPendingOrders, updateOrderStatus } from '../services/api.js';
import { DELIVERED_STATUS } from '../utils/orderStatus.js';

const LOAD_ERROR_MESSAGE = 'No se pudieron cargar los pedidos. Intentá de nuevo más tarde.';
const ADVANCE_ERROR_MESSAGE = 'No se pudo actualizar el estado del pedido. Intentá de nuevo.';

// Estado de los pedidos de la pantalla: `status` es 'loading', 'error' o 'success'.
// El estado "vacío" se deriva de status === 'success' con orders.length === 0.
export default function useOrders() {
  const [view, setView] = useState('pendientes');
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  // Error de una acción sobre un pedido (avanzar estado): se muestra sin ocultar la lista.
  const [actionError, setActionError] = useState(null);
  // Id del pedido cuyo avance está en curso, para deshabilitar su botón.
  const [advancingId, setAdvancingId] = useState(null);

  useEffect(() => {
    // Descarta la respuesta si se cambió de vista (o se desmontó) antes de que llegara.
    let ignore = false;

    async function loadOrders() {
      try {
        // 'pendientes': GET /pedidos/pendientes (ascendente) · 'todos': GET /pedidos (descendente).
        const data = view === 'todos' ? await getOrders() : await getPendingOrders();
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
  }, [view]);

  // Cambia de vista y vuelve al estado de carga hasta que llegue la nueva lista.
  function changeView(nextView) {
    if (nextView === view) return;
    setView(nextView);
    setOrders([]);
    setStatus('loading');
    setError(null);
    setActionError(null);
  }

  // Crea el pedido y lo agrega respetando el orden de cada vista:
  // al final en pendientes (ascendente) y al principio en todos (descendente).
  // Si la API falla, el error se propaga para que el formulario lo muestre.
  async function addOrder(orderData) {
    const createdOrder = await createOrder(orderData);
    setOrders((currentOrders) =>
      view === 'todos' ? [createdOrder, ...currentOrders] : [...currentOrders, createdOrder],
    );
    return createdOrder;
  }

  // Avanza el pedido al siguiente estado y actualiza la lista sin recargar.
  // Un pedido que pasa a entregado sale de pendientes, pero sigue visible en todos.
  async function advanceOrder(id, nextEstado) {
    setActionError(null);
    setAdvancingId(id);
    try {
      const updatedOrder = await updateOrderStatus(id, nextEstado);
      const leavesView = view === 'pendientes' && updatedOrder.estado === DELIVERED_STATUS;
      setOrders((currentOrders) =>
        leavesView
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

  return {
    view,
    setView: changeView,
    orders,
    status,
    error,
    actionError,
    advancingId,
    addOrder,
    advanceOrder,
  };
}
