const AUTH_COOKIE = process.env.NEXT_PUBLIC_AUTH_COOKIE_NAME ?? "token_access";
const MAX_AGE = 7 * 24 * 60 * 60;

export function setToken(token: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${AUTH_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${MAX_AGE}; SameSite=Lax`;
}

export function getToken(): string {
  if (typeof document === "undefined") return "";
  const hit = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${AUTH_COOKIE}=`));
  return hit ? decodeURIComponent(hit.slice(AUTH_COOKIE.length + 1)) : "";
}

export function clearToken() {
  if (typeof document === "undefined") return;
  document.cookie = `${AUTH_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}
