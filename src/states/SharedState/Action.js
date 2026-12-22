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
    FIRST_LOGIN_PASSWORD_REQUEST,
    FIRST_LOGIN_PASSWORD_SUCCESS,
    FIRST_LOGIN_PASSWORD_FAILURE,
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
    // Department Head applicant rating
    FETCH_DEPARTMENT_HEAD_APPLICANTS_REQUEST, FETCH_DEPARTMENT_HEAD_APPLICANTS_SUCCESS, FETCH_DEPARTMENT_HEAD_APPLICANTS_FAILURE, FETCH_DEPARTMENT_HEAD_APPLICANT_RATING_REQUEST, FETCH_DEPARTMENT_HEAD_APPLICANT_RATING_SUCCESS, FETCH_DEPARTMENT_HEAD_APPLICANT_RATING_FAILURE, SAVE_DEPARTMENT_HEAD_RATING_REQUEST, SAVE_DEPARTMENT_HEAD_RATING_SUCCESS, SAVE_DEPARTMENT_HEAD_RATING_FAILURE,
    // Department Head status / leave approval and Employee Portal
    FETCH_DEPARTMENT_HEAD_STATUS_REQUEST, FETCH_DEPARTMENT_HEAD_STATUS_SUCCESS, FETCH_DEPARTMENT_HEAD_STATUS_FAILURE,
    FETCH_DEPARTMENT_HEAD_LEAVE_APPLICATIONS_REQUEST, FETCH_DEPARTMENT_HEAD_LEAVE_APPLICATIONS_SUCCESS, FETCH_DEPARTMENT_HEAD_LEAVE_APPLICATIONS_FAILURE,
    DEPARTMENT_HEAD_LEAVE_ACTION_REQUEST, DEPARTMENT_HEAD_LEAVE_ACTION_SUCCESS, DEPARTMENT_HEAD_LEAVE_ACTION_FAILURE,
    FETCH_MY_LEAVE_BALANCES_REQUEST, FETCH_MY_LEAVE_BALANCES_SUCCESS, FETCH_MY_LEAVE_BALANCES_FAILURE,
    FETCH_MY_LEAVE_APPLICATIONS_REQUEST, FETCH_MY_LEAVE_APPLICATIONS_SUCCESS, FETCH_MY_LEAVE_APPLICATIONS_FAILURE,
    FILE_MY_LEAVE_REQUEST, FILE_MY_LEAVE_SUCCESS, FILE_MY_LEAVE_FAILURE,
    CANCEL_MY_LEAVE_REQUEST, CANCEL_MY_LEAVE_SUCCESS, CANCEL_MY_LEAVE_FAILURE,
    FETCH_MY_ATTENDANCE_REQUEST, FETCH_MY_ATTENDANCE_SUCCESS, FETCH_MY_ATTENDANCE_FAILURE,
    FETCH_MY_PAYSLIPS_REQUEST, FETCH_MY_PAYSLIPS_SUCCESS, FETCH_MY_PAYSLIPS_FAILURE,
    FETCH_MY_PAYSLIP_DETAIL_REQUEST, FETCH_MY_PAYSLIP_DETAIL_SUCCESS, FETCH_MY_PAYSLIP_DETAIL_FAILURE,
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

// First login: the user sets a new password before using the system (no current password)
// POST shared/first-login-password  payload: { newPassword, confirmPassword }
export const firstLoginPasswordRequest = () => ({ type: FIRST_LOGIN_PASSWORD_REQUEST });
export const firstLoginPasswordSuccess = (data) => ({ type: FIRST_LOGIN_PASSWORD_SUCCESS, payload: data });
export const firstLoginPasswordFailure = (error) => ({ type: FIRST_LOGIN_PASSWORD_FAILURE, payload: error });
export const setFirstLoginPassword = (payload) => async (dispatch) => {
    dispatch(firstLoginPasswordRequest());
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/shared/first-login-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(payload)
        });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }
        const res = await response.json().catch(() => ({}));
        dispatch(firstLoginPasswordSuccess(res));
        return { ok: true, message: res.message };
    } catch (error) {
        dispatch(firstLoginPasswordFailure(error.message));
        return { ok: false, error: error.message };
    }
};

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

