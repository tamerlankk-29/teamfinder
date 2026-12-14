import { useEffect, useState } from "react";
import Avatar from "../components/Avatar";
import InviteBox from "../components/InviteBox";
import Pagination from "../components/Pagination";
import { EmptyState, ErrorMessage, Loading, Notice } from "../components/StateViews";
import { useAuth } from "../context/AuthContext";
import useFetch from "../hooks/useFetch";
import useMyTeams from "../hooks/useMyTeams";
import useQueryParams from "../hooks/useQueryParams";

const GENDERS = { male: "Мужской", female: "Женский" };
const DEFAULTS = { search: "", specialty: "", school: "", gender: "", university: "", page: "1" };

/** Найти тиммейта: фильтры по специальности, школе, полу и университету + приглашение в свою команду. */
export default function StudentsPage() {
  const { user } = useAuth();
  const [q, setQ, apiQuery] = useQueryParams(DEFAULTS);
  const { data, loading, error, reload } = useFetch(`/students/?${apiQuery}`);
  const { data: universities } = useFetch("/universities/");
  const { owned } = useMyTeams();
  const [text, setText] = useState({ search: q.search, specialty: q.specialty, school: q.school });

  useEffect(() => setText({ search: q.search, specialty: q.specialty, school: q.school }), [q.search, q.specialty, q.school]);

  const onSubmit = (e) => {
    e.preventDefault();
    setQ({ search: text.search.trim(), specialty: text.specialty.trim(), school: text.school.trim() });
  };
  const reset = () => setQ({ search: "", specialty: "", school: "", gender: "", university: "" });
  const hasFilters = q.search || q.specialty || q.school || q.gender || q.university;
  const openTeams = owned.filter((t) => t.is_open && t.members_count < t.max_members);

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Найти тиммейта</h1>
          <p>Ищите студентов по специальности и школе и приглашайте их в свою команду.</p>
        </div>
      </div>

      <form className="card toolbar" onSubmit={onSubmit} role="search">
        <div className="filters">
          <div className="field">
            <label htmlFor="st-search">Имя или логин</label>
            <input id="st-search" type="search" value={text.search} placeholder="например, Аружан"
              onChange={(e) => setText({ ...text, search: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="st-specialty">Специальность</label>
            <input id="st-specialty" value={text.specialty} placeholder="например, Design"
              onChange={(e) => setText({ ...text, specialty: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="st-school">Школа</label>
            <input id="st-school" value={text.school} placeholder="например, Software"
              onChange={(e) => setText({ ...text, school: e.target.value })} />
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
        </div>
        <div className="actions">
          <button className="btn" type="submit">Найти</button>
          {hasFilters && <button type="button" className="btn btn-ghost" onClick={reset}>Сбросить фильтры</button>}
        </div>
      </form>

      {user.role === "student" && owned.length > 0 && openTeams.length === 0 && (
        <Notice kind="warning">В ваших командах сейчас нет свободных мест или набор закрыт, поэтому приглашать некуда.</Notice>
      )}

      <div className="results-meta">
        <span aria-live="polite">{data ? `Найдено студентов: ${data.count}` : " "}</span>
      </div>

      {loading && <Loading />}
      <ErrorMessage error={error} onRetry={reload} />
      {!loading && data && data.results.length === 0 && (
        <EmptyState text="Никого не нашли. Попробуйте ослабить фильтры." icon="🔍">
          <button type="button" className="btn btn-light" onClick={reset}>Сбросить фильтры</button>
        </EmptyState>
      )}
      <div className="grid">
        {!loading && data?.results.map((s) => (
          <article key={s.id} className="card student-card">
            <div className="person">
              <Avatar name={s.full_name} size="lg" />
              <div className="person-body">
                <h2 className="person-name" style={{ margin: 0 }}>{s.full_name}</h2>
                <div className="person-sub">@{s.username}{s.id === user.id && " · это вы"}</div>
              </div>
            </div>
            <div><span className="tag">{s.specialty || "Специальность не указана"}</span></div>
            <p className="student-meta">
              {[s.school, s.university?.name, GENDERS[s.gender]].filter(Boolean).join(" · ")}
            </p>
            {s.bio && <p className="student-bio">{s.bio}</p>}
            {s.id !== user.id && openTeams.length > 0 && <InviteBox student={s} teams={openTeams} />}
          </article>
        ))}
      </div>
      {data && <Pagination count={data.count} page={Number(q.page)} onChange={(p) => setQ({ page: String(p) })} />}
    </section>
  );
}
