// Formatos de presentación para montos y fechas en español (Argentina).

const currencyFormatter = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

const dateTimeFormatter = new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' });

export function formatCurrency(value) {
  return currencyFormatter.format(value);
}

const INVALID_DATE_TEXT = 'Fecha no disponible';

// Recibe la fecha ISO 8601 de la API y la muestra en la hora local del navegador.
// Una fecha ausente o inválida no rompe la pantalla: se muestra un texto alternativo.
export function formatDateTime(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return INVALID_DATE_TEXT;
  return dateTimeFormatter.format(date);
}
