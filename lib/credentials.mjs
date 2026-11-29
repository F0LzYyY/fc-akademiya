export const usernamePattern = /^[a-z0-9][a-z0-9._-]{2,47}$/;
export const legacyEmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeLogin(value) {
  return String(value || "").trim().toLowerCase();
}

export function isLogin(value) {
  return value.length <= 180 && (usernamePattern.test(value) || legacyEmailPattern.test(value));
}
