import { Link } from "react-router-dom";

export default function TeamCard({ team }) {
  return (
    <article className="card team-card">
      {team.avatar ? (
        <img className="avatar" src={team.avatar} alt={`Аватарка команды ${team.name}`} />
      ) : (
        <div className="avatar avatar-placeholder" aria-hidden="true">{team.name[0]}</div>
      )}
      <div>
        <h2>
          <Link to={`/teams/${team.id}`}>{team.name}</Link>
        </h2>
        <p>{team.project_topic || "Тема пока не выбрана"}</p>
        <p className="muted">
          Участников: {team.members_count} из {team.max_members} · создатель {team.owner.full_name}
          {!team.is_open && " · набор закрыт"}
        </p>
      </div>
    </article>
  );
}
