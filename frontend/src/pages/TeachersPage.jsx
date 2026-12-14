import { Link } from "react-router-dom";
import Avatar from "../components/Avatar";
import { EmptyState, ErrorMessage, Loading } from "../components/StateViews";
import useFetch from "../hooks/useFetch";

export default function TeachersPage() {
  const { data, loading, error, reload } = useFetch("/teachers/");
  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Преподаватели</h1>
          <p>Выберите преподавателя, посмотрите его темы и отправьте заявку от своей команды.</p>
        </div>
      </div>
      {loading && <Loading />}
      <ErrorMessage error={error} onRetry={reload} />
      {data && data.results.length === 0 && <EmptyState text="Преподаватели пока не добавлены." />}
      <div className="grid">
        {data?.results.map((t) => (
          <Link key={t.id} to={`/teachers/${t.id}`} className="card card-link student-card">
            <div className="person">
              <Avatar name={t.full_name} size="lg" />
              <div className="person-body">
                <h2 className="person-name" style={{ margin: 0 }}>{t.full_name}</h2>
                <div className="person-sub">{[t.university?.name, t.school].filter(Boolean).join(" · ")}</div>
              </div>
            </div>
            <div><span className="tag">Тем: {t.topics.length}</span></div>
            {t.topics.slice(0, 2).map((topic) => (
              <p key={topic.id} className="student-meta">• {topic.title}</p>
            ))}
          </Link>
        ))}
      </div>
    </section>
  );
}
