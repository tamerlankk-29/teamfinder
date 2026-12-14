const LABELS = { pending: "На рассмотрении", accepted: "Принята", rejected: "Отклонена" };

export default function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{LABELS[status] || status}</span>;
}

/** Метка «Набор открыт / закрыт» для команды. */
export function OpenBadge({ isOpen }) {
  return isOpen
    ? <span className="badge badge-open">Набор открыт</span>
    : <span className="badge badge-closed">Набор закрыт</span>;
}
