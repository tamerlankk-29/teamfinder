import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Pagination from "../components/Pagination";
import { EmptyState, ErrorMessage, Loading } from "../components/StateViews";
import TeamCard from "../components/TeamCard";
import useFetch from "../hooks/useFetch";
import useQueryParams from "../hooks/useQueryParams";

export default function TeamsPage() {
  const [q, setQ, apiQuery] = useQueryParams({ search: "", is_open: "", has_places: "", ordering: "-created_at", page: "1" });
  const { data, loading, error, reload } = useFetch(`/teams/?${apiQuery}`);
  const [search, setSearch] = useState(q.search);

  useEffect(() => setSearch(q.search), [q.search]);

  const onSearch = (e) => {
    e.preventDefault();
    setQ({ search: search.trim() });
  };

  return (
    <section>
      <div className="page-head">
        <h1>Найти команду</h1>
        <Link className="btn" to="/teams/new">+ Создать команду</Link>
      </div>

      <form className="card filters" onSubmit={onSearch} role="search">
        <div className="field">
          <label htmlFor="team-search">Поиск по названию, теме, описанию</label>
          <input id="team-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="например, AI" />
        </div>
        <div className="field">
          <label htmlFor="team-open">Набор</label>
          <select id="team-open" value={q.is_open} onChange={(e) => setQ({ is_open: e.target.value })}>
            <option value="">Все</option>
            <option value="true">Открыт</option>
            <option value="false">Закрыт</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="team-places">Места</label>
          <select id="team-places" value={q.has_places} onChange={(e) => setQ({ has_places: e.target.value })}>
            <option value="">Неважно</option>
            <option value="true">Есть свободные</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="team-order">Сортировка</label>
          <select id="team-order" value={q.ordering} onChange={(e) => setQ({ ordering: e.target.value })}>
            <option value="-created_at">Сначала новые</option>
            <option value="created_at">Сначала старые</option>
            <option value="name">По названию</option>
            <option value="-members_count">Больше участников</option>
          </select>
        </div>
        <button className="btn" type="submit">Найти</button>
      </form>

      {loading && <Loading />}
      <ErrorMessage error={error} onRetry={reload} />
      {!loading && data && data.results.length === 0 && (
        <EmptyState text="По вашему запросу команд не найдено.">
          <button type="button" className="btn btn-light" onClick={() => setQ({ search: "", is_open: "", has_places: "" })}>
            Сбросить фильтры
          </button>
        </EmptyState>
      )}
      {!loading && data?.results.map((team) => <TeamCard key={team.id} team={team} />)}
      {data && <Pagination count={data.count} page={Number(q.page)} onChange={(p) => setQ({ page: String(p) })} />}
    </section>
  );
}
