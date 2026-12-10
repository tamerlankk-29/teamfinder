import { useEffect, useState } from "react";
import Pagination from "../components/Pagination";
import { EmptyState, ErrorMessage, Loading } from "../components/StateViews";
import useFetch from "../hooks/useFetch";
import useQueryParams from "../hooks/useQueryParams";

const GENDERS = { male: "Мужской", female: "Женский" };

/** Найти тиммейта: фильтры по специальности, школе, полу и университету. */
export default function StudentsPage() {
  const [q, setQ, apiQuery] = useQueryParams({ search: "", specialty: "", school: "", gender: "", university: "", page: "1" });
  const { data, loading, error, reload } = useFetch(`/students/?${apiQuery}`);
  const { data: universities } = useFetch("/universities/");
  const [text, setText] = useState({ search: q.search, specialty: q.specialty, school: q.school });

  useEffect(() => setText({ search: q.search, specialty: q.specialty, school: q.school }), [q.search, q.specialty, q.school]);

  const onSubmit = (e) => {
    e.preventDefault();
    setQ({ search: text.search.trim(), specialty: text.specialty.trim(), school: text.school.trim() });
  };

  return (
    <section>
      <h1>Найти тиммейта</h1>
      <form className="card filters" onSubmit={onSubmit} role="search">
        <div className="field">
          <label htmlFor="st-search">Имя или логин</label>
          <input id="st-search" type="search" value={text.search} onChange={(e) => setText({ ...text, search: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="st-specialty">Специальность</label>
          <input id="st-specialty" value={text.specialty} onChange={(e) => setText({ ...text, specialty: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="st-school">Школа</label>
          <input id="st-school" value={text.school} onChange={(e) => setText({ ...text, school: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="st-gender">Пол</label>
          <select id="st-gender" value={q.gender} onChange={(e) => setQ({ gender: e.target.value })}>
            <option value="">Любой</option>
            <option value="male">Мужской</option>
            <option value="female">Женский</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="st-university">Университет</label>
          <select id="st-university" value={q.university} onChange={(e) => setQ({ university: e.target.value })}>
            <option value="">Любой</option>
            {universities?.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        <button className="btn" type="submit">Найти</button>
      </form>

      {loading && <Loading />}
      <ErrorMessage error={error} onRetry={reload} />
      {!loading && data && data.results.length === 0 && <EmptyState text="Никого не нашли. Попробуйте ослабить фильтры." />}
      <div className="grid">
        {!loading && data?.results.map((s) => (
          <article key={s.id} className="card">
            <h2>{s.full_name}</h2>
            <p className="muted">@{s.username}</p>
            <p>{s.specialty || "Специальность не указана"}</p>
            <p className="muted">
              {[s.school, s.university?.name, GENDERS[s.gender]].filter(Boolean).join(" · ")}
            </p>
            {s.bio && <p>{s.bio}</p>}
          </article>
        ))}
      </div>
      {data && <Pagination count={data.count} page={Number(q.page)} onChange={(p) => setQ({ page: String(p) })} />}
    </section>
  );
}
