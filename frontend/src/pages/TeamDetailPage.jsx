import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import FormField from "../components/FormField";
import { ErrorMessage, Loading, SuccessMessage } from "../components/StateViews";
import { useAuth } from "../context/AuthContext";
import useFetch from "../hooks/useFetch";

export default function TeamDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: team, loading, error, reload } = useFetch(`/teams/${id}/`);
  const [message, setMessage] = useState("");
  const [invitee, setInvitee] = useState("");
  const [actionError, setActionError] = useState(null);
  const [success, setSuccess] = useState("");

  if (loading) return <Loading />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  const isOwner = team.owner.id === user.id;

  const run = async (fn, okText) => {
    setActionError(null);
    setSuccess("");
    try {
      await fn();
      setSuccess(okText);
      await reload();
    } catch (err) {
      setActionError(err);
    }
  };

  const onJoin = (e) => {
    e.preventDefault();
    if (!window.confirm(`Отправить заявку в команду «${team.name}»?`)) return;
    run(() => api.post(`/teams/${id}/join/`, { message }), "Заявка отправлена. Создатель команды получит её во «Входящих».");
  };

  const onInvite = (e) => {
    e.preventDefault();
    if (!invitee.trim()) {
      setActionError(new Error("Введите логин студента."));
      return;
    }
    run(() => api.post(`/teams/${id}/invite/`, { username: invitee.trim() }), `Приглашение отправлено: ${invitee}`);
    setInvitee("");
  };

  const onDelete = async () => {
    if (!window.confirm("Удалить команду? Это действие нельзя отменить.")) return;
    try {
      await api.delete(`/teams/${id}/`);
      navigate("/teams");
    } catch (err) {
      setActionError(err);
    }
  };

  return (
    <section>
      <div className="card team-head">
        {team.avatar ? (
          <img className="avatar avatar-lg" src={team.avatar} alt={`Аватарка команды ${team.name}`} />
        ) : (
          <div className="avatar avatar-lg avatar-placeholder" aria-hidden="true">{team.name[0]}</div>
        )}
        <div>
          <h1>{team.name}</h1>
          <p className="muted">
            Участников: {team.members_count} из {team.max_members} · {team.is_open ? "набор открыт" : "набор закрыт"}
          </p>
        </div>
      </div>

      <SuccessMessage text={success} />
      <ErrorMessage error={actionError} />

      <div className="card">
        <h2>Тема проекта</h2>
        <p>{team.project_topic || "—"}</p>
        <h2>Описание</h2>
        <p className="pre">{team.description || "—"}</p>
        <h2>Требования для вступления</h2>
        <p className="pre">{team.requirements || "—"}</p>
        {team.is_member && team.chat_link && (
          <p>
            <strong>Чат команды: </strong>
            <a href={team.chat_link} target="_blank" rel="noreferrer">{team.chat_link}</a>
          </p>
        )}
      </div>

      <div className="card">
        <h2>Участники</h2>
        <ul>
          {team.members.map((m) => (
            <li key={m.id}>
              {m.user.full_name} {m.role === "owner" && <span className="badge">создатель</span>}
            </li>
          ))}
        </ul>
      </div>

      {isOwner && (
        <div className="card">
          <h2>Управление</h2>
          <form onSubmit={onInvite} className="inline-form">
            <FormField label="Пригласить студента по логину" name="invitee" value={invitee}
              onChange={(e) => setInvitee(e.target.value)} />
            <button className="btn" type="submit">Пригласить</button>
          </form>
          <div className="actions">
            <Link className="btn btn-light" to={`/teams/${id}/edit`}>Редактировать</Link>
            <button type="button" className="btn btn-danger" onClick={onDelete}>Удалить команду</button>
          </div>
        </div>
      )}

      {!team.is_member && team.is_open && user.role === "student" && (
        <form className="card" onSubmit={onJoin}>
          <h2>Подать заявку</h2>
          <FormField label="Сообщение команде (необязательно)" name="message" as="textarea" value={message}
            onChange={(e) => setMessage(e.target.value)} maxLength={1000} />
          <button className="btn" type="submit">Подать заявку</button>
        </form>
      )}
    </section>
  );
}
