import { formatCurrency, formatDateTime } from '../utils/format.js';
import { getNextStatus } from '../utils/orderStatus.js';

export default function OrderCard({ order, onAdvance, isAdvancing = false }) {
  const { _id: id, cliente, items, total, estado, fecha } = order;
  const nextStatus = getNextStatus(estado);

  return (
    <article className="order-card" aria-label={`Pedido de ${cliente}`}>
      <header className="order-card__header">
        <h3 className="order-card__client">{cliente}</h3>
        <span className="status">{estado}</span>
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
