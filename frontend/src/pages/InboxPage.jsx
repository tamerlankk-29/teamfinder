import { api } from "../api/client";
import DecisionButtons from "../components/DecisionButtons";
import { EmptyState, ErrorMessage, Loading } from "../components/StateViews";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import useFetch from "../hooks/useFetch";

function Block({ title, fetchState, render, emptyText }) {
  const { data, loading, error, reload } = fetchState;
  return (
    <section className="card">
      <h2>{title}</h2>
      {loading && <Loading />}
      <ErrorMessage error={error} onRetry={reload} />
      {data && data.results.length === 0 && <EmptyState text={emptyText} />}
      {data && <ul className="list">{data.results.map((item) => <li key={item.id}>{render(item, reload)}</li>)}</ul>}
    </section>
  );
}

export default function InboxPage() {
  const { user } = useAuth();
  const isTeacher = user.role === "teacher";
  const applications = useFetch("/applications/");
  const incomingJoin = useFetch(isTeacher ? null : "/join-requests/?box=incoming");
  const outgoingJoin = useFetch(isTeacher ? null : "/join-requests/?box=outgoing");
  const invitations = useFetch(isTeacher ? null : "/invitations/?box=incoming");

  const decide = (path) => async (status, reload) => {
    await api.patch(path, { status });
    await reload();
  };

  return (
    <div>
      <h1>Заявки и приглашения</h1>

      <Block
        title={isTeacher ? "Входящие заявки от команд" : "Заявки преподавателям"}
        fetchState={applications}
        emptyText="Заявок нет."
        render={(a, reload) => (
          <div>
            <strong>{a.team_name}</strong> → {a.teacher_name} · тема: {a.topic_display} <StatusBadge status={a.status} />
            <p className="pre">{a.letter}</p>
            {isTeacher && a.status === "pending" && (
              <DecisionButtons onDecide={(s) => decide(`/applications/${a.id}/`)(s, reload)} />
            )}
          </div>
        )}
      />

      {!isTeacher && (
        <>
          <Block
            title="Приглашения в команды"
            fetchState={invitations}
            emptyText="Приглашений нет."
            render={(i, reload) => (
              <div>
                <strong>{i.team_name}</strong> · пригласил {i.invited_by.full_name} <StatusBadge status={i.status} />
                {i.status === "pending" && <DecisionButtons onDecide={(s) => decide(`/invitations/${i.id}/`)(s, reload)} />}
              </div>
            )}
          />
          <Block
            title="Заявки на вступление в мои команды"
            fetchState={incomingJoin}
            emptyText="Новых заявок нет."
            render={(r, reload) => (
              <div>
                <strong>{r.user.full_name}</strong> → {r.team_name} <StatusBadge status={r.status} />
                {r.message && <p className="pre">{r.message}</p>}
                {r.status === "pending" && <DecisionButtons onDecide={(s) => decide(`/join-requests/${r.id}/`)(s, reload)} />}
              </div>
            )}
          />
          <Block
            title="Мои заявки на вступление"
            fetchState={outgoingJoin}
            emptyText="Вы ещё не подавали заявок."
            render={(r) => (
              <div>
                {r.team_name} <StatusBadge status={r.status} />
              </div>
            )}
          />
        </>
      )}
    </div>
  );
}