// ═══════════════════════════════════════════════════════════════════════════
// DEPARTMENT HEAD APPLICANT RATING (camelCase JSON from api/shared)
// ═══════════════════════════════════════════════════════════════════════════
// Reads the reason from a failed response and throws it: our { message }, or ASP.NET's model-validation
// ProblemDetails { title, errors: { field: [messages] } } when the request body could not be read.
const sharedJson = async (response) => {
    const res = await response.json().catch(() => ({}));
    if (!response.ok) {
        const validation = res?.errors && typeof res.errors === 'object'
            ? Object.entries(res.errors).map(([field, msgs]) => `${field}: ${[].concat(msgs).join(' ')}`).join('; ')
            : '';
        throw new Error(res?.message || validation || res?.title || `HTTP error! status: ${response.status}`);
    }
    return res;
};

export const fetchDepartmentHeadApplicantsRequest = () => ({ type: FETCH_DEPARTMENT_HEAD_APPLICANTS_REQUEST });
export const fetchDepartmentHeadApplicantsSuccess = (data) => ({ type: FETCH_DEPARTMENT_HEAD_APPLICANTS_SUCCESS, payload: data });
export const fetchDepartmentHeadApplicantsFailure = (error) => ({ type: FETCH_DEPARTMENT_HEAD_APPLICANTS_FAILURE, payload: error });

// GET shared/get-department-head-applicants -> { message, data: [ { employeeAppId, employeeAppNo, fullname,
//   desiredPosition, employeeCategory, campusName, depChildId, departmentName, applicantCategory, status,
//   activeStatus, dateCreated, dateRated } ], totalRecords, pendingCount, ratedCount, isDepartmentHead }
export const fetchDepartmentHeadApplicantsData = ({ page = 1, pageSize = 10, search = '', status = 'pending' } = {}) => async (dispatch) => {
    dispatch(fetchDepartmentHeadApplicantsRequest());
    try {
        const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), search: search || '', status });
        const response = await fetch(`${baseUrl}/shared/get-department-head-applicants?${params}`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
        });
        const res = await sharedJson(response);
        dispatch(fetchDepartmentHeadApplicantsSuccess(res));
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch(fetchDepartmentHeadApplicantsFailure(error.message));
        return { ok: false, error: error.message };
    }
};

export const fetchDepartmentHeadApplicantRatingRequest = () => ({ type: FETCH_DEPARTMENT_HEAD_APPLICANT_RATING_REQUEST });
export const fetchDepartmentHeadApplicantRatingSuccess = (data) => ({ type: FETCH_DEPARTMENT_HEAD_APPLICANT_RATING_SUCCESS, payload: data });
export const fetchDepartmentHeadApplicantRatingFailure = (error) => ({ type: FETCH_DEPARTMENT_HEAD_APPLICANT_RATING_FAILURE, payload: error });

// GET shared/get-department-head-applicant-rating?employeeAppId= -> { message, data: { departmentName, applicantCategory,
//   departmentHeadName, canRateAsDepartmentHead, hrCriteria: [criteria], departmentHeadCriteria: [criteria] } }
//   criteria: { criteriaId, criteriaTempName, criteriaChildTableDtos: [ { criteriaChildId, criteriaName } ],
//               rating: { raterName, recommendation, remarks, dateRated, ratings: { [criteriaChildId]: "1".."4" } } }
export const fetchDepartmentHeadApplicantRatingData = (employeeAppId) => async (dispatch) => {
    dispatch(fetchDepartmentHeadApplicantRatingRequest());
    try {
        const response = await fetch(`${baseUrl}/shared/get-department-head-applicant-rating?employeeAppId=${encodeURIComponent(employeeAppId)}`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
        });
        const res = await sharedJson(response);
        dispatch(fetchDepartmentHeadApplicantRatingSuccess(res.data));
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch(fetchDepartmentHeadApplicantRatingFailure(error.message));
        return { ok: false, error: error.message };
    }
};

