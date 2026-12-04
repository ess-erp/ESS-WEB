// ══════════════════════════════════════════════════════════════════════════════
// SHARED STATE - ACTION CREATORS
// ══════════════════════════════════════════════════════════════════════════════
// Shared actions used across multiple modules/roles
// ══════════════════════════════════════════════════════════════════════════════

import {
    FETCH_GET_SCHOOL_YEAR_LIST_REQUEST,
    FETCH_GET_SCHOOL_YEAR_LIST_SUCCESS,
    FETCH_GET_SCHOOL_YEAR_LIST_FAILURE,
    FETCH_ACCOUNT_DETAILS_REQUEST,
    FETCH_ACCOUNT_DETAILS_SUCCESS,
    FETCH_ACCOUNT_DETAILS_FAILURE,
    CHANGE_PASSWORD_REQUEST,
    CHANGE_PASSWORD_SUCCESS,
    CHANGE_PASSWORD_FAILURE,
    FETCH_TICKETS_REQUEST,
    FETCH_TICKETS_SUCCESS,
    FETCH_TICKETS_FAILURE,
    FETCH_TICKET_DETAIL_REQUEST,
    FETCH_TICKET_DETAIL_SUCCESS,
    FETCH_TICKET_DETAIL_FAILURE,
    CREATE_TICKET_REQUEST,
    CREATE_TICKET_SUCCESS,
    CREATE_TICKET_FAILURE,
    UPDATE_TICKET_REQUEST,
    UPDATE_TICKET_SUCCESS,
    UPDATE_TICKET_FAILURE,
    FETCH_TICKET_ASSIGNEES_REQUEST,
    FETCH_TICKET_ASSIGNEES_SUCCESS,
    FETCH_TICKET_ASSIGNEES_FAILURE,
    FETCH_ANNOUNCEMENTS_REQUEST,
    FETCH_ANNOUNCEMENTS_SUCCESS,
    FETCH_ANNOUNCEMENTS_FAILURE,
    CREATE_ANNOUNCEMENT_REQUEST,
    CREATE_ANNOUNCEMENT_SUCCESS,
    CREATE_ANNOUNCEMENT_FAILURE,
    UPDATE_ANNOUNCEMENT_REQUEST,
    UPDATE_ANNOUNCEMENT_SUCCESS,
    UPDATE_ANNOUNCEMENT_FAILURE,
    DELETE_ANNOUNCEMENT_REQUEST,
    DELETE_ANNOUNCEMENT_SUCCESS,
    DELETE_ANNOUNCEMENT_FAILURE,
    MARK_ANNOUNCEMENT_READ_REQUEST,
    MARK_ANNOUNCEMENT_READ_SUCCESS,
    MARK_ANNOUNCEMENT_READ_FAILURE,
} from './ActionType';

import { getToken } from '../../services/tokenServices';

const baseUrl = import.meta.env.VITE_BASE_URL;

// ══════════════════════════════════════════════════════════════════════════════
// SCHOOL YEAR LIST
// ══════════════════════════════════════════════════════════════════════════════

export const fetchGetSchoolYearListRequest = () => ({ type: FETCH_GET_SCHOOL_YEAR_LIST_REQUEST });
export const fetchGetSchoolYearListSuccess = (data) => ({ type: FETCH_GET_SCHOOL_YEAR_LIST_SUCCESS, payload: data });
export const fetchGetSchoolYearListFailure = (error) => ({ type: FETCH_GET_SCHOOL_YEAR_LIST_FAILURE, payload: error });

