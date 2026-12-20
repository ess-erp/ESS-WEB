// School Clinic API calls (and the SRU RFID assignment calls the clinic depends on).
// Every call returns { ok, data, message }. The login cookie and the CSRF header are added by services/apiFetch.js.
const baseUrl = import.meta.env.VITE_BASE_URL;

const call = async (path, { method = "GET", json, form } = {}) => {
    try {
        const headers = json ? { "Content-Type": "application/json" } : undefined;
        const res = await fetch(`${baseUrl}/${path}`, {
            method,
            headers,
            body: json ? JSON.stringify(json) : form || undefined,
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
            const message = res.status === 403
                ? "You do not have access to the Clinic module."
                : data?.message || data?.Message || `Request failed (${res.status})`;
            return { ok: false, data, message };
        }
        return { ok: true, data, message: data?.Message || data?.message || "" };
    } catch (err) {
        return { ok: false, data: null, message: err.message };
    }
};

// Private files (documents, item images, the template): fetched with the cookie and shown from a blob URL.
const blobCall = async (path) => {
    try {
        const res = await fetch(`${baseUrl}/${path}`);
        if (!res.ok) {
            const data = await res.json().catch(() => null);
            return { ok: false, message: data?.message || `Request failed (${res.status})` };
        }
        return { ok: true, blob: await res.blob() };
    } catch (err) {
        return { ok: false, message: err.message };
    }
};

const qs = (params) => {
    const p = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== null && v !== undefined && v !== "") p.set(k, v); });
    const s = p.toString();
    return s ? `?${s}` : "";
};

// Students
export const clinicSearchStudents = (search) => call(`clinic/students${qs({ search })}`);
export const clinicStudentProfile = (studentId) => call(`clinic/students/${studentId}`);

// Documents
export const clinicDocuments = (studentId) => call(`clinic/students/${studentId}/documents`);
export const clinicUploadDocument = (form) => call("clinic/documents", { method: "POST", form });
export const clinicDocumentBlob = (documentId, download = false) => blobCall(`clinic/documents/${documentId}/file${download ? "?download=true" : ""}`);
export const clinicDeleteDocument = (documentId) => call(`clinic/documents/${documentId}/delete`, { method: "POST" });

// Queue
export const clinicTap = (rfidTag) => call("clinic/queue/tap", { method: "POST", json: { RfidTag: rfidTag } });
export const clinicAddToQueue = (studentId) => call("clinic/queue/add", { method: "POST", json: { StudentId: studentId } });
export const clinicBoard = () => call("clinic/queue/board");
export const clinicQueueAction = (queueId, action) => call(`clinic/queue/${queueId}/${action}`, { method: "POST" });

// Inventory
export const clinicItems = (params) => call(`clinic/items${qs(params)}`);
export const clinicSaveItem = (form) => call("clinic/items", { method: "POST", form });
export const clinicItemImageBlob = (itemId) => blobCall(`clinic/items/${itemId}/image`);
export const clinicAdjustStock = (itemId, body) => call(`clinic/items/${itemId}/adjust`, { method: "POST", json: body });
export const clinicMovements = (itemId) => call(`clinic/items/${itemId}/movements`);
export const clinicTemplateBlob = () => blobCall("clinic/items/template");
export const clinicImport = (file, commit, updateExisting) => {
    const form = new FormData();
    form.append("file", file);
    form.append("updateExisting", updateExisting ? "true" : "false");
    return call(commit ? "clinic/items/import" : "clinic/items/import-preview", { method: "POST", form });
};

// SRU: RFID assignment
export const sruStudentRfidList = (params) => call(`sru/student-rfid-list${qs(params)}`);
export const sruAssignRfid = (studentId, rfidTag) => call("sru/assign-student-rfid", { method: "POST", json: { StudentId: studentId, RfidTag: rfidTag } });
export const sruUnassignRfid = (studentId) => call(`sru/unassign-student-rfid/${studentId}`, { method: "POST" });

// Save a blob as a file (template download, document download)
export const saveBlobAs = (blob, fileName) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
};
