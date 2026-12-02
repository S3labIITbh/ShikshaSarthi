// fetch() for the ported Counselling-Tutor pages: prefixes the Counselling-Tutor API
// mount (/api/counselling/ct) and sends the ShikshaSarthi login token, which the
// backend uses to identify the teacher/student (the standalone app used cookies).
const API_BASE = import.meta.env.VITE_API_URL || "";

export function ctFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers || {});
  const token = localStorage.getItem("authToken");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  return fetch(`${API_BASE}/api/counselling/ct${path}`, { ...init, headers });
}
