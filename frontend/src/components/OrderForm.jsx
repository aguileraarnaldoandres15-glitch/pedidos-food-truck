import { useRef, useState } from 'react';
import { validateOrderForm } from '../utils/orderFormValidation.js';
import './OrderForm.css';

const SUBMIT_ERROR_MESSAGE = 'No se pudo crear el pedido. Intentá de nuevo.';

// Mensaje de error de un campo, vinculado al input con aria-describedby.
function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="field__error">
      {message}
    </p>
  );
}

// Props de accesibilidad de un input según tenga o no error.
function errorProps(errorId, message) {
  return message ? { 'aria-invalid': true, 'aria-describedby': errorId } : {};
}

// Formulario controlado: no llama a la API, entrega el pedido validado a `onSubmit` (que devuelve una promesa).
// No calcula ni envía el total: lo define el backend.
export default function OrderForm({ onSubmit }) {
  // Id estable por fila para que React no mezcle los inputs al quitar un ítem.
  const nextItemId = useRef(1);
  const createEmptyItem = () => ({ id: nextItemId.current++, nombre: '', cantidad: '', precioUnitario: '' });

  const [cliente, setCliente] = useState('');
  const [items, setItems] = useState(() => [createEmptyItem()]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Errores por campo de validateOrderForm, con claves como `cliente` o `items[0].cantidad`.
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);

  function clearFieldError(path) {
    setFieldErrors((currentErrors) => {
      if (!(path in currentErrors)) return currentErrors;
      const { [path]: _removed, ...rest } = currentErrors;
      return rest;
    });
  }

  function updateCliente(value) {
    setCliente(value);
    clearFieldError('cliente');
  }

  function updateItem(id, index, field, value) {
    setItems((currentItems) => currentItems.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
    clearFieldError(`items[${index}].${field}`);
  }

  function addItem() {
    setItems((currentItems) => [...currentItems, createEmptyItem()]);
  }

  function removeItem(id) {
    setItems((currentItems) => currentItems.filter((item) => item.id !== id));
    // Los errores de ítems dependen de la posición: al quitar uno se descartan para no mostrarlos en la fila equivocada.
    setFieldErrors((currentErrors) =>
      Object.fromEntries(Object.entries(currentErrors).filter(([path]) => !path.startsWith('items'))),
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError(null);

    const { isValid, errors, data } = validateOrderForm({ cliente, items });
    setFieldErrors(errors);
    if (!isValid) return;

    setIsSubmitting(true);
    try {
      await onSubmit(data);
      setCliente('');
      setItems([createEmptyItem()]);
    } catch (err) {
      // Se conservan los datos cargados para poder reintentar.
      setSubmitError(err?.message || SUBMIT_ERROR_MESSAGE);
    } finally {
      setIsSubmitting(false);
    }
  }

  const clienteErrorId = 'order-cliente-error';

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
          onChange={(event) => updateCliente(event.target.value)}
          {...errorProps(clienteErrorId, fieldErrors.cliente)}
        />
        <FieldError id={clienteErrorId} message={fieldErrors.cliente} />
      </div>

      <fieldset className="order-form__items">
        <legend>Ítems</legend>

        {items.map((item, index) => {
          const position = index + 1;
          const inputId = (field) => `item-${item.id}-${field}`;
          const errorId = (field) => `item-${item.id}-${field}-error`;
          const errorFor = (field) => fieldErrors[`items[${index}].${field}`];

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
                  onChange={(event) => updateItem(item.id, index, 'nombre', event.target.value)}
                  {...errorProps(errorId('nombre'), errorFor('nombre'))}
                />
                <FieldError id={errorId('nombre')} message={errorFor('nombre')} />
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
                  onChange={(event) => updateItem(item.id, index, 'cantidad', event.target.value)}
                  {...errorProps(errorId('cantidad'), errorFor('cantidad'))}
                />
                <FieldError id={errorId('cantidad')} message={errorFor('cantidad')} />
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
                  onChange={(event) => updateItem(item.id, index, 'precioUnitario', event.target.value)}
                  {...errorProps(errorId('precioUnitario'), errorFor('precioUnitario'))}
                />
                <FieldError id={errorId('precioUnitario')} message={errorFor('precioUnitario')} />
              </div>
            </div>
          );
        })}

        <FieldError id="order-items-error" message={fieldErrors.items} />

        <button type="button" className="button button--secondary" onClick={addItem}>
          Agregar ítem
        </button>
      </fieldset>

      {submitError && (
        <p className="order-form__alert" role="alert">
          {submitError}
        </p>
      )}

      <button type="submit" className="button button--primary order-form__submit" disabled={isSubmitting}>
        {isSubmitting ? 'Creando pedido…' : 'Crear pedido'}
      </button>
    </form>
  );
}
