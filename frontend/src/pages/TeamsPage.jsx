import { Link } from "react-router-dom";
import { EmptyState, ErrorMessage, Loading } from "../components/StateViews";
import TeamCard from "../components/TeamCard";
import useFetch from "../hooks/useFetch";

export default function TeamsPage() {
  const { data, loading, error, reload } = useFetch("/teams/");

  return (
    <section>
      <div className="page-head">
        <h1>Команды</h1>
        <Link className="btn" to="/teams/new">+ Создать команду</Link>
      </div>
      {loading && <Loading />}
      <ErrorMessage error={error} onRetry={reload} />
      {data && data.results.length === 0 && <EmptyState text="Команд пока нет. Создайте первую!" />}
      {data && data.results.map((team) => <TeamCard key={team.id} team={team} />)}
    </section>
  );
}
