import OrderForm from '../components/OrderForm.jsx';
import OrderList from '../components/OrderList.jsx';
import useOrders from '../hooks/useOrders.js';
import './OrdersPage.css';

export default function OrdersPage() {
  const { orders, status, error, actionError, advancingId, addOrder, advanceOrder } = useOrders();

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
    content = <p className="message">No hay pedidos pendientes.</p>;
  } else {
    content = <OrderList orders={orders} onAdvance={advanceOrder} advancingId={advancingId} />;
  }

  return (
    <div className="orders-page">
      <div className="orders-page__form">
        <OrderForm onSubmit={addOrder} />
      </div>

      <section className="orders-page__list" aria-labelledby="orders-title">
        <h2 id="orders-title" className="orders-page__title">
          Pedidos pendientes
        </h2>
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
