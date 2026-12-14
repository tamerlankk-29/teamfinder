import { Link } from "react-router-dom";
import Capacity from "./Capacity";

/** Карточка команды в списке. Вся карточка кликабельна через ссылку в названии. */
export default function TeamCard({ team }) {
  return (
    <article className="card team-card">
      <div className="team-card-head">
        <div>
          <h3>
            <Link to={`/teams/${team.id}`}>{team.name}</Link>
          </h3>
          <p className="muted" style={{ margin: 0 }}>{team.owner.full_name}</p>
        </div>
        <div className="badges">
          {team.is_member && <span className="badge badge-primary">Моя команда</span>}
          {!team.is_open && <span className="badge badge-closed">Набор закрыт</span>}
        </div>
      </div>
      <p className="team-card-topic">{team.project_topic || "Тема пока не выбрана"}</p>
      {team.description && <p className="team-card-desc">{team.description}</p>}
      <div className="team-card-foot">
        <Capacity count={team.members_count} max={team.max_members} />
      </div>
    </article>
  );
}
