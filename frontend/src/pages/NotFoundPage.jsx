import { Link } from "react-router-dom";
import { EmptyState } from "../components/StateViews";

export default function NotFoundPage() {
  return (
    <section className="narrow">
      <h1>Страница не найдена</h1>
      <EmptyState text="Такой страницы нет. Возможно, ссылка устарела." icon="🧭">
        <Link className="btn" to="/">Вернуться на главную</Link>
      </EmptyState>
    </section>
  );
}
