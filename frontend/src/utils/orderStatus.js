// Flujo estricto de estados de un pedido (mismo orden que el backend, ver docs/api.md sección 4).
export const ORDER_STATUSES = ['recibido', 'en preparación', 'listo', 'entregado'];

export const DELIVERED_STATUS = ORDER_STATUSES[ORDER_STATUSES.length - 1];

// Devuelve el estado inmediatamente siguiente, o null si el pedido ya fue entregado o el estado es desconocido.
export function getNextStatus(estado) {
  const index = ORDER_STATUSES.indexOf(estado);
  if (index === -1 || index === ORDER_STATUSES.length - 1) return null;
  return ORDER_STATUSES[index + 1];
}
