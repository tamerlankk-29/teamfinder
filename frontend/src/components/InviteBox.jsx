import { useState } from "react";
import { api } from "../api/client";

/** Кнопка «Пригласить в команду» на карточке студента: выбор своей команды и отправка приглашения. */
export default function InviteBox({ student, teams }) {
  const [open, setOpen] = useState(false);
  const [teamId, setTeamId] = useState(teams[0]?.id || "");
  const [status, setStatus] = useState(null); // {ok: bool, text: string}
  const [busy, setBusy] = useState(false);

  const available = teams.filter((t) => !t.members.some((m) => m.user.id === student.id));

  if (available.length === 0) {
    return <p className="muted invite-box">Уже в вашей команде</p>;
  }

  const send = async () => {
    setBusy(true);
    setStatus(null);
    try {
      await api.post(`/teams/${teamId || available[0].id}/invite/`, { username: student.username });
      setStatus({ ok: true, text: "Приглашение отправлено ✓" });
      setOpen(false);
    } catch (err) {
      setStatus({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const selectId = `invite-team-${student.id}`;
  return (
    <div className="invite-box">
      {status && <p className={status.ok ? "state state-success" : "state state-error"} role="status">{status.text}</p>}
      {open ? (
        <>
          <div className="field">
            <label htmlFor={selectId}>В какую команду</label>
            <select id={selectId} value={teamId} onChange={(e) => setTeamId(e.target.value)}>
              {available.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="actions">
            <button type="button" className="btn btn-sm" disabled={busy} onClick={send}>Отправить приглашение</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Отмена</button>
          </div>
        </>
      ) : (
        !status?.ok && (
          <button type="button" className="btn btn-light btn-sm btn-block"
            onClick={() => { setTeamId(available[0].id); setOpen(true); }}>
            Пригласить в команду
          </button>
        )
      )}
    </div>
  );
}
