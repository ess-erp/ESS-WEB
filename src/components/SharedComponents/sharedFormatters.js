// Small display helpers for the shared pages (leave approval, leave management, attendance, payslips).

// The API sends DateOnly as "yyyy-MM-dd" and DateTime as ISO text.
const toDate = (value) => {
    if (!value) return null;
    const text = String(value);
    const date = text.length === 10 ? new Date(`${text}T00:00:00`) : new Date(text);
    return Number.isNaN(date.getTime()) ? null : date;
};

export const formatDate = (value) => {
    const date = toDate(value);
    return date ? date.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : "-";
};

export const formatDateRange = (start, end) => {
    if (!start && !end) return "-";
    return start === end ? formatDate(start) : `${formatDate(start)} - ${formatDate(end)}`;
};

// "08:30:00" -> "8:30 AM"
export const formatTime = (value) => {
    if (!value) return "-";
    const [h, m] = String(value).split(":");
    const hour = Number(h);
    if (Number.isNaN(hour)) return "-";
    return `${hour % 12 || 12}:${(m || "00").padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
};

export const formatMoney = (value) =>
    Number(value || 0).toLocaleString("en-PH", { style: "currency", currency: "PHP" });

export const formatDays = (value) => {
    const n = Number(value || 0);
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
};

// yyyy-MM-dd of a local Date (for <input type="date">)
export const toInputDate = (date) => {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

// Inclusive calendar days between two yyyy-MM-dd strings (0 when invalid)
export const inclusiveDays = (start, end) => {
    const s = toDate(start);
    const e = toDate(end);
    if (!s || !e || e < s) return 0;
    return Math.round((e - s) / 86400000) + 1;
};
