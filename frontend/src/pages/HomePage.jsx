import { Link } from "react-router-dom";
import { EmptyState, Notice } from "../components/StateViews";
import TeamCard from "../components/TeamCard";
import { useAuth } from "../context/AuthContext";
import useFetch from "../hooks/useFetch";

function Stat({ value, label, to, accent }) {
  return (
    <Link to={to} className={`card card-link stat ${accent ? "stat-accent" : ""}`}>
      <span className="stat-value">{value ?? "—"}</span>
      <span className="stat-label">{label}</span>
    </Link>
  );
}

function Action({ to, icon, title, text }) {
  return (
    <Link to={to} className="card card-link action-card">
      <span className="action-icon" aria-hidden="true">{icon}</span>
      <span>
        <h3>{title}</h3>
        <p>{text}</p>
      </span>
    </Link>
  );
}

/** Главная страница — личный кабинет: мои команды, что ждёт решения, быстрые действия. */
export default function HomePage() {
  const { user } = useAuth();
  const isTeacher = user.role === "teacher";
  const myTeams = useFetch(isTeacher ? null : "/teams/?mine=true&page_size=50");
  const joinReqs = useFetch(isTeacher ? null : "/join-requests/?box=incoming&status=pending");
  const invites = useFetch(isTeacher ? null : "/invitations/?box=incoming&status=pending");
  const applications = useFetch(isTeacher ? "/applications/?status=pending" : null);

  const waiting = isTeacher
    ? applications.data?.count || 0
    : (joinReqs.data?.count || 0) + (invites.data?.count || 0);

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Привет, {user.first_name || user.username}!</h1>
          <p>
            {isTeacher
              ? "Здесь собраны заявки команд на ваши темы."
              : "TeamFinder помогает собрать команду для дипломного проекта или хакатона."}
          </p>
        </div>
        {!isTeacher && <Link className="btn" to="/teams/new">+ Создать команду</Link>}
      </div>

      {waiting > 0 && (
        <Notice>
          <span>Ждут вашего решения: <strong>{waiting}</strong>.</span>
          <Link className="btn btn-sm" to="/inbox" style={{ marginLeft: "auto" }}>Открыть заявки</Link>
        </Notice>
      )}

      {isTeacher ? (
        <div className="grid-3">
          <Stat value={applications.data?.count} label="Новых заявок от команд" to="/inbox" accent />
          <Stat value={user.full_name} label="Мои темы и профиль" to={`/teachers/${user.id}`} />
          <Stat value="→" label="Все преподаватели" to="/teachers" />
        </div>
      ) : (
        <>
          <div className="grid-3">
            <Stat value={myTeams.data?.count} label="Мои команды" to="/teams?mine=true" />
            <Stat value={joinReqs.data?.count} label="Заявок в мои команды" to="/inbox" accent={joinReqs.data?.count > 0} />
            <Stat value={invites.data?.count} label="Приглашений мне" to="/inbox" accent={invites.data?.count > 0} />
          </div>

          <div className="section-title">
            <h2>Мои команды</h2>
            <Link to="/teams">Все команды →</Link>
          </div>
          {myTeams.data && myTeams.data.results.length === 0 ? (
            <EmptyState text="Вы пока не состоите ни в одной команде." icon="🌱">
              <div className="actions" style={{ justifyContent: "center" }}>
                <Link className="btn" to="/teams">Найти команду</Link>
                <Link className="btn btn-light" to="/teams/new">Создать свою</Link>
              </div>
            </EmptyState>
          ) : (
            <div className="grid">
              {myTeams.data?.results.map((t) => <TeamCard key={t.id} team={t} />)}
            </div>
          )}
        </>
      )}

      <div className="section-title">
        <h2>Что можно сделать</h2>
      </div>
      <div className="grid">
        <Action to="/teams" icon="⌕" title="Найти команду" text="Темы проектов, требования и свободные места." />
        {!isTeacher && <Action to="/teams/new" icon="+" title="Создать команду" text="Название, тема, ссылка на чат и приглашения." />}
        <Action to="/students" icon="☺" title="Найти тиммейта" text="Фильтры по специальности, школе, полу и вузу." />
        <Action to="/teachers" icon="✎" title="Темы преподавателей" text="Выберите тему и отправьте заявку с письмом." />
      </div>
    </section>
  );
}
