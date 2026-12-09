import { Link } from "react-router-dom";
import { EmptyState, ErrorMessage, Loading } from "../components/StateViews";
import useFetch from "../hooks/useFetch";

export default function TeachersPage() {
  const { data, loading, error, reload } = useFetch("/teachers/");
  return (
    <section>
      <h1>Преподаватели</h1>
      {loading && <Loading />}
      <ErrorMessage error={error} onRetry={reload} />
      {data && data.results.length === 0 && <EmptyState text="Преподаватели пока не добавлены." />}
      <div className="grid">
        {data?.results.map((t) => (
          <Link key={t.id} to={`/teachers/${t.id}`} className="card card-link">
            <h2>{t.full_name}</h2>
            <p className="muted">{t.university?.name} · {t.school}</p>
            <p>Тем: {t.topics.length}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
