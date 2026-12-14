import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";

/**
 * Загружает данные с API и отдаёт {data, loading, error, reload}.
 * Если path = null, запрос не выполняется (например, когда данные не нужны этой роли).
 */
export default function useFetch(path) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(path));
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!path) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setData(await api.get(path));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}
