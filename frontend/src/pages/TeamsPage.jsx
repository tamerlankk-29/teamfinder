import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Pagination from "../components/Pagination";
import { EmptyState, ErrorMessage, Loading } from "../components/StateViews";
import TeamCard from "../components/TeamCard";
import useFetch from "../hooks/useFetch";
import useQueryParams from "../hooks/useQueryParams";

const DEFAULTS = { search: "", is_open: "", has_places: "", mine: "", ordering: "-created_at", page: "1" };

export default function TeamsPage() {
  const [q, setQ, apiQuery] = useQueryParams(DEFAULTS);
  const { data, loading, error, reload } = useFetch(`/teams/?${apiQuery}`);
  const [search, setSearch] = useState(q.search);

  useEffect(() => setSearch(q.search), [q.search]);

  const onSearch = (e) => {
    e.preventDefault();
    setQ({ search: search.trim() });
  };

  const toggle = (key) => setQ({ [key]: q[key] === "true" ? "" : "true" });
  const noFilters = !q.is_open && !q.has_places && !q.mine && !q.search;
  const resetFilters = () => setQ({ search: "", is_open: "", has_places: "", mine: "" });

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Найти команду</h1>
          <p>Выберите команду по теме и подайте заявку. Создатель ответит во «Входящих».</p>
        </div>
        <Link className="btn" to="/teams/new">+ Создать команду</Link>
      </div>

      <div className="toolbar">
        <form className="searchbar" onSubmit={onSearch} role="search">
          <div className="field">
            <label htmlFor="team-search">Поиск по названию, теме, описанию</label>
            <input id="team-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="например, AI или маркетплейс" />
          </div>
          <button className="btn" type="submit">Найти</button>
        </form>
        <div className="chips" role="group" aria-label="Быстрые фильтры">
          <button type="button" className="chip" aria-pressed={!q.is_open && !q.has_places && !q.mine} onClick={() => setQ({ is_open: "", has_places: "", mine: "" })}>Все</button>
          <button type="button" className="chip" aria-pressed={q.is_open === "true"} onClick={() => toggle("is_open")}>Набор открыт</button>
          <button type="button" className="chip" aria-pressed={q.has_places === "true"} onClick={() => toggle("has_places")}>Есть свободные места</button>
          <button type="button" className="chip" aria-pressed={q.mine === "true"} onClick={() => toggle("mine")}>Мои команды</button>
        </div>
      </div>

      <div className="results-meta">
        <span aria-live="polite">{data ? `Найдено команд: ${data.count}` : " "}</span>
        <label htmlFor="team-order">
          Сортировка
          <select id="team-order" value={q.ordering} onChange={(e) => setQ({ ordering: e.target.value })}>
            <option value="-created_at">Сначала новые</option>
            <option value="created_at">Сначала старые</option>
            <option value="name">По названию</option>
            <option value="-members_count">Больше участников</option>
          </select>
        </label>
      </div>

      {loading && <Loading />}
      <ErrorMessage error={error} onRetry={reload} />
      {!loading && data && data.results.length === 0 && (
        <EmptyState text={noFilters ? "Команд пока нет. Создайте первую!" : "По вашему запросу команд не найдено."} icon="🔍">
          {noFilters ? (
            <Link className="btn" to="/teams/new">Создать команду</Link>
          ) : (
            <button type="button" className="btn btn-light" onClick={resetFilters}>Сбросить фильтры</button>
          )}
        </EmptyState>
      )}
      {!loading && data && (
        <div className="grid">
          {data.results.map((team) => <TeamCard key={team.id} team={team} />)}
        </div>
      )}
      {data && <Pagination count={data.count} page={Number(q.page)} onChange={(p) => setQ({ page: String(p) })} />}
    </section>
  );
}
