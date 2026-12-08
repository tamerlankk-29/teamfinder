import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section className="card">
      <h1>Страница не найдена</h1>
      <p>
        <Link to="/">Вернуться на главную</Link>
      </p>
    </section>
  );
}
