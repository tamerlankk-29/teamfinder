import { useEffect, useState } from "react";
import { api } from "../api/client";

/**
 * Сколько заявок и приглашений ждут решения текущего пользователя.
 * Пересчитывается при каждой смене страницы (deps), чтобы счётчик в меню был свежим.
 */
export default function usePendingCount(user, deps = []) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    const paths = user.role === "teacher"
      ? ["/applications/?status=pending"]
      : ["/join-requests/?box=incoming&status=pending", "/invitations/?box=incoming&status=pending"];
    Promise.all(paths.map((p) => api.get(p).catch(() => ({ count: 0 }))))
      .then((res) => !cancelled && setCount(res.reduce((sum, r) => sum + (r.count || 0), 0)));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, ...deps]);

  return count;
}
