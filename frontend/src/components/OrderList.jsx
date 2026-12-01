import OrderCard from './OrderCard.jsx';
import './OrderList.css';

const NO_ADVANCING_IDS = new Set();

// `advancingIds`: ids de los pedidos con un avance en curso (sus botones quedan deshabilitados).
export default function OrderList({ orders, onAdvance, advancingIds = NO_ADVANCING_IDS }) {
  return (
    <ul className="order-list">
      {orders.map((order) => (
        <li key={order._id}>
          <OrderCard order={order} onAdvance={onAdvance} isAdvancing={advancingIds.has(order._id)} />
        </li>
      ))}
    </ul>
  );
}
