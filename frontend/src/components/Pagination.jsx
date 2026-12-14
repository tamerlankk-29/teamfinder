import { PAGE_SIZE } from "../config";

export default function Pagination({ count, page, onChange, pageSize = PAGE_SIZE }) {
  const pages = Math.ceil(count / pageSize);
  if (pages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Страницы">
      <button type="button" className="btn btn-light btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        ← Назад
      </button>
      <span aria-current="page">Страница {page} из {pages}</span>
      <button type="button" className="btn btn-light btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Вперёд →
      </button>
    </nav>
  );
}
