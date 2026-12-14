// Аватарка: картинка, если она есть, иначе кружок с инициалами.
// Три спокойных тона палитры; тон зависит от имени, поэтому у человека он всегда одинаковый.
const COLORS = ["#eecac1", "#dbe5d1", "#f2dcc2"];

export function initials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "?";
}

function colorFor(name = "") {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}

export default function Avatar({ name = "", src, alt, size = "md", rounded = true }) {
  const cls = `avatar ${size !== "md" ? `avatar-${size}` : ""}`;
  if (src) return <img className={cls} src={src} alt={alt || name} />;
  return (
    <span className={cls} style={{ background: colorFor(name), borderRadius: rounded ? undefined : 12 }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

/** Несколько аватарок внахлёст: участники команды. */
export function AvatarStack({ people = [], max = 4 }) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <div className="avatar-stack" aria-label={`Участники: ${people.map((p) => p.full_name).join(", ")}`}>
      {shown.map((p) => <Avatar key={p.id} name={p.full_name} size="sm" />)}
      {rest > 0 && <span className="avatar avatar-sm avatar-more" aria-hidden="true">+{rest}</span>}
    </div>
  );
}
