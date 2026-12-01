import { useRef, useState } from 'react';
import { validateOrderForm } from '../utils/orderFormValidation.js';
import './OrderForm.css';

// Formulario controlado: no llama a la API, entrega el pedido validado a `onSubmit` (que devuelve una promesa).
// No calcula ni envía el total: lo define el backend.
export default function OrderForm({ onSubmit }) {
  // Id estable por fila para que React no mezcle los inputs al quitar un ítem.
  const nextItemId = useRef(1);
  const createEmptyItem = () => ({ id: nextItemId.current++, nombre: '', cantidad: '', precioUnitario: '' });

  const [cliente, setCliente] = useState('');
  const [items, setItems] = useState(() => [createEmptyItem()]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateItem(id, field, value) {
    setItems((currentItems) => currentItems.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  }

  function addItem() {
    setItems((currentItems) => [...currentItems, createEmptyItem()]);
  }

  function removeItem(id) {
    setItems((currentItems) => currentItems.filter((item) => item.id !== id));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const { isValid, data } = validateOrderForm({ cliente, items });
    if (!isValid) return;

    setIsSubmitting(true);
    try {
      await onSubmit(data);
      setCliente('');
      setItems([createEmptyItem()]);
    } catch {
      // Se conservan los datos cargados para poder reintentar.
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="order-form" onSubmit={handleSubmit} noValidate aria-labelledby="order-form-title">
      <h2 id="order-form-title" className="order-form__title">
        Nuevo pedido
      </h2>

      <div className="field">
        <label htmlFor="order-cliente">Cliente</label>
        <input
          id="order-cliente"
          type="text"
          autoComplete="off"
          value={cliente}
          onChange={(event) => setCliente(event.target.value)}
        />
      </div>

      <fieldset className="order-form__items">
        <legend>Ítems</legend>

        {items.map((item, index) => {
          const position = index + 1;
          const inputId = (field) => `item-${item.id}-${field}`;

          return (
            <div className="item-row" key={item.id}>
              <div className="item-row__header">
                <span className="item-row__title">Ítem {position}</span>
                {items.length > 1 && (
                  <button
                    type="button"
                    className="button button--link"
                    aria-label={`Quitar ítem ${position}`}
                    onClick={() => removeItem(item.id)}
                  >
                    Quitar
                  </button>
                )}
              </div>

              <div className="field item-row__name">
                <label htmlFor={inputId('nombre')}>
                  Nombre<span className="visually-hidden"> del ítem {position}</span>
                </label>
                <input
                  id={inputId('nombre')}
                  type="text"
                  autoComplete="off"
                  value={item.nombre}
                  onChange={(event) => updateItem(item.id, 'nombre', event.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor={inputId('cantidad')}>
                  Cantidad<span className="visually-hidden"> del ítem {position}</span>
                </label>
                <input
                  id={inputId('cantidad')}
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  value={item.cantidad}
                  onChange={(event) => updateItem(item.id, 'cantidad', event.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor={inputId('precioUnitario')}>
                  Precio unitario<span className="visually-hidden"> del ítem {position}</span>
                </label>
                <input
                  id={inputId('precioUnitario')}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={item.precioUnitario}
                  onChange={(event) => updateItem(item.id, 'precioUnitario', event.target.value)}
                />
              </div>
            </div>
          );
        })}

        <button type="button" className="button button--secondary" onClick={addItem}>
          Agregar ítem
        </button>
      </fieldset>

      <button type="submit" className="button button--primary order-form__submit" disabled={isSubmitting}>
        {isSubmitting ? 'Creando pedido…' : 'Crear pedido'}
      </button>
    </form>
  );
}
