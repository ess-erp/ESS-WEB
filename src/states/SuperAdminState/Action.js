import { getToken } from '../../services/tokenServices';
import {
    FETCH_USERS_REQUEST, FETCH_USERS_SUCCESS, FETCH_USERS_FAILURE,
    FETCH_USER_BY_ID_REQUEST, FETCH_USER_BY_ID_SUCCESS, FETCH_USER_BY_ID_FAILURE,
    CREATE_USER_REQUEST, CREATE_USER_SUCCESS, CREATE_USER_FAILURE,
    UPDATE_USER_REQUEST, UPDATE_USER_SUCCESS, UPDATE_USER_FAILURE,
    TOGGLE_USER_STATUS_REQUEST, TOGGLE_USER_STATUS_SUCCESS, TOGGLE_USER_STATUS_FAILURE,
    FETCH_ROLES_REQUEST, FETCH_ROLES_SUCCESS, FETCH_ROLES_FAILURE,
    FETCH_DEPARTMENTS_REQUEST, FETCH_DEPARTMENTS_SUCCESS, FETCH_DEPARTMENTS_FAILURE,
    FETCH_LOGIN_MONITOR_REQUEST, FETCH_LOGIN_MONITOR_SUCCESS, FETCH_LOGIN_MONITOR_FAILURE,
    RESET_USER_PASSWORD_REQUEST, RESET_USER_PASSWORD_SUCCESS, RESET_USER_PASSWORD_FAILURE
} from './ActionType';

const baseUrl = import.meta.env.VITE_BASE_URL;

/* =========================================================
   FETCH ALL USERS (Paginated & Searchable)
========================================================= */
export const fetchUsersRequest = () => ({ type: FETCH_USERS_REQUEST });
export const fetchUsersSuccess = (data) => ({ type: FETCH_USERS_SUCCESS, payload: data });
export const fetchUsersFailure = (error) => ({ type: FETCH_USERS_FAILURE, payload: error });

export const fetchUsers = (page = 1, pageSize = 10, search = '', departmentFilter = '', roleFilter = '', statusFilter = '') => async (dispatch) => {
    dispatch(fetchUsersRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/super-admin/users?page=${page}&pageSize=${pageSize}&search=${encodeURIComponent(search)}&department=${encodeURIComponent(departmentFilter)}&role=${encodeURIComponent(roleFilter)}&status=${encodeURIComponent(statusFilter)}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();
        dispatch(fetchUsersSuccess(res));
        return { ok: true, data: res.data ?? res };
    } catch (error) {
        dispatch(fetchUsersFailure(error.message));
        return { ok: false, error: error.message };
    }
};

/* =========================================================
   FETCH USER BY ID
========================================================= */
export const fetchUserByIdRequest = () => ({ type: FETCH_USER_BY_ID_REQUEST });
export const fetchUserByIdSuccess = (data) => ({ type: FETCH_USER_BY_ID_SUCCESS, payload: data });
export const fetchUserByIdFailure = (error) => ({ type: FETCH_USER_BY_ID_FAILURE, payload: error });

export const fetchUserById = (userId) => async (dispatch) => {
    dispatch(fetchUserByIdRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/super-admin/users/${userId}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();
        dispatch(fetchUserByIdSuccess(res));
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch(fetchUserByIdFailure(error.message));
        return { ok: false, error: error.message };
    }
};

/* =========================================================
   CREATE USER
========================================================= */
export const createUserRequest = () => ({ type: CREATE_USER_REQUEST });
export const createUserSuccess = (data) => ({ type: CREATE_USER_SUCCESS, payload: data });
export const createUserFailure = (error) => ({ type: CREATE_USER_FAILURE, payload: error });

