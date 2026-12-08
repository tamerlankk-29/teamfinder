// Поле формы с подписью (label) и сообщением об ошибке под ним.
export default function FormField({ label, name, error, as = "input", children, ...props }) {
  const id = `field-${name}`;
  const Tag = as;
  return (
    <div className={`field ${error ? "field-invalid" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children || <Tag id={id} name={name} aria-invalid={!!error} aria-describedby={`${id}-err`} {...props} />}
      {error && (
        <small id={`${id}-err`} className="field-error">
          {Array.isArray(error) ? error.join(" ") : error}
        </small>
      )}
    </div>
  );
}
