import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import Avatar from "../components/Avatar";
import Capacity from "../components/Capacity";
import DecisionButtons from "../components/DecisionButtons";
import FormField from "../components/FormField";
import { EmptyState, ErrorMessage, Loading, SuccessMessage } from "../components/StateViews";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import useFetch from "../hooks/useFetch";

/** Блок «Ваш статус»: что текущий пользователь может сделать с этой командой. */
function StatusPanel({ icon, tone = "", title, children }) {
  return (
    <div className="card status-panel">
      <span className={`status-icon ${tone}`} aria-hidden="true">{icon}</span>
      <h2 style={{ margin: 0 }}>{title}</h2>
      {children}
    </div>
  );
}

export default function TeamDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isStudent = user.role === "student";

  const { data: team, loading, error, reload } = useFetch(`/teams/${id}/`);
  const isOwner = Boolean(team && team.owner.id === user.id);
  // Мои заявки (чтобы показать «заявка на рассмотрении» и не дать отправить повторно)
  const myRequests = useFetch(isStudent ? "/join-requests/?box=outgoing&status=pending&page_size=50" : null);
  // Для создателя: заявки в эту команду и отправленные приглашения
  const incoming = useFetch(isOwner ? "/join-requests/?box=incoming&status=pending&page_size=50" : null);
  const invitations = useFetch(isOwner ? "/invitations/?box=outgoing&page_size=50" : null);

  const [message, setMessage] = useState("");
  const [invitee, setInvitee] = useState("");
  const [actionError, setActionError] = useState(null);
  const [success, setSuccess] = useState("");

  if (loading) return <Loading />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  const teamId = team.id;
  const myPending = myRequests.data?.results.find((r) => r.team === teamId);
  const teamRequests = (incoming.data?.results || []).filter((r) => r.team === teamId);
  const teamInvites = (invitations.data?.results || []).filter((i) => i.team === teamId);
  const isFull = team.members_count >= team.max_members;

  const reloadAll = async () => {
    await Promise.all([reload(), myRequests.reload(), incoming.reload(), invitations.reload()]);
  };

  const run = async (fn, okText) => {
    setActionError(null);
    setSuccess("");
    try {
      await fn();
      setSuccess(okText);
      await reloadAll();
      return true;
    } catch (err) {
      setActionError(err);
      return false;
    }
  };

  const onJoin = async (e) => {
    e.preventDefault();
    const ok = await run(() => api.post(`/teams/${id}/join/`, { message }),
      "Заявка отправлена. Создатель команды получит её во «Входящих».");
    if (ok) setMessage("");
  };

  const onInvite = async (e) => {
    e.preventDefault();
    const username = invitee.trim().replace(/^@/, "");
    if (!username) {
      setActionError(new Error("Введите логин студента."));
      return;
    }
    const ok = await run(() => api.post(`/teams/${id}/invite/`, { username }), `Приглашение отправлено: @${username}`);
    if (ok) setInvitee("");
  };

  const onDecide = (requestId) => (status) =>
    run(() => api.patch(`/join-requests/${requestId}/`, { status }),
      status === "accepted" ? "Заявка принята, студент добавлен в команду." : "Заявка отклонена.");

  const onRemove = (member) => {
    if (!window.confirm(`Исключить ${member.user.full_name} из команды?`)) return;
    run(() => api.post(`/teams/${id}/remove-member/`, { user: member.user.id }), `${member.user.full_name} исключён(а) из команды.`);
  };

  const onLeave = () => {
    if (!window.confirm(`Выйти из команды «${team.name}»?`)) return;
    run(() => api.post(`/teams/${id}/leave/`), "Вы вышли из команды.");
  };

  const onToggleOpen = () =>
    run(() => api.patch(`/teams/${id}/`, { is_open: !team.is_open }),
      team.is_open ? "Набор закрыт. Новые заявки не принимаются." : "Набор снова открыт.");

  const onDelete = async () => {
    if (!window.confirm("Удалить команду? Это действие нельзя отменить.")) return;
    try {
      await api.delete(`/teams/${id}/`);
      navigate("/teams");
    } catch (err) {
      setActionError(err);
    }
  };

  const chat = team.is_member && team.chat_link && (
    <a className="chat-link" href={team.chat_link} target="_blank" rel="noreferrer">💬 Чат команды</a>
  );

  // Правая колонка: положение пользователя относительно команды
  let panel;
  if (isOwner) {
    panel = (
      <StatusPanel icon="★" tone="status-icon-ok" title="Вы создатель команды">
        <p className="muted">Принимайте заявки, приглашайте студентов и управляйте набором.</p>
        {chat}
        <div className="actions">
          <Link className="btn btn-light btn-sm" to={`/teams/${id}/edit`}>Редактировать</Link>
          <button type="button" className="btn btn-light btn-sm" onClick={onToggleOpen}>
            {team.is_open ? "Закрыть набор" : "Открыть набор"}
          </button>
        </div>
        <button type="button" className="btn btn-danger-light btn-sm" onClick={onDelete}>Удалить команду</button>
      </StatusPanel>
    );
  } else if (team.is_member) {
    panel = (
      <StatusPanel icon="✓" tone="status-icon-ok" title="Вы участник команды">
        <p className="muted">Общайтесь с командой в чате. Ссылку видят только участники.</p>
        {chat || <p className="muted">Создатель пока не добавил ссылку на чат.</p>}
        <button type="button" className="btn btn-danger-light btn-sm" onClick={onLeave}>Выйти из команды</button>
      </StatusPanel>
    );
  } else if (!isStudent) {
    panel = (
      <StatusPanel icon="i" title="Просмотр команды">
        <p className="muted">Преподаватели не вступают в команды. Команда может отправить вам заявку на тему.</p>
      </StatusPanel>
    );
  } else if (myPending) {
    panel = (
      <StatusPanel icon="⏳" tone="status-icon-wait" title="Ваша заявка на рассмотрении">
        <p className="muted">Создатель команды решит, принять ли вас. Ответ появится здесь и в разделе «Заявки».</p>
        <StatusBadge status="pending" />
      </StatusPanel>
    );
  } else if (!team.is_open) {
    panel = (
      <StatusPanel icon="🔒" title="Набор закрыт">
        <p className="muted">Команда сейчас не принимает заявки. Посмотрите <Link to="/teams?is_open=true">команды с открытым набором</Link>.</p>
      </StatusPanel>
    );
  } else if (isFull) {
    panel = (
      <StatusPanel icon="👥" title="Свободных мест нет">
        <p className="muted">Команда уже собрана. Посмотрите <Link to="/teams?has_places=true">команды со свободными местами</Link>.</p>
      </StatusPanel>
    );
  } else {
    panel = (
      <form className="card status-panel" onSubmit={onJoin}>
        <h2 style={{ margin: 0 }}>Подать заявку</h2>
        <p className="muted">Расскажите, чем вы можете помочь команде. Создатель увидит заявку во «Входящих».</p>
        <FormField label="Сообщение команде (необязательно)" name="message" as="textarea" value={message}
          onChange={(e) => setMessage(e.target.value)} maxLength={1000} placeholder="Например: делаю бэкенд на Django, есть опыт с PostgreSQL" />
        <button className="btn btn-block" type="submit">Подать заявку</button>
      </form>
    );
  }

  return (
    <section className="stack">
      <p className="muted" style={{ margin: 0 }}><Link to="/teams">← Все команды</Link></p>

      <div className="card hero">
        <Avatar name={team.name} src={team.avatar} alt={`Аватарка команды ${team.name}`} size="xl" />
        <div className="hero-body">
          <h1>{team.name}</h1>
          <div className="hero-meta">
            <span>Участников: {team.members_count} из {team.max_members} · {team.is_open ? "набор открыт" : "набор закрыт"}</span>
            <span className="badge badge-plain">создатель {team.owner.full_name}</span>
          </div>
          <div style={{ maxWidth: 360, marginTop: 10 }}>
            <Capacity count={team.members_count} max={team.max_members} />
          </div>
        </div>
      </div>

      <SuccessMessage text={success} />
      <ErrorMessage error={actionError} />

      <div className="layout-2">
        <div className="stack">
          <div className="card">
            <div className="info-block">
              <h2>Тема проекта</h2>
              <p>{team.project_topic || "Тема пока не выбрана"}</p>
            </div>
            <div className="info-block">
              <h2>Описание</h2>
              <p className="pre">{team.description || "Описания пока нет."}</p>
            </div>
            <div className="info-block">
              <h2>Кого ищем</h2>
              <p className="pre">{team.requirements || "Требования не указаны."}</p>
            </div>
          </div>

          <div className="card">
            <h2>Участники</h2>
            <ul className="list">
              {team.members.map((m) => (
                <li key={m.id} className="person">
                  <Avatar name={m.user.full_name} />
                  <div className="person-body">
                    <div className="person-name">{m.user.full_name}</div>
                    <div className="person-sub">@{m.user.username}</div>
                  </div>
                  {m.role === "owner" && <span className="badge badge-primary">создатель</span>}
                  {isOwner && m.role !== "owner" && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => onRemove(m)}>Исключить</button>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {isOwner && (
            <div className="card">
              <h2>Заявки в команду {teamRequests.length > 0 && <span className="count count-hot">{teamRequests.length}</span>}</h2>
              {teamRequests.length === 0 ? (
                <p className="muted">Новых заявок нет. Пригласите студентов сами — ниже или на странице «Найти тиммейта».</p>
              ) : (
                <ul className="list">
                  {teamRequests.map((r) => (
                    <li key={r.id} className="item">
                      <Avatar name={r.user.full_name} />
                      <div className="item-body">
                        <div className="person-name">{r.user.full_name} <span className="person-sub">@{r.user.username}</span></div>
                        {r.message && <p className="item-text">{r.message}</p>}
                        <DecisionButtons onDecide={onDecide(r.id)} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {isOwner && (
            <div className="card">
              <h2>Пригласить студента</h2>
              <form onSubmit={onInvite} className="inline-form">
                <FormField label="Логин студента" name="invitee" value={invitee} placeholder="например, dias"
                  onChange={(e) => setInvitee(e.target.value)} />
                <button className="btn" type="submit" disabled={isFull}>Пригласить</button>
              </form>
              <p className="field-hint">
                {isFull ? "В команде нет свободных мест." : <>Не знаете логин? <Link to="/students">Найдите тиммейта по фильтрам</Link>.</>}
              </p>
              {teamInvites.length > 0 && (
                <>
                  <h3 style={{ marginTop: 16 }}>Отправленные приглашения</h3>
                  <ul className="list">
                    {teamInvites.map((i) => (
                      <li key={i.id} className="person">
                        <Avatar name={i.invited_user.full_name} size="sm" />
                        <div className="person-body">{i.invited_user.full_name}</div>
                        <StatusBadge status={i.status} />
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>

        <aside className="stack">
          {panel}
          {!isOwner && team.members.length === 0 && <EmptyState text="В команде пока никого нет." />}
        </aside>
      </div>
    </section>
  );
}
