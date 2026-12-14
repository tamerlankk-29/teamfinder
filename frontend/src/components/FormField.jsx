// Поле формы с подписью (label), подсказкой и сообщением об ошибке под ним.
export default function FormField({ label, name, error, hint, as = "input", children, ...props }) {
  const id = `field-${name}`;
  const Tag = as;
  return (
    <div className={`field ${error ? "field-invalid" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children || <Tag id={id} name={name} aria-invalid={!!error} aria-describedby={`${id}-err ${id}-hint`} {...props} />}
      {hint && !error && <small id={`${id}-hint`} className="field-hint">{hint}</small>}
      {error && (
        <small id={`${id}-err`} className="field-error">
          {Array.isArray(error) ? error.join(" ") : error}
        </small>
      )}
    </div>
  );
}
