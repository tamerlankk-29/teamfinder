import { API_URL, TOKEN_KEY } from "../config";

/** Ошибка API с понятным пользователю сообщением и деталями по полям формы. */
export class ApiError extends Error {
  constructor(message, status, details = {}) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const tokens = {
  get: () => JSON.parse(localStorage.getItem(TOKEN_KEY) || "null"),
  set: (t) => localStorage.setItem(TOKEN_KEY, JSON.stringify(t)),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function refreshAccess() {
  const t = tokens.get();
  if (!t?.refresh) return false;
  const res = await fetch(`${API_URL}/auth/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh: t.refresh }),
  });
  if (!res.ok) {
    tokens.clear();
    return false;
  }
  const data = await res.json();
  tokens.set({ ...t, access: data.access });
  return true;
}

/**
 * Единая функция запросов к бэкенду.
 * request("/teams/", { method: "POST", body: {...} })
 * Для загрузки файлов передайте FormData в body.
 */
export async function request(path, { method = "GET", body, retry = true } = {}) {
  const headers = {};
  const t = tokens.get();
  if (t?.access) headers.Authorization = `Bearer ${t.access}`;
  const isForm = body instanceof FormData;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError("Сервер недоступен. Проверьте, что бэкенд запущен.", 0);
  }

  if (res.status === 401 && retry && (await refreshAccess())) {
    return request(path, { method, body, retry: false });
  }
  if (res.status === 204) return null;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = data?.error;
    throw new ApiError(err?.message || `Ошибка ${res.status}`, res.status, err?.details || {});
  }
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: "POST", body }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
  delete: (path) => request(path, { method: "DELETE" }),
};
