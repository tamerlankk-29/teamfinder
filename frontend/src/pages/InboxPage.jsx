import { Link } from "react-router-dom";
import { api } from "../api/client";
import Avatar from "../components/Avatar";
import DecisionButtons from "../components/DecisionButtons";
import { EmptyState, ErrorMessage, Loading } from "../components/StateViews";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import useFetch from "../hooks/useFetch";

const pendingOf = (data) => (data?.results || []).filter((x) => x.status === "pending").length;

function Block({ id, title, hint, fetchState, render, emptyText, highlight }) {
  const { data, loading, error, reload } = fetchState;
  const pending = pendingOf(data);
  return (
    <section className="card" id={id} aria-labelledby={`${id}-title`}>
      <div className="section-title" style={{ marginTop: 0 }}>
        <h2 id={`${id}-title`}>{title}</h2>
        {highlight && pending > 0 && <span className="count count-hot" aria-label={`ждут решения: ${pending}`}>{pending}</span>}
      </div>
      {hint && <p className="muted">{hint}</p>}
      {loading && <Loading />}
      <ErrorMessage error={error} onRetry={reload} />
      {data && data.results.length === 0 && <EmptyState text={emptyText} icon="📭" />}
      {data && data.results.length > 0 && (
        <ul className="list">{data.results.map((item) => <li key={item.id}>{render(item, reload)}</li>)}</ul>
      )}
    </section>
  );
}

function Item({ name, title, badge, text, children }) {
  return (
    <div className="item">
      <Avatar name={name} />
      <div className="item-body">
        <div className="item-title">{title} {badge}</div>
        {text && <p className="item-text">{text}</p>}
        {children}
      </div>
    </div>
  );
}

export default function InboxPage() {
  const { user } = useAuth();
  const isTeacher = user.role === "teacher";
  const applications = useFetch("/applications/");
  const incomingJoin = useFetch(isTeacher ? null : "/join-requests/?box=incoming");
  const outgoingJoin = useFetch(isTeacher ? null : "/join-requests/?box=outgoing");
  const invitations = useFetch(isTeacher ? null : "/invitations/?box=incoming");
  const sentInvites = useFetch(isTeacher ? null : "/invitations/?box=outgoing");

  const decide = (path) => async (status, reload) => {
    await api.patch(path, { status });
    await reload();
  };

  const waiting = isTeacher
    ? pendingOf(applications.data)
    : pendingOf(incomingJoin.data) + pendingOf(invitations.data);

  return (
    <div className="stack">
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1>Заявки и приглашения</h1>
          <p>{waiting > 0 ? `Ждут вашего решения: ${waiting}` : "Всё разобрано — новых решений не требуется."}</p>
        </div>
      </div>

      {!isTeacher && (
        <>
          <Block
            id="invites"
            title="Приглашения в команды"
            hint="Вас позвали в команду. Примите приглашение, чтобы сразу стать участником."
            fetchState={invitations}
            highlight
            emptyText="Приглашений нет."
            render={(i, reload) => (
              <Item name={i.team_name} title={<Link to={`/teams/${i.team}`}><strong>{i.team_name}</strong></Link>}
                badge={<StatusBadge status={i.status} />} text={`Пригласил(а) ${i.invited_by.full_name}`}>
                {i.status === "pending" && <DecisionButtons onDecide={(s) => decide(`/invitations/${i.id}/`)(s, reload)} />}
              </Item>
            )}
          />
          <Block
            id="incoming"
            title="Заявки на вступление в мои команды"
            hint="Студенты хотят в вашу команду. После принятия студент сразу появится среди участников."
            fetchState={incomingJoin}
            highlight
            emptyText="Новых заявок нет."
            render={(r, reload) => (
              <Item name={r.user.full_name}
                title={<><strong>{r.user.full_name}</strong> → <Link to={`/teams/${r.team}`}>{r.team_name}</Link></>}
                badge={<StatusBadge status={r.status} />} text={r.message}>
                {r.status === "pending" && <DecisionButtons onDecide={(s) => decide(`/join-requests/${r.id}/`)(s, reload)} />}
              </Item>
            )}
          />
          <Block
            id="outgoing"
            title="Мои заявки на вступление"
            fetchState={outgoingJoin}
            emptyText="Вы ещё не подавали заявок."
            render={(r) => (
              <Item name={r.team_name} title={<Link to={`/teams/${r.team}`}>{r.team_name}</Link>}
                badge={<StatusBadge status={r.status} />} text={r.message} />
            )}
          />
          <Block
            id="sent"
            title="Отправленные приглашения"
            fetchState={sentInvites}
            emptyText="Вы ещё никого не приглашали."
            render={(i) => (
              <Item name={i.invited_user.full_name}
                title={<><strong>{i.invited_user.full_name}</strong> → <Link to={`/teams/${i.team}`}>{i.team_name}</Link></>}
                badge={<StatusBadge status={i.status} />} />
            )}
          />
        </>
      )}

      <Block
        id="applications"
        title={isTeacher ? "Входящие заявки от команд" : "Заявки преподавателям"}
        fetchState={applications}
        highlight={isTeacher}
        emptyText="Заявок нет."
        render={(a, reload) => (
          <Item name={a.team_name}
            title={<><strong>{a.team_name}</strong> → {a.teacher_name}</>}
            badge={<StatusBadge status={a.status} />}
            text={`Тема: ${a.topic_display}\n\n${a.letter}`}>
            {isTeacher && a.status === "pending" && (
              <DecisionButtons onDecide={(s) => decide(`/applications/${a.id}/`)(s, reload)} />
            )}
          </Item>
        )}
      />
    </div>
  );
}
