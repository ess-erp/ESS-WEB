import { normalizeRoles } from './roleUtils';

// ─── Access ───────────────────────────────────────────────────────────────────
// Roles allowed to create, edit, pin and archive announcements:
// SRU (5), HR (7, 8, 9, 10) and Super Admin (20). Every other role can only read.
// The backend enforces the same rule; this only shows or hides the controls and guards the route.
export const ANNOUNCEMENT_MANAGER_ROLE_IDS = [5, 7, 8, 9, 10, 20];

export const canManageAnnouncements = (userRoles) =>
    normalizeRoles(userRoles).some((roleId) => ANNOUNCEMENT_MANAGER_ROLE_IDS.includes(roleId));

// ─── Files ────────────────────────────────────────────────────────────────────
// Client-side sanity limit per file. The contract does not state a size limit,
// so the server stays the authority on size and type.
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

export const fmtFileSize = (bytes) => {
    const n = Number(bytes);
    if (!Number.isFinite(n)) return '';
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
};

// The API sends a full 1-hour link (S3 or the signed API link); a relative path is resolved against VITE_FILE_URL
export const getAttachmentUrl = (filePath) => {
    if (!filePath) return '#';
    if (/^https?:\/\//i.test(filePath)) return filePath;
    if (/^[a-z][a-z0-9+.-]*:/i.test(filePath)) return '#'; // never link javascript:, data: and similar
    const base = (import.meta.env.VITE_FILE_URL || '').replace(/\/+$/, '');
    return `${base}/${filePath.replace(/^\/+/, '')}`;
};

export const isImageAttachment = (attachment) => (attachment?.fileType || '').toLowerCase().startsWith('image/');

// ─── Dates ────────────────────────────────────────────────────────────────────
// The API sends dates without a time zone ("2026-12-04T10:30:00") and receives them as ISO 8601 with "Z".
// So a date from the API is read as UTC, and a date sent to the API is converted to UTC.
// If the backend turns out to store local server time instead, change only parseApiDate and toApiDate.
const HAS_ZONE = /([zZ]|[+-]\d{2}:?\d{2})$/;

export const parseApiDate = (value) => {
    if (!value) return null;
    const text = String(value);
    const date = new Date(HAS_ZONE.test(text) ? text : `${text}Z`);
    return isNaN(date) ? null : date;
};

// "2026-12-04T10:30:00Z" (no milliseconds, same shape as the contract example)
export const toApiDate = (date) => date.toISOString().replace(/\.\d{3}Z$/, 'Z');

const pad = (n) => String(n).padStart(2, '0');

// Value for <input type="datetime-local"> (local time, "YYYY-MM-DDTHH:mm")
export const toDateTimeLocalValue = (date) => {
    if (!date || isNaN(date)) return '';
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const fromDateTimeLocalValue = (value) => {
    if (!value) return null;
    const date = new Date(value); // "YYYY-MM-DDTHH:mm" is read as local time
    return isNaN(date) ? null : date;
};

export const fmtDateTime = (date) => {
    if (!date || isNaN(date)) return '—';
    return date.toLocaleString('en-PH', { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
};

// ─── List helpers ─────────────────────────────────────────────────────────────
// Archived items should not show; the API may or may not return them
export const isVisibleAnnouncement = (a) => a?.activeStatus == null || a.activeStatus === 'Y';

// Pinned first, then newest publish date first
export const sortAnnouncements = (list) =>
    [...list].sort((a, b) => {
        const pinned = Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned));
        if (pinned !== 0) return pinned;
        const aTime = parseApiDate(a.publishDate)?.getTime() ?? 0;
        const bTime = parseApiDate(b.publishDate)?.getTime() ?? 0;
        return bTime - aTime;
    });

// SCHEDULED (not published yet), EXPIRED, or ACTIVE
export const getAnnouncementStatus = (a, now = new Date()) => {
    const publish = parseApiDate(a.publishDate);
    const expiry = parseApiDate(a.expiryDate);
    if (publish && publish > now) return 'SCHEDULED';
    if (expiry && expiry < now) return 'EXPIRED';
    return 'ACTIVE';
};

// ─── Request body (multipart/form-data, keys exactly as the API expects) ──────
// values: { title, content, publishDate: Date, expiryDate: Date | null, isPinned, isPublicToAll,
//           targetUserRoleIds: number[], remarks }
export const buildAnnouncementFormData = (values, { files = [], removedAttachmentIds = [], isUpdate = false } = {}) => {
    const formData = new FormData();
    formData.append('title', values.title.trim());
    formData.append('content', values.content.trim());
    formData.append('publishDate', toApiDate(values.publishDate));
    if (values.expiryDate) formData.append('expiryDate', toApiDate(values.expiryDate));
    formData.append('isPinned', String(Boolean(values.isPinned)));
    formData.append('isPublicToAll', String(Boolean(values.isPublicToAll)));

    // Roles only apply when the announcement is not public; send nothing when it is
    if (!values.isPublicToAll) {
        values.targetUserRoleIds.forEach((roleId) => formData.append('targetUserRoleIds', String(roleId)));
    }

    if (values.remarks?.trim()) formData.append('remarks', values.remarks.trim());
    files.forEach((file) => formData.append('files', file));

    if (isUpdate) {
        removedAttachmentIds.forEach((id) => formData.append('removedAttachmentIds', String(id)));
    }
    return formData;
};

// An announcement from the API → the values above (used by Edit and by Pin/Unpin)
export const announcementToValues = (a) => ({
    title: a.title ?? '',
    content: a.content ?? '',
    publishDate: parseApiDate(a.publishDate),
    expiryDate: parseApiDate(a.expiryDate),
    isPinned: Boolean(a.isPinned),
    isPublicToAll: Boolean(a.isPublicToAll),
    targetUserRoleIds: (a.targetRoles || []).map((r) => r.userRoleId),
    remarks: a.remarks ?? '',
});
