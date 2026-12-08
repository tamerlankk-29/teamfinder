// Переиспользуемые состояния: загрузка, ошибка, пусто, успех.

export function Loading({ text = "Загрузка..." }) {
  return (
    <p className="state state-loading" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" /> {text}
    </p>
  );
}

export function ErrorMessage({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="state state-error" role="alert">
      <span>{error.message || String(error)}</span>
      {onRetry && (
        <button type="button" className="btn btn-light" onClick={onRetry}>
          Повторить
        </button>
      )}
    </div>
  );
}

export function EmptyState({ text = "Здесь пока ничего нет.", children }) {
  return (
    <div className="state state-empty">
      <p>{text}</p>
      {children}
    </div>
  );
}

export function SuccessMessage({ text }) {
  if (!text) return null;
  return (
    <p className="state state-success" role="status">
      {text}
    </p>
  );
}
