import OrderCard from './OrderCard.jsx';
import './OrderList.css';

export default function OrderList({ orders, onAdvance, advancingId = null }) {
  return (
    <ul className="order-list">
      {orders.map((order) => (
        <li key={order._id}>
          <OrderCard order={order} onAdvance={onAdvance} isAdvancing={advancingId === order._id} />
        </li>
      ))}
    </ul>
  );
}
