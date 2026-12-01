import { formatCurrency, formatDateTime } from '../utils/format.js';

export default function OrderCard({ order }) {
  const { cliente, items, total, estado, fecha } = order;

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
    </article>
  );
}
