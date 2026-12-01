// Formatos de presentación para montos y fechas en español (Argentina).

const currencyFormatter = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

const dateTimeFormatter = new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' });

export function formatCurrency(value) {
  return currencyFormatter.format(value);
}

// Recibe la fecha ISO 8601 de la API y la muestra en la hora local del navegador.
export function formatDateTime(isoDate) {
  return dateTimeFormatter.format(new Date(isoDate));
}