export const fetchGetSchoolYearListData = () => async (dispatch) => {
    dispatch(fetchGetSchoolYearListRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/shared/get-school-year-list`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        });
        const data = await res.json();
        dispatch(fetchGetSchoolYearListSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchGetSchoolYearListFailure(err.message));
        return { ok: false, error: err.message };
    }
};

// ══════════════════════════════════════════════════════════════════════════════
// PROFILE - ACCOUNT DETAILS (logged-in user, identified by the JWT)
// ══════════════════════════════════════════════════════════════════════════════

export const fetchAccountDetailsRequest = () => ({ type: FETCH_ACCOUNT_DETAILS_REQUEST });
export const fetchAccountDetailsSuccess = (data) => ({ type: FETCH_ACCOUNT_DETAILS_SUCCESS, payload: data });
export const fetchAccountDetailsFailure = (error) => ({ type: FETCH_ACCOUNT_DETAILS_FAILURE, payload: error });

export const fetchAccountDetails = () => async (dispatch) => {
    dispatch(fetchAccountDetailsRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/shared/get-account-details`;

        const response = await fetch(url, {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();
        dispatch(fetchAccountDetailsSuccess(res));
        return { ok: true, data: res.data ?? res };
    } catch (error) {
        dispatch(fetchAccountDetailsFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// ══════════════════════════════════════════════════════════════════════════════
// PROFILE - CHANGE PASSWORD
// payload: { currentPassword, newPassword, confirmPassword }
// ══════════════════════════════════════════════════════════════════════════════

export const changePasswordRequest = () => ({ type: CHANGE_PASSWORD_REQUEST });
export const changePasswordSuccess = (data) => ({ type: CHANGE_PASSWORD_SUCCESS, payload: data });
export const changePasswordFailure = (error) => ({ type: CHANGE_PASSWORD_FAILURE, payload: error });

export const changePassword = (payload) => async (dispatch) => {
    dispatch(changePasswordRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/shared/change-password`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json().catch(() => ({}));
        dispatch(changePasswordSuccess(res));
        return { ok: true, data: res.data, message: res.message };
    } catch (error) {
        dispatch(changePasswordFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// ══════════════════════════════════════════════════════════════════════════════
// TICKETING - TICKET LIST (paginated, filtered on the server)
// ══════════════════════════════════════════════════════════════════════════════

export const fetchTicketsRequest = () => ({ type: FETCH_TICKETS_REQUEST });
export const fetchTicketsSuccess = (data) => ({ type: FETCH_TICKETS_SUCCESS, payload: data });
export const fetchTicketsFailure = (error) => ({ type: FETCH_TICKETS_FAILURE, payload: error });

export const fetchTickets = (page = 1, pageSize = 10, search = '', status = '', priority = '') => async (dispatch) => {
    dispatch(fetchTicketsRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/shared/get-tickets?page=${page}&pageSize=${pageSize}&search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}&priority=${encodeURIComponent(priority)}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();
        dispatch(fetchTicketsSuccess(res));
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch(fetchTicketsFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// ══════════════════════════════════════════════════════════════════════════════
// TICKETING - ONE TICKET (details of the clicked row)
// ══════════════════════════════════════════════════════════════════════════════

export const fetchTicketDetailRequest = () => ({ type: FETCH_TICKET_DETAIL_REQUEST });
export const fetchTicketDetailSuccess = (data) => ({ type: FETCH_TICKET_DETAIL_SUCCESS, payload: data });
export const fetchTicketDetailFailure = (error) => ({ type: FETCH_TICKET_DETAIL_FAILURE, payload: error });

export const fetchTicketDetail = (ticketId) => async (dispatch) => {
    dispatch(fetchTicketDetailRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/shared/get-ticket/${ticketId}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();
        dispatch(fetchTicketDetailSuccess(res));
        return { ok: true, data: res.data ?? res };
    } catch (error) {
        dispatch(fetchTicketDetailFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// ══════════════════════════════════════════════════════════════════════════════
// TICKETING - CREATE TICKET (multipart/form-data, so a file can be attached)
// payload: { subject, priority, description }   file: File | null (optional)
// The ticket's department is not sent: the server takes it from the logged-in user.
// ══════════════════════════════════════════════════════════════════════════════

export const createTicketRequest = () => ({ type: CREATE_TICKET_REQUEST });
export const createTicketSuccess = (data) => ({ type: CREATE_TICKET_SUCCESS, payload: data });
export const createTicketFailure = (error) => ({ type: CREATE_TICKET_FAILURE, payload: error });

export const createTicket = (payload, file = null) => async (dispatch) => {
    dispatch(createTicketRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/shared/create-ticket`;

        const formData = new FormData();
        formData.append('subject', payload.subject);
        formData.append('priority', payload.priority);
        formData.append('description', payload.description);
        if (file) formData.append('file', file);

        // No Content-Type header: the browser sets it with the multipart boundary
        const response = await fetch(url, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();
        dispatch(createTicketSuccess(res));
        return { ok: true, data: res.data, message: res.message };
    } catch (error) {
        dispatch(createTicketFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// ══════════════════════════════════════════════════════════════════════════════
// TICKETING - UPDATE / ASSIGN A TICKET (Super Admin only; the server enforces it)
// payload: { ticketId, status, priority, assignedToUserId }  (assignedToUserId null = unassigned)
// ══════════════════════════════════════════════════════════════════════════════

export const updateTicketRequest = () => ({ type: UPDATE_TICKET_REQUEST });
export const updateTicketSuccess = (data) => ({ type: UPDATE_TICKET_SUCCESS, payload: data });
export const updateTicketFailure = (error) => ({ type: UPDATE_TICKET_FAILURE, payload: error });

export const updateTicket = (payload) => async (dispatch) => {
    dispatch(updateTicketRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/shared/update-ticket`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();
        dispatch(updateTicketSuccess(res));
        return { ok: true, data: res.data, message: res.message };
    } catch (error) {
        dispatch(updateTicketFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// ══════════════════════════════════════════════════════════════════════════════
// TICKETING - PEOPLE A TICKET CAN BE ASSIGNED TO (Super Admin only)
// ══════════════════════════════════════════════════════════════════════════════

export const fetchTicketAssigneesRequest = () => ({ type: FETCH_TICKET_ASSIGNEES_REQUEST });
export const fetchTicketAssigneesSuccess = (data) => ({ type: FETCH_TICKET_ASSIGNEES_SUCCESS, payload: data });
export const fetchTicketAssigneesFailure = (error) => ({ type: FETCH_TICKET_ASSIGNEES_FAILURE, payload: error });

export const fetchTicketAssignees = () => async (dispatch) => {
    dispatch(fetchTicketAssigneesRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/shared/get-ticket-assignees`;

        const response = await fetch(url, {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();
        dispatch(fetchTicketAssigneesSuccess(res));
        return { ok: true, data: res.data ?? res };
    } catch (error) {
        dispatch(fetchTicketAssigneesFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// ══════════════════════════════════════════════════════════════════════════════
// TICKETING - DOWNLOAD AN ATTACHMENT (needs the auth header, so it is fetched as a blob)
// ══════════════════════════════════════════════════════════════════════════════

export const downloadTicketAttachment = (attachmentId, fileName) => async () => {
    try {
        const token = getToken();
        const url = `${baseUrl}/shared/download-ticket-attachment/${attachmentId}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = fileName || 'attachment';
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(downloadUrl);
        return { ok: true };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};

// ══════════════════════════════════════════════════════════════════════════════
// ANNOUNCEMENTS
// Posting (create, update, pin, archive) is limited to SRU, HR and Super Admin; the server enforces it.
// ══════════════════════════════════════════════════════════════════════════════

// The API may answer with { message }, ASP.NET validation { errors: { Field: [..] } } or { title }
const readErrorMessage = async (response) => {
    const data = await response.json().catch(() => ({}));
    if (data?.message) return data.message;
    if (data?.errors) {
        const first = Object.values(data.errors).flat()[0];
        if (first) return first;
    }
    return data?.title || `HTTP error! status: ${response.status}`;
};

// ── Feed / list   GET /announcements   (what the user is allowed to see) ──────
export const fetchAnnouncementsRequest = () => ({ type: FETCH_ANNOUNCEMENTS_REQUEST });
export const fetchAnnouncementsSuccess = (data) => ({ type: FETCH_ANNOUNCEMENTS_SUCCESS, payload: data });
export const fetchAnnouncementsFailure = (error) => ({ type: FETCH_ANNOUNCEMENTS_FAILURE, payload: error });

export const fetchAnnouncements = () => async (dispatch) => {
    dispatch(fetchAnnouncementsRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/shared/get-announcements`;

        const response = await fetch(url, {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) throw new Error(await readErrorMessage(response));

        // The contract returns a plain array; accept { data: [...] } too
        const res = await response.json();
        const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
        dispatch(fetchAnnouncementsSuccess(list));
        return { ok: true, data: list };
    } catch (error) {
        dispatch(fetchAnnouncementsFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// ── Create   POST /announcements   multipart/form-data ────────────────────────
// formData: build it with buildAnnouncementFormData() in utils/announcementUtils.js
export const createAnnouncementRequest = () => ({ type: CREATE_ANNOUNCEMENT_REQUEST });
export const createAnnouncementSuccess = (data) => ({ type: CREATE_ANNOUNCEMENT_SUCCESS, payload: data });
export const createAnnouncementFailure = (error) => ({ type: CREATE_ANNOUNCEMENT_FAILURE, payload: error });

export const createAnnouncement = (formData) => async (dispatch) => {
    dispatch(createAnnouncementRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/shared/create-announcements`;

        // No Content-Type header: the browser sets it with the multipart boundary
        const response = await fetch(url, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: formData
        });

        if (!response.ok) throw new Error(await readErrorMessage(response));

        const res = await response.json().catch(() => ({}));
        dispatch(createAnnouncementSuccess(res));
        return { ok: true, data: res?.data ?? res, message: res?.message };
    } catch (error) {
        dispatch(createAnnouncementFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// ── Update   PUT /announcements/{id}   multipart/form-data (also pin / unpin) ─
export const updateAnnouncementRequest = () => ({ type: UPDATE_ANNOUNCEMENT_REQUEST });
export const updateAnnouncementSuccess = (data) => ({ type: UPDATE_ANNOUNCEMENT_SUCCESS, payload: data });
export const updateAnnouncementFailure = (error) => ({ type: UPDATE_ANNOUNCEMENT_FAILURE, payload: error });

export const updateAnnouncement = (announcementId, formData) => async (dispatch) => {
    dispatch(updateAnnouncementRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/shared/update-announcements/${announcementId}`;

        const response = await fetch(url, {
            method: 'PUT',
            headers: { Authorization: `Bearer ${token}` },
            body: formData
        });

        if (!response.ok) throw new Error(await readErrorMessage(response));

        const res = await response.json().catch(() => ({}));
        dispatch(updateAnnouncementSuccess(res));
        return { ok: true, data: res?.data ?? res, message: res?.message };
    } catch (error) {
        dispatch(updateAnnouncementFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// ── Soft delete (archive)   DELETE /announcements/{id} ────────────────────────
export const deleteAnnouncementRequest = () => ({ type: DELETE_ANNOUNCEMENT_REQUEST });
export const deleteAnnouncementSuccess = (announcementId) => ({ type: DELETE_ANNOUNCEMENT_SUCCESS, payload: announcementId });
export const deleteAnnouncementFailure = (error) => ({ type: DELETE_ANNOUNCEMENT_FAILURE, payload: error });

export const deleteAnnouncement = (announcementId) => async (dispatch) => {
    dispatch(deleteAnnouncementRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/shared/delete-announcements/${announcementId}`;

        const response = await fetch(url, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) throw new Error(await readErrorMessage(response));

        const res = await response.json().catch(() => ({})); // may be an empty 200/204
        dispatch(deleteAnnouncementSuccess(announcementId));
        return { ok: true, message: res?.message };
    } catch (error) {
        dispatch(deleteAnnouncementFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// ── Mark as read   POST /announcements/{id}/read   (empty body, 200 OK) ───────
export const markAnnouncementReadRequest = () => ({ type: MARK_ANNOUNCEMENT_READ_REQUEST });
export const markAnnouncementReadSuccess = (announcementId) => ({ type: MARK_ANNOUNCEMENT_READ_SUCCESS, payload: announcementId });
export const markAnnouncementReadFailure = (error) => ({ type: MARK_ANNOUNCEMENT_READ_FAILURE, payload: error });

export const markAnnouncementRead = (announcementId) => async (dispatch) => {
    dispatch(markAnnouncementReadRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/shared/mark-announcements/${announcementId}/read`;

        const response = await fetch(url, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) throw new Error(await readErrorMessage(response));

        dispatch(markAnnouncementReadSuccess(announcementId));
        return { ok: true };
    } catch (error) {
        dispatch(markAnnouncementReadFailure(error.message));
        return { ok: false, error: error.message };
    }
};

