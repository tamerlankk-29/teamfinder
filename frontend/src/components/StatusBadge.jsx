const LABELS = { pending: "На рассмотрении", accepted: "Принята", rejected: "Отклонена" };

export default function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{LABELS[status] || status}</span>;
}
