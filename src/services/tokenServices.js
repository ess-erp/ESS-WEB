// src/services/tokenService.js
// The login JWT is now only in an HttpOnly cookie set by ESS-API, so JavaScript cannot read it.
// getToken() is kept so the existing `Authorization: Bearer ${token}` code still runs: it returns null
// and services/apiFetch.js removes that empty header and sends the cookie instead.
import { clearUserSession } from "../utils/authUtils";

export const getToken = () => null;

// No-op: the API sets the cookie on login
export const setToken = () => {};

// Local cleanup only; use logout() from utils/authUtils to also delete the cookie
export const removeToken = () => {
  clearUserSession();
};
