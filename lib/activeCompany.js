
const KEY = "smarterp_active_company";

export function setActiveCompany(company) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(company));
}

export function getActiveCompany() {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : null;
}

export function clearActiveCompany() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(KEY);
}
