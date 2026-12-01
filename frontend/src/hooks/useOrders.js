import { useEffect, useRef, useState } from 'react';
import { createOrder, getOrders, getPendingOrders, updateOrderStatus } from '../services/api.js';
import { DELIVERED_STATUS } from '../utils/orderStatus.js';

const LOAD_ERROR_MESSAGE = 'No se pudieron cargar los pedidos. Intentá de nuevo más tarde.';
const ADVANCE_ERROR_MESSAGE = 'No se pudo actualizar el estado del pedido. Intentá de nuevo.';

// Estado de los pedidos de la pantalla: `status` es 'loading', 'error' o 'success'.
// El estado "vacío" se deriva de status === 'success' con orders.length === 0.
export default function useOrders() {
  const [view, setView] = useState('pendientes');
  // Se incrementa para volver a pedir la lista de la vista actual.
  const [reloadKey, setReloadKey] = useState(0);
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  // Error de una acción sobre un pedido (avanzar estado): se muestra sin ocultar la lista.
  const [actionError, setActionError] = useState(null);
  // Ids de los pedidos con un avance en curso, para deshabilitar sus botones.
  const [advancingIds, setAdvancingIds] = useState(() => new Set());

  // Valores que leen las respuestas asincrónicas, que pueden llegar después de cambiar de vista.
  const viewRef = useRef(view);
  // Sube en cada cambio de vista: permite descartar errores de acciones iniciadas en otra vista.
  const viewVersionRef = useRef(0);
  // Indica si hay una carga de la lista en curso.
  const isLoadingRef = useRef(true);

  useEffect(() => {
    // Descarta la respuesta si se cambió de vista, se recargó o se desmontó antes de que llegara.
    let ignore = false;
    isLoadingRef.current = true;

    async function loadOrders() {
      try {
        // 'pendientes': GET /pedidos/pendientes (ascendente) · 'todos': GET /pedidos (descendente).
        const data = view === 'todos' ? await getOrders() : await getPendingOrders();
        if (ignore) return;
        isLoadingRef.current = false;
        setOrders(data);
        setStatus('success');
      } catch (err) {
        if (ignore) return;
        isLoadingRef.current = false;
        setError(err?.message || LOAD_ERROR_MESSAGE);
        setStatus('error');
      }
    }

    loadOrders();

    return () => {
      ignore = true;
    };
  }, [view, reloadKey]);

  // Cambia de vista y vuelve al estado de carga hasta que llegue la nueva lista.
  function changeView(nextView) {
    if (nextView === view) return;
    viewRef.current = nextView;
    viewVersionRef.current += 1;
    setView(nextView);
    setOrders([]);
    setStatus('loading');
    setError(null);
    setActionError(null);
  }

  // Crea el pedido y lo agrega respetando el orden de la vista vigente al llegar la respuesta:
  // al final en pendientes (ascendente) y al principio en todos (descendente).
  // Si la API falla, el error se propaga para que el formulario lo muestre.
  async function addOrder(orderData) {
    const createdOrder = await createOrder(orderData);

    if (isLoadingRef.current) {
      // La lista en curso pudo leerse antes del alta: se vuelve a pedir para incluir el pedido nuevo.
      setReloadKey((key) => key + 1);
      return createdOrder;
    }

    setOrders((currentOrders) => {
      // La lista recargada puede traer ya el pedido nuevo: no se duplica.
      if (currentOrders.some((order) => order._id === createdOrder._id)) return currentOrders;
      return viewRef.current === 'todos' ? [createdOrder, ...currentOrders] : [...currentOrders, createdOrder];
    });
    return createdOrder;
  }

  // Avanza el pedido al siguiente estado y actualiza la lista sin recargar.
  // Un pedido que pasa a entregado sale de pendientes, pero sigue visible en todos.
  async function advanceOrder(id, nextEstado) {
    const startViewVersion = viewVersionRef.current;
    setActionError(null);
    setAdvancingIds((currentIds) => new Set(currentIds).add(id));
    try {
      const updatedOrder = await updateOrderStatus(id, nextEstado);
      // Se decide con la vista vigente al llegar la respuesta, no con la del clic.
      const leavesView = viewRef.current === 'pendientes' && updatedOrder.estado === DELIVERED_STATUS;
      setOrders((currentOrders) =>
        leavesView
          ? currentOrders.filter((order) => order._id !== id)
          : currentOrders.map((order) => (order._id === id ? updatedOrder : order)),
      );
    } catch (err) {
      // Si se cambió de vista mientras tanto, la lista ya se recargó: no se muestra un error de la vista anterior.
      if (viewVersionRef.current === startViewVersion) {
        setActionError(err?.message || ADVANCE_ERROR_MESSAGE);
      }
    } finally {
      setAdvancingIds((currentIds) => {
        const nextIds = new Set(currentIds);
        nextIds.delete(id);
        return nextIds;
      });
    }
  }

  return {
    view,
    setView: changeView,
    orders,
    status,
    error,
    actionError,
    advancingIds,
    addOrder,
    advanceOrder,
  };
}
