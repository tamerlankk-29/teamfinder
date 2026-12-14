import { useState } from "react";

/** Кнопки «Принять / Отклонить» для заявок и приглашений. */
export default function DecisionButtons({ onDecide }) {
  const [busy, setBusy] = useState(false);
  const decide = async (status) => {
    setBusy(true);
    try {
      await onDecide(status);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="actions">
      <button type="button" className="btn btn-sm" disabled={busy} onClick={() => decide("accepted")}>Принять</button>
      <button type="button" className="btn btn-light btn-sm" disabled={busy} onClick={() => decide("rejected")}>Отклонить</button>
    </div>
  );
}