export const createUser = (payload) => async (dispatch) => {
    dispatch(createUserRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/super-admin/users`;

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
        dispatch(createUserSuccess(res));
        return { ok: true, data: res.data, message: res.message };
    } catch (error) {
        dispatch(createUserFailure(error.message));
        return { ok: false, error: error.message };
    }
};

/* =========================================================
   UPDATE USER
========================================================= */
export const updateUserRequest = () => ({ type: UPDATE_USER_REQUEST });
export const updateUserSuccess = (data) => ({ type: UPDATE_USER_SUCCESS, payload: data });
export const updateUserFailure = (error) => ({ type: UPDATE_USER_FAILURE, payload: error });

export const updateUser = (userId, payload) => async (dispatch) => {
    dispatch(updateUserRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/super-admin/users/${userId}`;

        const response = await fetch(url, {
            method: 'PUT',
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
        dispatch(updateUserSuccess(res));
        return { ok: true, data: res.data, message: res.message };
    } catch (error) {
        dispatch(updateUserFailure(error.message));
        return { ok: false, error: error.message };
    }
};

/* =========================================================
   TOGGLE USER STATUS
========================================================= */
export const toggleUserStatusRequest = () => ({ type: TOGGLE_USER_STATUS_REQUEST });
export const toggleUserStatusSuccess = (data) => ({ type: TOGGLE_USER_STATUS_SUCCESS, payload: data });
export const toggleUserStatusFailure = (error) => ({ type: TOGGLE_USER_STATUS_FAILURE, payload: error });

export const toggleUserStatus = (userId) => async (dispatch) => {
    dispatch(toggleUserStatusRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/super-admin/users/${userId}/toggle-status`;

        const response = await fetch(url, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();
        dispatch(toggleUserStatusSuccess(res));
        return { ok: true, data: res.data, message: res.message };
    } catch (error) {
        dispatch(toggleUserStatusFailure(error.message));
        return { ok: false, error: error.message };
    }
};

/* =========================================================
   FETCH ALL ROLES
========================================================= */
export const fetchRolesRequest = () => ({ type: FETCH_ROLES_REQUEST });
export const fetchRolesSuccess = (data) => ({ type: FETCH_ROLES_SUCCESS, payload: data });
export const fetchRolesFailure = (error) => ({ type: FETCH_ROLES_FAILURE, payload: error });

export const fetchRoles = () => async (dispatch) => {
    dispatch(fetchRolesRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/super-admin/roles`;

        const response = await fetch(url, {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();
        dispatch(fetchRolesSuccess(res));
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch(fetchRolesFailure(error.message));
        return { ok: false, error: error.message };
    }
};

/* =========================================================
   FETCH ALL DEPARTMENTS
========================================================= */
export const fetchDepartmentsRequest = () => ({ type: FETCH_DEPARTMENTS_REQUEST });
export const fetchDepartmentsSuccess = (data) => ({ type: FETCH_DEPARTMENTS_SUCCESS, payload: data });
export const fetchDepartmentsFailure = (error) => ({ type: FETCH_DEPARTMENTS_FAILURE, payload: error });

export const fetchDepartments = () => async (dispatch) => {
    dispatch(fetchDepartmentsRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/super-admin/departments`;

        const response = await fetch(url, {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();
        dispatch(fetchDepartmentsSuccess(res));
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch(fetchDepartmentsFailure(error.message));
        return { ok: false, error: error.message };
    }
};

/* =========================================================
   LOGIN MONITOR (total users and who is online)
   GET super-admin/login-monitor -> { data: { totalUsers, activeUsers, onlineCount, onlineWindowMinutes,
     onlineUsers: [{ userId, fullname, email, roles, ipAddress, loggedInAt, lastActive }] } }
========================================================= */
export const fetchLoginMonitorRequest = () => ({ type: FETCH_LOGIN_MONITOR_REQUEST });
export const fetchLoginMonitorSuccess = (data) => ({ type: FETCH_LOGIN_MONITOR_SUCCESS, payload: data });
export const fetchLoginMonitorFailure = (error) => ({ type: FETCH_LOGIN_MONITOR_FAILURE, payload: error });

export const fetchLoginMonitor = () => async (dispatch) => {
    dispatch(fetchLoginMonitorRequest());
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/super-admin/login-monitor`, {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` }
        });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }
        const res = await response.json();
        dispatch(fetchLoginMonitorSuccess(res.data));
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch(fetchLoginMonitorFailure(error.message));
        return { ok: false, error: error.message };
    }
};

/* =========================================================
   ADMIN PASSWORD RESET (ERP + Google Workspace)
   POST super-admin/users/{userId}/reset-password  Body: { newPassword, confirmPassword }
========================================================= */
export const resetUserPasswordRequest = () => ({ type: RESET_USER_PASSWORD_REQUEST });
export const resetUserPasswordSuccess = (data) => ({ type: RESET_USER_PASSWORD_SUCCESS, payload: data });
export const resetUserPasswordFailure = (error) => ({ type: RESET_USER_PASSWORD_FAILURE, payload: error });

export const resetUserPassword = (userId, payload) => async (dispatch) => {
    dispatch(resetUserPasswordRequest());
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/super-admin/users/${userId}/reset-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(payload)
        });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }
        const res = await response.json();
        dispatch(resetUserPasswordSuccess(res));
        return { ok: true, message: res.message };
    } catch (error) {
        dispatch(resetUserPasswordFailure(error.message));
        return { ok: false, error: error.message };
    }
};
// ============================================================================
// User role management (UserRoleTable). Plain async helpers returning { ok, data, message }.
// The Super Admin API answers camelCase: { success, message, data }.
// ============================================================================
const roleCall = async (path, method = 'GET', body) => {
    try {
        const res = await fetch(`${baseUrl}/super-admin/${path}`, {
            method,
            headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || json?.success === false) {
            return { ok: false, data: null, message: json?.message || `Request failed (${res.status})` };
        }
        return { ok: true, data: json?.data, message: json?.message || '' };
    } catch (err) {
        return { ok: false, data: null, message: err.message };
    }
};

export const fetchRolesForAdmin = ({ status = 'active', search = '', page = 1, pageSize = 10 } = {}) =>
    roleCall(`user-roles?status=${status}&search=${encodeURIComponent(search)}&page=${page}&pageSize=${pageSize}`);
export const createRole = (body) => roleCall('user-roles', 'POST', body);
export const updateRole = (userRoleId, body) => roleCall(`user-roles/${userRoleId}`, 'POST', body);
export const setRoleStatus = (userRoleId, active) => roleCall(`user-roles/${userRoleId}/status?active=${active}`, 'POST');
// GET super-admin/employees -> [{ employeeId, employeeNumber, fname, mname, lname, fullName, campusId, activeStatus, linkedUserId, linkedUserEmail }]
// Employee dropdown of Create / Edit User. Plain helper, not a Redux action.
export const fetchEmployeesForAccounts = async () => {
    try {
        const response = await fetch(`${baseUrl}/super-admin/employees`, {
            method: 'GET',
            headers: { Authorization: `Bearer ${getToken()}` }
        });
        const res = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(res.message || `HTTP error! status: ${response.status}`);
        return { ok: true, data: res.data || [] };
    } catch (error) {
        return { ok: false, error: error.message, data: [] };
    }
};
