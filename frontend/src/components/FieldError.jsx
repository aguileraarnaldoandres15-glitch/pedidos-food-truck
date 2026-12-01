// Mensaje de error de un campo. El input lo referencia con aria-describedby usando el mismo `id`.
export default function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="field__error">
      {message}
    </p>
  );
}
