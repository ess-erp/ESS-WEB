// Cookie-based authentication for every call to ESS-API.
//
// The login JWT is kept by the browser in an HttpOnly cookie set by the API (scripts cannot read it).
// installApiFetch() wraps window.fetch once, at startup, so every existing fetch() to the API:
//   - sends the cookie (credentials: "include"),
//   - adds X-Requested-With (the API rejects cookie-authenticated POST/PUT/PATCH/DELETE without it: CSRF check),
//   - adds the anti-CSRF token (X-XSRF-TOKEN) to every POST/PUT/PATCH/DELETE. The token comes from
//     GET auth/csrf-token (also stored by the API in the readable XSRF-TOKEN cookie), is fetched on app load and again
//     after login / logout (it is bound to the signed-in user), and is refreshed once when the API answers CSRF_INVALID,
//   - drops the leftover "Authorization: Bearer null" header from the old localStorage token code,
//   - ends the session when the API answers 401 (expired or missing cookie).
// Requests to any other host (Google, CDNs) are passed through unchanged.

const SESSION_KEY = "userData";

const apiOrigins = [
  import.meta.env.VITE_BASE_URL,
  import.meta.env.VITE_FILE_URL,
  import.meta.env.VITE_REALTIME_URL,
]
  .filter(Boolean)
  .map((u) => {
    try {
      return new URL(u, window.location.origin).origin;
    } catch {
      return null;
    }
  })
  .filter(Boolean);

const toUrl = (input) => {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input?.url ?? "";
};

const isApiUrl = (url) => {
  try {
    return apiOrigins.includes(new URL(url, window.location.origin).origin);
  } catch {
    return false;
  }
};

// Login / logout answers are handled by their callers; a 401 there is not an expired session
const isAuthEndpoint = (url) => /\/auth\/(login|google-login|logout)(\?|$)/i.test(url);

// ── Anti-CSRF token ──
const CSRF_COOKIE = "XSRF-TOKEN";
const CSRF_HEADER = "X-XSRF-TOKEN";
const csrfUrl = `${String(import.meta.env.VITE_BASE_URL || "").replace(/\/+$/, "")}/auth/csrf-token`;
const SAFE_METHODS = ["GET", "HEAD", "OPTIONS", "TRACE"];
// Login, Google login and logout change who the token belongs to: fetch a new one after them
const isSessionChange = (url) => /\/auth\/(login|google-login|logout)(\?|$)/i.test(url);
let csrfToken = null;
let csrfRequest = null;
const readCsrfCookie = () => {
  const entry = document.cookie.split("; ").find((c) => c.startsWith(`${CSRF_COOKIE}=`));
  try { return entry ? decodeURIComponent(entry.slice(CSRF_COOKIE.length + 1)) : null; } catch { return null; }
};
// One request at a time; null when the API cannot be reached (the call then goes out without the header)
const loadCsrfToken = (nativeFetch) => {
  if (!csrfRequest) {
    csrfRequest = nativeFetch(csrfUrl, { credentials: "include", headers: { "X-Requested-With": "XMLHttpRequest" } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { csrfToken = data?.token || readCsrfCookie(); return csrfToken; })
      .catch(() => null)
      .finally(() => { csrfRequest = null; });
  }
  return csrfRequest;
};
const isCsrfRejection = async (response) => {
  if (response.status !== 403) return false;
  try { return (await response.clone().json())?.code === "CSRF_INVALID"; } catch { return false; }
};

let redirecting = false;

const endSession = () => {
  const hadSession = !!localStorage.getItem(SESSION_KEY);
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem("token"); // left over from the old localStorage token
  // Only a logged-in user is sent back to the login page; public pages keep working
  if (hadSession && !redirecting && window.location.pathname !== "/") {
    redirecting = true;
    window.location.assign("/");
  }
};

export const installApiFetch = () => {
  if (window.__essApiFetchInstalled) return;
  window.__essApiFetchInstalled = true;
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = toUrl(input);
    if (!isApiUrl(url)) return nativeFetch(input, init);
    const headers = new Headers(init.headers ?? (input instanceof Request ? input.headers : undefined));
    const auth = headers.get("Authorization");
    if (auth !== null && /^Bearer\s*(null|undefined)?\s*$/i.test(auth)) headers.delete("Authorization");
    if (!headers.has("X-Requested-With")) headers.set("X-Requested-With", "XMLHttpRequest");
    const method = String(init.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
    const needsCsrf = !SAFE_METHODS.includes(method);
    if (needsCsrf && !headers.has(CSRF_HEADER)) {
      const token = csrfToken || readCsrfCookie() || (await loadCsrfToken(nativeFetch));
      if (token) headers.set(CSRF_HEADER, token);
    }
    let response = await nativeFetch(input, { ...init, headers, credentials: "include" });
    // Expired / rotated token (or a session that changed in another tab): get a new one and retry once.
    // A Request object's body can only be sent once, so those are not retried.
    if (needsCsrf && !(input instanceof Request) && (await isCsrfRejection(response))) {
      csrfToken = null;
      const fresh = await loadCsrfToken(nativeFetch);
      if (fresh) {
        headers.set(CSRF_HEADER, fresh);
        response = await nativeFetch(input, { ...init, headers, credentials: "include" });
      }
    }
    if (isSessionChange(url) && response.ok) {
      csrfToken = null;
      await loadCsrfToken(nativeFetch);   // token for the new session (or anonymous after logout)
    }
    if (response.status === 401 && !isAuthEndpoint(url)) endSession();
    return response;
  };
  loadCsrfToken(nativeFetch);   // on app load
};

// Plain fetch with the API settings (for code that runs before installApiFetch, or outside it)
export const apiFetch = (input, init) => window.fetch(input, init);
