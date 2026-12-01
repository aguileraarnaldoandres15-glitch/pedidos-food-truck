// Todas las llamadas HTTP a la API pasan por este módulo (contrato en docs/api.md).
// Éxito: { data } → se devuelve `data`. Error: { error: { code, message } } → se lanza un Error con ese `message`.

// Se quitan las barras finales para no generar rutas como `/api//pedidos`.
const API_URL = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');

const CONFIG_ERROR_MESSAGE = 'Falta configurar la URL de la API (variable de entorno VITE_API_URL).';
const NETWORK_ERROR_MESSAGE = 'No se pudo conectar con el servidor. Revisá tu conexión e intentá de nuevo.';
const UNEXPECTED_ERROR_MESSAGE = 'Ocurrió un error inesperado. Intentá de nuevo más tarde.';

function createApiError(message, { code, status } = {}) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  return error;
}

async function request(path, { method = 'GET', body } = {}) {
  if (!API_URL) {
    throw createApiError(CONFIG_ERROR_MESSAGE);
  }

  const options = { method };

  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, options);
  } catch {
    throw createApiError(NETWORK_ERROR_MESSAGE);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // Respuesta sin JSON válido: se trata como error inesperado más abajo.
  }

  // Además de los errores HTTP, cualquier body que no sea un objeto con `data` se trata como error.
  if (!response.ok || payload === null || typeof payload !== 'object' || !('data' in payload)) {
    const message = payload?.error?.message || UNEXPECTED_ERROR_MESSAGE;
    throw createApiError(message, { code: payload?.error?.code, status: response.status });
  }

  return payload.data;
}

export function getPendingOrders() {
  return request('/pedidos/pendientes');
}

// Historial completo (todos los estados), del más reciente al más antiguo.
export function getOrders() {
  return request('/pedidos');
}

// Solo se envían `cliente` e `items`: el total, el estado y la fecha los define el backend.
export function createOrder({ cliente, items }) {
  return request('/pedidos', { method: 'POST', body: { cliente, items } });
}

// Avanza el pedido al estado indicado; el backend valida que sea el inmediatamente siguiente.
export function updateOrderStatus(id, estado) {
  return request(`/pedidos/${encodeURIComponent(id)}/estado`, { method: 'PATCH', body: { estado } });
}
