import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function HomePage() {
  const { user } = useAuth();
  return (
    <section>
      <h1>Привет, {user.first_name || user.username}!</h1>
      <p className="lead">TeamFinder помогает собрать команду для дипломного проекта или хакатона.</p>
      <div className="grid">
        <Link className="card card-link" to="/teams">
          <h2>Найти команду</h2>
          <p>Смотрите темы проектов и требования, подавайте заявку.</p>
        </Link>
        <Link className="card card-link" to="/teams/new">
          <h2>Создать команду</h2>
          <p>Имя, аватарка, ссылка на чат и приглашения студентам.</p>
        </Link>
        <Link className="card card-link" to="/students">
          <h2>Найти тиммейта</h2>
          <p>Фильтры по специальности, школе и полу.</p>
        </Link>
        <Link className="card card-link" to="/teachers">
          <h2>Темы преподавателей</h2>
          <p>Выберите тему и отправьте заявку с письмом.</p>
        </Link>
      </div>
    </section>
  );
}
