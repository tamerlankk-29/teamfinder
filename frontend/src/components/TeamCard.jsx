import { Link } from "react-router-dom";
import Avatar, { AvatarStack } from "./Avatar";
import Capacity from "./Capacity";
import { OpenBadge } from "./StatusBadge";

/** Карточка команды в списке. Вся карточка кликабельна через ссылку в названии. */
export default function TeamCard({ team }) {
  return (
    <article className="card team-card">
      <div className="team-card-head">
        <Avatar name={team.name} src={team.avatar} alt={`Аватарка команды ${team.name}`} size="lg" />
        <div>
          <h3>
            <Link to={`/teams/${team.id}`}>{team.name}</Link>
          </h3>
          <p className="muted" style={{ margin: 0 }}>создатель {team.owner.full_name}</p>
        </div>
      </div>
      <div className="badges">
        <OpenBadge isOpen={team.is_open} />
        {team.is_member && <span className="badge badge-primary">Моя команда</span>}
      </div>
      <p className="team-card-topic">{team.project_topic || "Тема пока не выбрана"}</p>
      {team.description && <p className="team-card-desc">{team.description}</p>}
      <div className="team-card-foot">
        <AvatarStack people={team.members.map((m) => m.user)} />
        <Capacity count={team.members_count} max={team.max_members} />
      </div>
    </article>
  );
}
