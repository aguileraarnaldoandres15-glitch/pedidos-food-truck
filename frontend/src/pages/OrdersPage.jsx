import OrderForm from '../components/OrderForm.jsx';
import OrderList from '../components/OrderList.jsx';
import useOrders from '../hooks/useOrders.js';
import './OrdersPage.css';

const VIEWS = [
  { id: 'pendientes', label: 'Pendientes', title: 'Pedidos pendientes', emptyMessage: 'No hay pedidos pendientes.' },
  { id: 'todos', label: 'Todos', title: 'Todos los pedidos', emptyMessage: 'Todavía no hay pedidos.' },
];

export default function OrdersPage() {
  const { view, setView, orders, status, error, actionError, advancingIds, addOrder, advanceOrder } =
    useOrders();
  const currentView = VIEWS.find(({ id }) => id === view);

  let content;
  if (status === 'loading') {
    content = (
      <p className="message" role="status">
        Cargando pedidos…
      </p>
    );
  } else if (status === 'error') {
    content = (
      <p className="message message--error" role="alert">
        {error}
      </p>
    );
  } else if (orders.length === 0) {
    content = <p className="message">{currentView.emptyMessage}</p>;
  } else {
    content = <OrderList orders={orders} onAdvance={advanceOrder} advancingIds={advancingIds} />;
  }

  return (
    <div className="orders-page">
      <div className="orders-page__form">
        <OrderForm onSubmit={addOrder} />
      </div>

      <section className="orders-page__list" aria-labelledby="orders-title">
        <div className="orders-page__header">
          <h2 id="orders-title" className="orders-page__title">
            {currentView.title}
          </h2>
          <div className="view-toggle" role="group" aria-label="Vista">
            {VIEWS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className="view-toggle__button"
                aria-pressed={view === id}
                onClick={() => setView(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {actionError && (
          <p className="message message--error orders-page__action-error" role="alert">
            {actionError}
          </p>
        )}
        {content}
      </section>
    </div>
  );
}
