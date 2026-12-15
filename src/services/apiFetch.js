// Cookie-based authentication for every call to ESS-API.
//
// The login JWT is kept by the browser in an HttpOnly cookie set by the API (scripts cannot read it).
// installApiFetch() wraps window.fetch once, at startup, so every existing fetch() to the API:
//   - sends the cookie (credentials: "include"),
//   - adds X-Requested-With (the API rejects cookie-authenticated POST/PUT/PATCH/DELETE without it: CSRF check),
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

    const response = await nativeFetch(input, { ...init, headers, credentials: "include" });
    if (response.status === 401 && !isAuthEndpoint(url)) endSession();
    return response;
  };
};

// Plain fetch with the API settings (for code that runs before installApiFetch, or outside it)
export const apiFetch = (input, init) => window.fetch(input, init);