export const saveDepartmentHeadRatingRequest = () => ({ type: SAVE_DEPARTMENT_HEAD_RATING_REQUEST });
export const saveDepartmentHeadRatingSuccess = (data) => ({ type: SAVE_DEPARTMENT_HEAD_RATING_SUCCESS, payload: data });
export const saveDepartmentHeadRatingFailure = (error) => ({ type: SAVE_DEPARTMENT_HEAD_RATING_FAILURE, payload: error });

// POST shared/save-department-head-rating. payload: { EmployeeAppId, Recommendation, Remarks,
//   CriteriaRatingDtos: [ { CriteriaId, CriteriaChildId, Rating } ] }. The rater is the logged-in user.
export const saveDepartmentHeadRatingData = (payload) => async (dispatch) => {
    dispatch(saveDepartmentHeadRatingRequest());
    try {
        const response = await fetch(`${baseUrl}/shared/save-department-head-rating`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
            body: JSON.stringify(payload),
        });
        const res = await sharedJson(response);
        dispatch(saveDepartmentHeadRatingSuccess(res));
        return { ok: true, message: res.message };
    } catch (error) {
        dispatch(saveDepartmentHeadRatingFailure(error.message));
        return { ok: false, error: error.message };
    }
};
// ══════════════════════════════════════════════════════════════════════════════
// DEPARTMENT HEAD STATUS + LEAVE APPROVAL, EMPLOYEE PORTAL (camelCase JSON from api/shared)
// Every thunk resolves { ok, ... } and never throws, so pages can show a Success / Error modal.
// ══════════════════════════════════════════════════════════════════════════════
const sharedFetch = async (path, { method = 'GET', params, body } = {}) => {
    const query = params ? `?${new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)]))}` : '';
    const response = await fetch(`${baseUrl}/shared/${path}${query}`, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    return sharedJson(response);
};

// GET shared/get-department-head-status -> { isDepartmentHead, pendingApplicantCount, pendingLeaveCount }
// Stored as state.shared.departmentHeadStatusState.data
export const fetchDepartmentHeadStatusData = () => async (dispatch) => {
    dispatch({ type: FETCH_DEPARTMENT_HEAD_STATUS_REQUEST });
    try {
        const res = await sharedFetch('get-department-head-status');
        dispatch({ type: FETCH_DEPARTMENT_HEAD_STATUS_SUCCESS, payload: res });
        return { ok: true, data: res };
    } catch (error) {
        dispatch({ type: FETCH_DEPARTMENT_HEAD_STATUS_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};

// GET shared/get-department-head-leave-applications?status=pending|approved|rejected&page&pageSize&search
//  -> { data: [ { leaveApplicationId, employeeId, employeeNumber, employeeName, depChildId, departmentName,
//     leaveType, startDate, endDate, numberOfDays, reason, applicationStatus, filedDate, approvedDate,
//     approvedByName, remarks, rejectionRemarks } ], totalRecords, pendingCount, approvedCount, rejectedCount, isDepartmentHead }
export const fetchDepartmentHeadLeaveApplicationsData = ({ page = 1, pageSize = 10, search = '', status = 'pending' } = {}) => async (dispatch) => {
    dispatch({ type: FETCH_DEPARTMENT_HEAD_LEAVE_APPLICATIONS_REQUEST });
    try {
        const res = await sharedFetch('get-department-head-leave-applications', { params: { page, pageSize, search, status } });
        dispatch({ type: FETCH_DEPARTMENT_HEAD_LEAVE_APPLICATIONS_SUCCESS, payload: res });
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch({ type: FETCH_DEPARTMENT_HEAD_LEAVE_APPLICATIONS_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};

// POST shared/department-head-leave-action { leaveApplicationId, action: 'approve' | 'reject', remarks }
export const departmentHeadLeaveActionData = ({ leaveApplicationId, action, remarks }) => async (dispatch) => {
    dispatch({ type: DEPARTMENT_HEAD_LEAVE_ACTION_REQUEST });
    try {
        const res = await sharedFetch('department-head-leave-action', { method: 'POST', body: { leaveApplicationId, action, remarks } });
        dispatch({ type: DEPARTMENT_HEAD_LEAVE_ACTION_SUCCESS, payload: res });
        return { ok: true, message: res.message };
    } catch (error) {
        dispatch({ type: DEPARTMENT_HEAD_LEAVE_ACTION_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};

// GET shared/get-my-leave-balances -> data: [ { calendarId, schoolYear, totalAllocatedDays, totalUsedDays,
//   totalPendingDays, totalRemainingDays, leaveTypes: [ { leaveCreditChildId, leaveType, allocatedDays,
//   usedDays, pendingDays, remainingDays } ] } ]   (latest school year first)
export const fetchMyLeaveBalancesData = () => async (dispatch) => {
    dispatch({ type: FETCH_MY_LEAVE_BALANCES_REQUEST });
    try {
        const res = await sharedFetch('get-my-leave-balances');
        dispatch({ type: FETCH_MY_LEAVE_BALANCES_SUCCESS, payload: res.data || [] });
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch({ type: FETCH_MY_LEAVE_BALANCES_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};

// GET shared/get-my-leave-applications?status=all|pending|approved|rejected|cancelled&page&pageSize
//  -> { data: [ same row shape as the Department Head list ], totalRecords }
export const fetchMyLeaveApplicationsData = ({ page = 1, pageSize = 10, status = 'all' } = {}) => async (dispatch) => {
    dispatch({ type: FETCH_MY_LEAVE_APPLICATIONS_REQUEST });
    try {
        const res = await sharedFetch('get-my-leave-applications', { params: { page, pageSize, status } });
        dispatch({ type: FETCH_MY_LEAVE_APPLICATIONS_SUCCESS, payload: res });
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch({ type: FETCH_MY_LEAVE_APPLICATIONS_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};

// POST shared/file-my-leave { leaveCreditChildId, startDate: 'yyyy-MM-dd', endDate, numberOfDays?, reason }
export const fileMyLeaveData = (payload) => async (dispatch) => {
    dispatch({ type: FILE_MY_LEAVE_REQUEST });
    try {
        const res = await sharedFetch('file-my-leave', { method: 'POST', body: payload });
        dispatch({ type: FILE_MY_LEAVE_SUCCESS, payload: res });
        return { ok: true, message: res.message };
    } catch (error) {
        dispatch({ type: FILE_MY_LEAVE_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};

// POST shared/cancel-my-leave { leaveApplicationId } (pending applications only)
export const cancelMyLeaveData = (leaveApplicationId) => async (dispatch) => {
    dispatch({ type: CANCEL_MY_LEAVE_REQUEST });
    try {
        const res = await sharedFetch('cancel-my-leave', { method: 'POST', body: { leaveApplicationId } });
        dispatch({ type: CANCEL_MY_LEAVE_SUCCESS, payload: res });
        return { ok: true, message: res.message };
    } catch (error) {
        dispatch({ type: CANCEL_MY_LEAVE_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};

// GET shared/get-my-attendance?startDate&endDate&page&pageSize
//  -> { data: [ { attendanceId, attendanceDate, timeIn, timeOut, totalHours, remarks } ], totalRecords }
export const fetchMyAttendanceData = ({ startDate = '', endDate = '', page = 1, pageSize = 10 } = {}) => async (dispatch) => {
    dispatch({ type: FETCH_MY_ATTENDANCE_REQUEST });
    try {
        const res = await sharedFetch('get-my-attendance', { params: { startDate, endDate, page, pageSize } });
        dispatch({ type: FETCH_MY_ATTENDANCE_SUCCESS, payload: res });
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch({ type: FETCH_MY_ATTENDANCE_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};

// GET shared/get-my-payslips?page&pageSize -> { data: [ { payrollChildId, periodId, periodName, startDate,
//   endDate, paymentDate, grossPay, totalDeductions, netPay } ], totalRecords }  (approved payrolls only)
export const fetchMyPayslipsData = ({ page = 1, pageSize = 10 } = {}) => async (dispatch) => {
    dispatch({ type: FETCH_MY_PAYSLIPS_REQUEST });
    try {
        const res = await sharedFetch('get-my-payslips', { params: { page, pageSize } });
        dispatch({ type: FETCH_MY_PAYSLIPS_SUCCESS, payload: res });
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch({ type: FETCH_MY_PAYSLIPS_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};

// GET shared/get-my-payslip?payrollChildId= -> data: { periodName, startDate, endDate, paymentDate, employeeNumber,
//   employeeName, basicSalary, totalAllowances, grossPay, totalDeductions, netPay,
//   earnings: [ { label, amount } ], deductions: [ { label, amount } ] }
export const fetchMyPayslipDetailData = (payrollChildId) => async (dispatch) => {
    dispatch({ type: FETCH_MY_PAYSLIP_DETAIL_REQUEST });
    try {
        const res = await sharedFetch('get-my-payslip', { params: { payrollChildId } });
        dispatch({ type: FETCH_MY_PAYSLIP_DETAIL_SUCCESS, payload: res.data });
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch({ type: FETCH_MY_PAYSLIP_DETAIL_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};
// GET shared/my-payslip-pdf/{payrollChildId}?download=false -> PDF (own approved payslips only). Plain helper, not a Redux action.
export const fetchMyPayslipPdf = async (payrollChildId, download = false) => {
    try {
        const response = await fetch(`${baseUrl}/shared/my-payslip-pdf/${payrollChildId}?download=${download}`, { method: 'GET' });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Could not load the payslip (status ${response.status}).`);
        }
        const blob = await response.blob();
        const disposition = response.headers.get('Content-Disposition') || '';
        const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
        return { ok: true, blob, fileName: match ? decodeURIComponent(match[1]) : `Payslip-${payrollChildId}.pdf` };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
// GET shared/parent-list?search=&campusId=&status=All|Active|Pending|Inactive&children=All|With|Without&page=&pageSize=
// -> { totalRecords, data: [{ parentId, fullName, email, mobileNo, address, activeStatus, dateCreated, children: [...] }] }
// Read-only list for SRU, SRU Head, Admissions, Clinic and Super Admin. Plain helper, not a Redux action.
export const fetchParentList = async (params) => {
    try {
        const res = await sharedFetch('parent-list', { params });
        return { ok: true, data: res.data };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
// Parent List: manual creation and student linking (Admissions, SRU, SRU Head, Super Admin). Plain helpers, not Redux actions.
// Each returns { ok, data, error }; data = the API "data" (ParentActionResultDto, list of students, or link logs).
const parentCall = async (path, options) => {
    try {
        const res = await sharedFetch(path, options);
        return { ok: true, data: res.data };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
// POST shared/parent-create  { fname, mname, lname, email, mobileNo, provinceCode..homeStreet, studentIds: [], remarks }
export const createParentByStaff = (payload) => parentCall('parent-create', { method: 'POST', body: payload });
// POST shared/parent-resend-activation  { parentId }
export const resendParentActivation = (parentId) => parentCall('parent-resend-activation', { method: 'POST', body: { parentId } });
// GET shared/parent-linkable-students?search=  -> [{ studentId, fullName, studentNumber, lrn, campus, level, currentParentId, currentParentName }]
export const searchLinkableStudents = (search) => parentCall('parent-linkable-students', { params: { search } });
// POST shared/parent-link-student  { parentId, studentId, remarks }  (remarks required when the student moves from another parent)
export const linkStudentToParent = (payload) => parentCall('parent-link-student', { method: 'POST', body: payload });
// POST shared/parent-unlink-student  { parentId, studentId, remarks }  (remarks required)
export const unlinkStudentFromParent = (payload) => parentCall('parent-unlink-student', { method: 'POST', body: payload });
// GET shared/parent-link-logs?parentId=&studentId=
export const fetchParentLinkLogs = (params) => parentCall('parent-link-logs', { params });
// Employee accounts linked as parents (the employee's own login gets the ParentId). Unlink archives the parent record as DR.
// GET shared/parent-linkable-employees?search= -> [{ employeeId, userId, fullName, employeeNumber, email, mobileNo, linkedParentId }]
export const searchLinkableEmployees = (search) => parentCall('parent-linkable-employees', { params: { search } });
// POST shared/parent-link-employee { employeeId }
export const linkEmployeeAsParent = (employeeId) => parentCall('parent-link-employee', { method: 'POST', body: { employeeId } });
// POST shared/parent-unlink-employee { parentId, remarks }  (staff)
export const unlinkEmployeeParent = (parentId, remarks) => parentCall('parent-unlink-employee', { method: 'POST', body: { parentId, remarks } });
// POST shared/my-parent-link/unlink { parentId }  (the signed-in employee, their own account)
export const unlinkMyParentAccount = (parentId) => parentCall('my-parent-link/unlink', { method: 'POST', body: { parentId } });
// ── Profile photo (own account). The photo is a data URL ("data:image/jpeg;base64,...") or null. ──
// After a change, PROFILE_PHOTO_EVENT is fired on window with the new photo, so the sidebar updates at once.
export const PROFILE_PHOTO_EVENT = 'profile-photo-changed';
const announcePhoto = (photo) => window.dispatchEvent(new CustomEvent(PROFILE_PHOTO_EVENT, { detail: photo ?? null }));
// GET shared/profile-photo
export const fetchMyProfilePhoto = () => parentCall('profile-photo');
// POST shared/profile-photo (multipart "photo"): send the resized JPEG/PNG blob
export const uploadMyProfilePhoto = async (blob, fileName = 'profile.jpg') => {
    try {
        const body = new FormData();
        body.append('photo', blob, fileName);
        const response = await fetch(`${baseUrl}/shared/profile-photo`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${getToken()}` }, // no Content-Type: the browser sets the multipart boundary
            body,
        });
        const res = await sharedJson(response);
        announcePhoto(res.data?.photo);
        return { ok: true, data: res.data, message: res.message };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
// DELETE shared/profile-photo
export const deleteMyProfilePhoto = async () => {
    const res = await parentCall('profile-photo', { method: 'DELETE' });
    if (res.ok) announcePhoto(null);
    return res;
};
// ── Real-time chat (api/shared/chat/...). Plain helpers returning { ok, data, error }. ──
// Live updates arrive over the shared SignalR connection (GlobalFunction/SignalRListener.jsx), which re-fires them
// on window as these events so any page can listen:
//   CHAT_MESSAGE_EVENT  detail = ChatMessageDto        (a message was sent in one of my conversations)
//   CHAT_READ_EVENT     detail = { conversationId, userId, lastReadMessageId }
//   CHAT_RESYNC_EVENT   the connection came back: reload what is on screen
export const CHAT_MESSAGE_EVENT = 'chat-message';
export const CHAT_READ_EVENT = 'chat-read';
export const CHAT_RESYNC_EVENT = 'chat-resync';
// detail = { conversationId }: members, name or mute changed (reload the list; I may have been removed)
export const CHAT_CONVERSATION_EVENT = 'chat-conversation-updated';
// detail = { conversationId, messageId, reactions: [{ emoji, count, userIds, names }] }: a message's reactions changed
export const CHAT_REACTION_EVENT = 'chat-reaction';
// Reactions a message can get (the API accepts the same list)
export const CHAT_REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
// POST chat/messages/{id}/reactions { emoji } -> { conversationId, messageId, reactions } (same emoji again removes it)
export const reactToChatMessage = (messageId, emoji) => parentCall(`chat/messages/${messageId}/reactions`, { method: 'POST', body: { emoji } });
// POST chat/messages/{id}/forward { conversationIds, userIds } -> { conversations: [ChatConversationDto], failed: [{ conversationId, userId, error }] }
export const CHAT_FORWARD_MAX = 10;
export const forwardChatMessage = (messageId, conversationIds = [], userIds = []) =>
    parentCall(`chat/messages/${messageId}/forward`, { method: 'POST', body: { conversationIds, userIds } });
// GET chat/users?search=&page=&pageSize=  -> { users: [ChatUserDto], hasMore }
export const searchChatUsers = (search, page = 1, pageSize = 20) => parentCall('chat/users', { params: { search, page, pageSize } });
// GET chat/conversations -> [ChatConversationDto] newest first
// GET chat/conversations?skip=&take= -> ChatConversationDto[] newest first (paged; fewer than take = no more pages)
export const fetchChatConversations = (skip = 0, take = 20) => parentCall('chat/conversations', { params: { skip, take } });
// POST chat/conversations/direct { targetUserId } -> ChatConversationDto (existing DM or a new one)
export const openDirectConversation = (targetUserId) => parentCall('chat/conversations/direct', { method: 'POST', body: { targetUserId } });
// GET chat/conversations/{id}/messages?beforeMessageId=&pageSize= -> { messages (oldest first), hasMore, otherLastReadMessageId }
export const fetchChatMessages = (conversationId, beforeMessageId, pageSize = 30) =>
    parentCall(`chat/conversations/${conversationId}/messages`, { params: { beforeMessageId, pageSize } });
// POST chat/conversations/{id}/messages { body, clientMessageId, replyToMessageId } -> ChatMessageDto
export const sendChatMessage = (conversationId, body, clientMessageId, replyToMessageId = null) =>
    parentCall(`chat/conversations/${conversationId}/messages`, { method: 'POST', body: { body, clientMessageId, replyToMessageId } });
// POST chat/conversations/{id}/read { lastMessageId } -> { conversationId, lastReadMessageId, totalUnread }
export const markChatRead = (conversationId, lastMessageId) =>
    parentCall(`chat/conversations/${conversationId}/read`, { method: 'POST', body: { lastMessageId: lastMessageId ?? null } });
// GET chat/unread-count -> { totalUnread }
export const fetchChatUnreadCount = () => parentCall('chat/unread-count');
// GET chat/photos?userIds=1,2 -> { "1": "data:image/jpeg;base64,..." }
export const fetchChatPhotos = (userIds) => parentCall('chat/photos', { params: { userIds: (userIds || []).join(',') } });
// ── Chat attachments and groups ──
export const CHAT_MAX_FILE_BYTES = 10 * 1024 * 1024;
export const CHAT_FILE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv'];
// POST chat/conversations/{id}/attachments (multipart: file, caption, clientMessageId) -> ChatMessageDto
export const sendChatAttachment = async (conversationId, file, caption, clientMessageId, replyToMessageId = null) => {
    try {
        const body = new FormData();
        body.append('file', file, file.name);
        if (caption) body.append('caption', caption);
        if (clientMessageId) body.append('clientMessageId', clientMessageId);
        if (replyToMessageId) body.append('replyToMessageId', replyToMessageId);
        const response = await fetch(`${baseUrl}/shared/chat/conversations/${conversationId}/attachments`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${getToken()}` }, // the browser sets the multipart boundary
            body,
        });
        const res = await sharedJson(response);
        return { ok: true, data: res.data };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
// POST chat/conversations/group { title, memberUserIds } -> ChatConversationDto
export const createChatGroup = (title, memberUserIds) => parentCall('chat/conversations/group', { method: 'POST', body: { title, memberUserIds } });
// GET chat/conversations/{id}/members -> [ChatMemberDto]
export const fetchChatMembers = (conversationId) => parentCall(`chat/conversations/${conversationId}/members`);
// PUT chat/conversations/{id}/title { title } -> ChatConversationDto (group admin)
export const renameChatGroup = (conversationId, title) => parentCall(`chat/conversations/${conversationId}/title`, { method: 'PUT', body: { title } });
// POST chat/conversations/{id}/members { userIds } -> [ChatMemberDto] (group admin)
export const addChatGroupMembers = (conversationId, userIds) => parentCall(`chat/conversations/${conversationId}/members`, { method: 'POST', body: { userIds } });
// DELETE chat/conversations/{id}/members/{userId} -> [ChatMemberDto] (group admin)
export const removeChatGroupMember = (conversationId, userId) => parentCall(`chat/conversations/${conversationId}/members/${userId}`, { method: 'DELETE' });
// POST chat/conversations/{id}/members/{userId}/admin { isAdmin } -> [ChatMemberDto] (group admin)
export const setChatGroupAdmin = (conversationId, userId, isAdmin) => parentCall(`chat/conversations/${conversationId}/members/${userId}/admin`, { method: 'POST', body: { isAdmin } });
// POST chat/conversations/{id}/leave
export const leaveChatGroup = (conversationId) => parentCall(`chat/conversations/${conversationId}/leave`, { method: 'POST', body: {} });
// POST chat/conversations/{id}/mute { muted } -> ChatConversationDto
export const setChatMute = (conversationId, muted) => parentCall(`chat/conversations/${conversationId}/mute`, { method: 'POST', body: { muted } });
