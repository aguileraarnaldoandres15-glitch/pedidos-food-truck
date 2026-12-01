import { formatCurrency, formatDateTime } from '../utils/format.js';
import { getNextStatus } from '../utils/orderStatus.js';

// Modificador CSS por estado para diferenciarlos visualmente (el texto del estado siempre se muestra).
const STATUS_MODIFIERS = {
  recibido: 'received',
  'en preparación': 'preparing',
  listo: 'ready',
  entregado: 'delivered',
};

export default function OrderCard({ order, onAdvance, isAdvancing = false }) {
  const { _id: id, cliente, items, total, estado, fecha } = order;
  const nextStatus = getNextStatus(estado);
  const statusModifier = STATUS_MODIFIERS[estado] ?? 'unknown';

  return (
    <article className={`order-card order-card--${statusModifier}`} aria-label={`Pedido de ${cliente}`}>
      <header className="order-card__header">
        <h3 className="order-card__client">{cliente}</h3>
        <span className={`status status--${statusModifier}`}>{estado}</span>
      </header>

      <ul className="order-card__items">
        {items.map((item, index) => (
          <li key={index}>{`${item.cantidad} × ${item.nombre}`}</li>
        ))}
      </ul>

      <footer className="order-card__footer">
        <time className="order-card__date" dateTime={fecha}>
          {formatDateTime(fecha)}
        </time>
        <p className="order-card__total">
          Total: <strong>{formatCurrency(total)}</strong>
        </p>
      </footer>

      {/* Un pedido entregado es final: no tiene siguiente estado ni botón. */}
      {nextStatus && (
        <div className="order-card__actions">
          <button
            type="button"
            className="button button--primary"
            disabled={isAdvancing}
            onClick={() => onAdvance(id, nextStatus)}
          >
            {`Avanzar a ${nextStatus}`}
          </button>
        </div>
      )}
    </article>
  );
}
