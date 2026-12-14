// Заполненность команды: тонкая полоска и подпись «2 из 5 · свободно 3».
export default function Capacity({ count, max }) {
  const percent = Math.min(100, Math.round((count / max) * 100));
  const full = count >= max;
  return (
    <div className="capacity">
      <div className="capacity-bar" role="progressbar" aria-label="Заполненность команды"
        aria-valuemin={0} aria-valuemax={max} aria-valuenow={count}>
        <span className={full ? "is-full" : ""} style={{ width: `${percent}%` }} />
      </div>
      <span>{count} из {max} · {full ? "мест нет" : `свободно ${max - count}`}</span>
    </div>
  );
}
