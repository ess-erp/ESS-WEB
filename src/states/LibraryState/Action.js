// School Library API calls. Every call returns { ok, data, message }.
// The login cookie and the CSRF header are added by services/apiFetch.js.
const baseUrl = import.meta.env.VITE_BASE_URL;

const call = async (path, { method = "GET", json } = {}) => {
    try {
        const res = await fetch(`${baseUrl}/${path}`, {
            method,
            headers: json !== undefined ? { "Content-Type": "application/json" } : undefined,
            body: json !== undefined ? JSON.stringify(json) : undefined,
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
            const message = res.status === 403
                ? "You do not have access to the Library module."
                : data?.message || data?.Message || `Request failed (${res.status})`;
            return { ok: false, data, message };
        }
        return { ok: true, data, message: data?.Message || data?.message || "" };
    } catch (err) {
        return { ok: false, data: null, message: err.message };
    }
};

const qs = (params) => {
    const p = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => { if (v !== null && v !== undefined && v !== "") p.set(k, v); });
    const s = p.toString();
    return s ? `?${s}` : "";
};

// Librarian
export const libraryDashboard = () => call("library/dashboard");
export const libraryBooks = (params) => call(`library/books${qs(params)}`);
export const librarySaveBook = (body) => call("library/books", { method: "POST", json: body });
export const libraryStockAction = (bookId, body) => call(`library/books/${bookId}/stock`, { method: "POST", json: body });
export const libraryStockLog = (bookId) => call(`library/books/${bookId}/log`);
export const libraryLookupStudent = (studentNumber) => call(`library/students/lookup${qs({ studentNumber })}`);
export const libraryBorrow = (studentNumber, bookIds) => call("library/borrow", { method: "POST", json: { StudentNumber: studentNumber, BookIds: bookIds } });
export const libraryReturn = (borrowId, body) => call(`library/borrows/${borrowId}/return`, { method: "POST", json: body });
export const libraryBorrows = (params) => call(`library/borrows${qs(params)}`);
export const libraryRemindOne = (borrowId) => call(`library/borrows/${borrowId}/remind`, { method: "POST" });
export const libraryRemindAll = () => call("library/reminders/run", { method: "POST" });
export const librarySettings = () => call("library/settings");
export const librarySaveSettings = (settings) => call("library/settings", { method: "POST", json: settings });

// Any signed-in user
export const libraryCatalog = (params) => call(`library-catalog/books${qs(params)}`);
