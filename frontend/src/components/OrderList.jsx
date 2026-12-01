import OrderCard from './OrderCard.jsx';
import './OrderList.css';

export default function OrderList({ orders }) {
  return (
    <ul className="order-list">
      {orders.map((order) => (
        <li key={order._id}>
          <OrderCard order={order} />
        </li>
      ))}
    </ul>
  );
}
