import {
    // COA
    FETCH_GET_COA_REQUEST, FETCH_GET_COA_SUCCESS, FETCH_GET_COA_FAILURE,
    FETCH_INSERT_COA_REQUEST, FETCH_INSERT_COA_SUCCESS, FETCH_INSERT_COA_FAILURE,
    FETCH_UPDATE_COA_REQUEST, FETCH_UPDATE_COA_SUCCESS, FETCH_UPDATE_COA_FAILURE,
    // COA Dropdowns
    FETCH_GET_COA_HEADER_REQUEST, FETCH_GET_COA_HEADER_SUCCESS, FETCH_GET_COA_HEADER_FAILURE,
    FETCH_GET_COA_GROUP_REQUEST, FETCH_GET_COA_GROUP_SUCCESS, FETCH_GET_COA_GROUP_FAILURE,
    FETCH_GET_COA_ACCOUNT_REQUEST, FETCH_GET_COA_ACCOUNT_SUCCESS, FETCH_GET_COA_ACCOUNT_FAILURE,
    FETCH_GET_COA_FLAT_REQUEST, FETCH_GET_COA_FLAT_SUCCESS, FETCH_GET_COA_FLAT_FAILURE,
    // COA Cashier
    FETCH_GET_COA_CASHIER_REQUEST, FETCH_GET_COA_CASHIER_SUCCESS, FETCH_GET_COA_CASHIER_FAILURE,
    FETCH_INSERT_COA_CASHIER_REQUEST, FETCH_INSERT_COA_CASHIER_SUCCESS, FETCH_INSERT_COA_CASHIER_FAILURE,
    // Cashier List
    FETCH_GET_CASHIER_LIST_REQUEST, FETCH_GET_CASHIER_LIST_SUCCESS, FETCH_GET_CASHIER_LIST_FAILURE,
    // Student Ledger
    FETCH_GET_STUDENT_LEDGER_REQUEST, FETCH_GET_STUDENT_LEDGER_SUCCESS, FETCH_GET_STUDENT_LEDGER_FAILURE,
    FETCH_GET_STUDENT_LEDGER_DETAIL_REQUEST, FETCH_GET_STUDENT_LEDGER_DETAIL_SUCCESS, FETCH_GET_STUDENT_LEDGER_DETAIL_FAILURE,
    FETCH_CREATE_STUDENT_LEDGER_REQUEST, FETCH_CREATE_STUDENT_LEDGER_SUCCESS, FETCH_CREATE_STUDENT_LEDGER_FAILURE,
    // Journal Entry
    FETCH_GET_JOURNAL_REQUEST, FETCH_GET_JOURNAL_SUCCESS, FETCH_GET_JOURNAL_FAILURE,
    FETCH_GET_JOURNAL_DETAIL_REQUEST, FETCH_GET_JOURNAL_DETAIL_SUCCESS, FETCH_GET_JOURNAL_DETAIL_FAILURE,
    FETCH_INSERT_JOURNAL_REQUEST, FETCH_INSERT_JOURNAL_SUCCESS, FETCH_INSERT_JOURNAL_FAILURE,
    FETCH_UPDATE_JOURNAL_REQUEST, FETCH_UPDATE_JOURNAL_SUCCESS, FETCH_UPDATE_JOURNAL_FAILURE,
    FETCH_EDIT_JOURNAL_AMOUNTS_REQUEST, FETCH_EDIT_JOURNAL_AMOUNTS_SUCCESS, FETCH_EDIT_JOURNAL_AMOUNTS_FAILURE,
    FETCH_POST_JOURNAL_REQUEST, FETCH_POST_JOURNAL_SUCCESS, FETCH_POST_JOURNAL_FAILURE,
    FETCH_UPDATE_JOURNAL_STATUS_REQUEST, FETCH_UPDATE_JOURNAL_STATUS_SUCCESS, FETCH_UPDATE_JOURNAL_STATUS_FAILURE,
} from './ActionType';
import { getToken } from '../../services/tokenServices';

const baseUrl = import.meta.env.VITE_BASE_URL;

// ─── helper ──────────────────────────────────────────────────────────────────
const authHeaders = (token) => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
});

// ============================================================================
// Chart of Accounts
// ============================================================================

export const fetchGetCoaRequest = () => ({ type: FETCH_GET_COA_REQUEST });
export const fetchGetCoaSuccess = (data) => ({ type: FETCH_GET_COA_SUCCESS, payload: data });
export const fetchGetCoaFailure = (error) => ({ type: FETCH_GET_COA_FAILURE, payload: error });

export const fetchGetCoaData = (page, pageSize, search) => async (dispatch) => {
    dispatch(fetchGetCoaRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            page: page,
            pageSize: pageSize,
            search: search || ''
        });
        const res = await fetch(`${baseUrl}/accounting/get-coa?${params}`, {
            method: 'GET', headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        const data = await res.json();
        dispatch(fetchGetCoaSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchGetCoaFailure(err.message));
        return { ok: false, err: err.message };
    }
};

export const fetchInsertCoaRequest = () => ({ type: FETCH_INSERT_COA_REQUEST });
export const fetchInsertCoaSuccess = (data) => ({ type: FETCH_INSERT_COA_SUCCESS, payload: data });
export const fetchInsertCoaFailure = (error) => ({ type: FETCH_INSERT_COA_FAILURE, payload: error });

export const fetchInsertCoaData = (formData) => async (dispatch) => {
    dispatch(fetchInsertCoaRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/insert-coa`, {
            method: 'POST', headers: authHeaders(token), body: JSON.stringify(formData),
        });
        const data = await res.json();
        dispatch(fetchInsertCoaSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchInsertCoaFailure(err.message));
        return { ok: false, err };
    }
};

export const fetchUpdateCoaRequest = () => ({ type: FETCH_UPDATE_COA_REQUEST });
export const fetchUpdateCoaSuccess = (data) => ({ type: FETCH_UPDATE_COA_SUCCESS, payload: data });
export const fetchUpdateCoaFailure = (error) => ({ type: FETCH_UPDATE_COA_FAILURE, payload: error });

export const fetchUpdateCoaData = (formData) => async (dispatch) => {
    dispatch(fetchUpdateCoaRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/update-coa`, {
            method: 'POST', headers: authHeaders(token), body: JSON.stringify(formData),
        });
        const data = await res.json();
        dispatch(fetchUpdateCoaSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchUpdateCoaFailure(err.message));
        return { ok: false, err };
    }
};

// ============================================================================
// COA Dropdowns  (header → group → account)
// ============================================================================

export const fetchGetCoaHeaderRequest = () => ({ type: FETCH_GET_COA_HEADER_REQUEST });
export const fetchGetCoaHeaderSuccess = (data) => ({ type: FETCH_GET_COA_HEADER_SUCCESS, payload: data });
export const fetchGetCoaHeaderFailure = (error) => ({ type: FETCH_GET_COA_HEADER_FAILURE, payload: error });

export const fetchGetCoaHeaderData = () => async (dispatch) => {
    dispatch(fetchGetCoaHeaderRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/get-coa-header`, {
            method: 'POST', headers: authHeaders(token),
        });
        const data = await res.json();
        dispatch(fetchGetCoaHeaderSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchGetCoaHeaderFailure(err.message));
        return { ok: false, err };
    }
};

export const fetchGetCoaGroupRequest = () => ({ type: FETCH_GET_COA_GROUP_REQUEST });
export const fetchGetCoaGroupSuccess = (data) => ({ type: FETCH_GET_COA_GROUP_SUCCESS, payload: data });
export const fetchGetCoaGroupFailure = (error) => ({ type: FETCH_GET_COA_GROUP_FAILURE, payload: error });

export const fetchGetCoaGroupData = (headerId) => async (dispatch) => {
    dispatch(fetchGetCoaGroupRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/get-coa-group?headerId=${headerId}`, {
            method: 'POST', headers: authHeaders(token),
        });
        const data = await res.json();
        dispatch(fetchGetCoaGroupSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchGetCoaGroupFailure(err.message));
        return { ok: false, err };
    }
};

export const fetchGetCoaAccountRequest = () => ({ type: FETCH_GET_COA_ACCOUNT_REQUEST });
export const fetchGetCoaAccountSuccess = (data) => ({ type: FETCH_GET_COA_ACCOUNT_SUCCESS, payload: data });
export const fetchGetCoaAccountFailure = (error) => ({ type: FETCH_GET_COA_ACCOUNT_FAILURE, payload: error });

export const fetchGetCoaAccountData = (groupId, normalBalance = null) => async (dispatch) => {
    dispatch(fetchGetCoaAccountRequest());
    try {
        const token = getToken();
        let url = `${baseUrl}/accounting/get-coa-account?groupId=${groupId}`;
        if (normalBalance) {
            url += `&normalBalance=${normalBalance}`;
        }
        const res = await fetch(url, {
            method: 'POST', headers: authHeaders(token),
        });
        const data = await res.json();
        dispatch(fetchGetCoaAccountSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchGetCoaAccountFailure(err.message));
        return { ok: false, err };
    }
};

// Flat account list — used in journal entry line dropdowns
export const fetchGetCoaFlatRequest = () => ({ type: FETCH_GET_COA_FLAT_REQUEST });
export const fetchGetCoaFlatSuccess = (data) => ({ type: FETCH_GET_COA_FLAT_SUCCESS, payload: data });
export const fetchGetCoaFlatFailure = (error) => ({ type: FETCH_GET_COA_FLAT_FAILURE, payload: error });

export const fetchGetCoaFlatData = () => async (dispatch) => {
    dispatch(fetchGetCoaFlatRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/get-coa-flat`, {
            method: 'GET', headers: authHeaders(token),
        });
        const data = await res.json();
        dispatch(fetchGetCoaFlatSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchGetCoaFlatFailure(err.message));
        return { ok: false, err };
    }
};

// ============================================================================
// COA Cashier Assignment
// ============================================================================

export const fetchGetCoaCashierRequest = () => ({ type: FETCH_GET_COA_CASHIER_REQUEST });
export const fetchGetCoaCashierSuccess = (data) => ({ type: FETCH_GET_COA_CASHIER_SUCCESS, payload: data });
export const fetchGetCoaCashierFailure = (error) => ({ type: FETCH_GET_COA_CASHIER_FAILURE, payload: error });

export const fetchGetCoaCashierData = (page, pageSize, search) => async (dispatch) => {
    dispatch(fetchGetCoaCashierRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            page: page,
            pageSize: pageSize,
            search: search || ''
        });
        const res = await fetch(`${baseUrl}/accounting/get-coa-cashier-list?${params}`, {
            method: 'GET', headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        const response = await res.json();
        console.log(response);
        dispatch(fetchGetCoaCashierSuccess(response));
        return { ok: true, data: response.data, totalRecords: response.totalRecords };
    } catch (err) {
        dispatch(fetchGetCoaCashierFailure(err.message));
        return { ok: false, err: err.message };
    }
};

export const fetchInsertCoaCashierRequest = () => ({ type: FETCH_INSERT_COA_CASHIER_REQUEST });
export const fetchInsertCoaCashierSuccess = (data) => ({ type: FETCH_INSERT_COA_CASHIER_SUCCESS, payload: data });
export const fetchInsertCoaCashierFailure = (error) => ({ type: FETCH_INSERT_COA_CASHIER_FAILURE, payload: error });

export const fetchInsertCoaCashierData = (formData) => async (dispatch) => {
    dispatch(fetchInsertCoaCashierRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/insert-coa-cashier`, {
            method: 'POST', headers: authHeaders(token), body: JSON.stringify(formData),
        });
        const data = await res.json();
        dispatch(fetchInsertCoaCashierSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchInsertCoaCashierFailure(err.message));
        return { ok: false, err };
    }
};

// ============================================================================
// Cashier List Dropdown
// ============================================================================

export const fetchGetCashierListRequest = () => ({ type: FETCH_GET_CASHIER_LIST_REQUEST });
export const fetchGetCashierListSuccess = (data) => ({ type: FETCH_GET_CASHIER_LIST_SUCCESS, payload: data });
export const fetchGetCashierListFailure = (error) => ({ type: FETCH_GET_CASHIER_LIST_FAILURE, payload: error });

export const fetchGetCashierListData = () => async (dispatch) => {
    dispatch(fetchGetCashierListRequest());
    try {
        const token = getToken();
        // GET (the API endpoint is [HttpGet]; a POST returned 405 and the cashier dropdowns stayed empty)
        const res = await fetch(`${baseUrl}/accounting/get-cashier-list`, {
            method: 'GET', headers: authHeaders(token),
        });
        if (!res.ok) throw new Error(`Could not load the cashier list (HTTP ${res.status}).`);
        const data = await res.json();
        dispatch(fetchGetCashierListSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchGetCashierListFailure(err.message));
        return { ok: false, err };
    }
};

// ============================================================================
// Student Ledger
// ============================================================================

export const fetchGetStudentLedgerRequest = () => ({ type: FETCH_GET_STUDENT_LEDGER_REQUEST });
export const fetchGetStudentLedgerSuccess = (data) => ({ type: FETCH_GET_STUDENT_LEDGER_SUCCESS, payload: data });
export const fetchGetStudentLedgerFailure = (error) => ({ type: FETCH_GET_STUDENT_LEDGER_FAILURE, payload: error });

export const fetchGetStudentLedger = (page, pageSize, search, studentId = null) => async (dispatch) => {
    dispatch(fetchGetStudentLedgerRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            page: page,
            pageSize: pageSize,
            search: search || ''
        });
        if (studentId) params.append('studentId', studentId);
        const url = `${baseUrl}/accounting/get-student-ledger?${params}`;
        const res = await fetch(url, { method: 'GET', headers: { 'Authorization': `Bearer ${token}` } });
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        const data = await res.json();
        dispatch(fetchGetStudentLedgerSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchGetStudentLedgerFailure(err.message));
        return { ok: false, err: err.message };
    }
};

export const fetchGetStudentLedgerDetailRequest = () => ({ type: FETCH_GET_STUDENT_LEDGER_DETAIL_REQUEST });
export const fetchGetStudentLedgerDetailSuccess = (data) => ({ type: FETCH_GET_STUDENT_LEDGER_DETAIL_SUCCESS, payload: data });
export const fetchGetStudentLedgerDetailFailure = (error) => ({ type: FETCH_GET_STUDENT_LEDGER_DETAIL_FAILURE, payload: error });

export const fetchGetStudentLedgerDetail = (ledgerMasterId) => async (dispatch) => {
    dispatch(fetchGetStudentLedgerDetailRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/get-student-ledger-detail/${ledgerMasterId}`, {
            method: 'POST', headers: authHeaders(token),
        });
        const data = await res.json();
        dispatch(fetchGetStudentLedgerDetailSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchGetStudentLedgerDetailFailure(err.message));
        return { ok: false, err };
    }
};

export const fetchCreateStudentLedgerRequest = () => ({ type: FETCH_CREATE_STUDENT_LEDGER_REQUEST });
export const fetchCreateStudentLedgerSuccess = (data) => ({ type: FETCH_CREATE_STUDENT_LEDGER_SUCCESS, payload: data });
export const fetchCreateStudentLedgerFailure = (error) => ({ type: FETCH_CREATE_STUDENT_LEDGER_FAILURE, payload: error });

export const fetchCreateStudentLedger = (formData) => async (dispatch) => {
    dispatch(fetchCreateStudentLedgerRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/create-student-ledger`, {
            method: 'POST', headers: authHeaders(token), body: JSON.stringify(formData),
        });
        const data = await res.json();
        dispatch(fetchCreateStudentLedgerSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchCreateStudentLedgerFailure(err.message));
        return { ok: false, err };
    }
};

// ============================================================================
// Journal Entry
// ============================================================================

export const fetchGetJournalRequest = () => ({ type: FETCH_GET_JOURNAL_REQUEST });
export const fetchGetJournalSuccess = (data) => ({ type: FETCH_GET_JOURNAL_SUCCESS, payload: data });
export const fetchGetJournalFailure = (error) => ({ type: FETCH_GET_JOURNAL_FAILURE, payload: error });

export const fetchGetJournalData = (page, pageSize, search, userId, userType, calendarId) => async (dispatch) => {
    dispatch(fetchGetJournalRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            page: page,
            pageSize: pageSize
        });
        if (search) params.append('search', search);
        if (userId) params.append('userId', userId);
        if (userType) params.append('userType', userType);
        if (calendarId) params.append('calendarId', calendarId);
        
        const res = await fetch(`${baseUrl}/accounting/get-journal-entries?${params}`, { 
            method: 'GET', 
            headers: { 'Authorization': `Bearer ${token}` } 
        });
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        const data = await res.json();
        dispatch(fetchGetJournalSuccess(data));
        return { ok: true, data: data.Data || data.data, totalRecords: data.TotalRecords || data.totalRecords };
    } catch (err) {
        dispatch(fetchGetJournalFailure(err.message));
        return { ok: false, err: err.message };
    }
};

export const fetchGetJournalDetailRequest = () => ({ type: FETCH_GET_JOURNAL_DETAIL_REQUEST });
export const fetchGetJournalDetailSuccess = (data) => ({ type: FETCH_GET_JOURNAL_DETAIL_SUCCESS, payload: data });
export const fetchGetJournalDetailFailure = (error) => ({ type: FETCH_GET_JOURNAL_DETAIL_FAILURE, payload: error });

export const fetchGetJournalDetailData = (journalId) => async (dispatch) => {
    dispatch(fetchGetJournalDetailRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/get-journal-detail/${journalId}`, {
            method: 'GET', 
            headers: authHeaders(token),
        });
        const data = await res.json();
        dispatch(fetchGetJournalDetailSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchGetJournalDetailFailure(err.message));
        return { ok: false, err };
    }
};

export const fetchInsertJournalRequest = () => ({ type: FETCH_INSERT_JOURNAL_REQUEST });
export const fetchInsertJournalSuccess = (data) => ({ type: FETCH_INSERT_JOURNAL_SUCCESS, payload: data });
export const fetchInsertJournalFailure = (error) => ({ type: FETCH_INSERT_JOURNAL_FAILURE, payload: error });

export const fetchInsertJournalData = (formData) => async (dispatch) => {
    dispatch(fetchInsertJournalRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/insert-journal`, {
            method: 'POST', headers: authHeaders(token), body: JSON.stringify(formData),
        });
        const data = await res.json();
        dispatch(fetchInsertJournalSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchInsertJournalFailure(err.message));
        return { ok: false, err };
    }
};

export const fetchUpdateJournalRequest = () => ({ type: FETCH_UPDATE_JOURNAL_REQUEST });
export const fetchUpdateJournalSuccess = (data) => ({ type: FETCH_UPDATE_JOURNAL_SUCCESS, payload: data });
export const fetchUpdateJournalFailure = (error) => ({ type: FETCH_UPDATE_JOURNAL_FAILURE, payload: error });

export const fetchUpdateJournalData = (formData) => async (dispatch) => {
    dispatch(fetchUpdateJournalRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/update-journal-entry`, {
            method: 'POST', headers: authHeaders(token), body: JSON.stringify(formData),
        });
        const data = await res.json();
        dispatch(fetchUpdateJournalSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchUpdateJournalFailure(err.message));
        return { ok: false, err };
    }
};

export const fetchEditJournalAmountsRequest = () => ({ type: FETCH_EDIT_JOURNAL_AMOUNTS_REQUEST });
export const fetchEditJournalAmountsSuccess = (data) => ({ type: FETCH_EDIT_JOURNAL_AMOUNTS_SUCCESS, payload: data });
export const fetchEditJournalAmountsFailure = (error) => ({ type: FETCH_EDIT_JOURNAL_AMOUNTS_FAILURE, payload: error });

export const fetchEditJournalAmountsData = (formData) => async (dispatch) => {
    dispatch(fetchEditJournalAmountsRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/edit-journal-amounts`, {
            method: 'POST', 
            headers: authHeaders(token), 
            body: JSON.stringify(formData),
        });
        const data = await res.json();
        dispatch(fetchEditJournalAmountsSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchEditJournalAmountsFailure(err.message));
        return { ok: false, err };
    }
};

export const fetchPostJournalRequest = () => ({ type: FETCH_POST_JOURNAL_REQUEST });
export const fetchPostJournalSuccess = (data) => ({ type: FETCH_POST_JOURNAL_SUCCESS, payload: data });
export const fetchPostJournalFailure = (error) => ({ type: FETCH_POST_JOURNAL_FAILURE, payload: error });

export const fetchPostJournalData = (journalId) => async (dispatch) => {
    dispatch(fetchPostJournalRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/post-journal-entry`, {
            method: 'POST', 
            headers: authHeaders(token), 
            body: JSON.stringify({ journalId }),
        });
        const data = await res.json();
        dispatch(fetchPostJournalSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchPostJournalFailure(err.message));
        return { ok: false, err };
    }
};

// ============================================================================
// Update Journal Status (Unified: Post/Approve/Decline)
// Y = Post Journal, C = Approve Cancellation, D = Decline Cancellation
// ============================================================================

export const fetchUpdateJournalStatusRequest = () => ({ type: FETCH_UPDATE_JOURNAL_STATUS_REQUEST });
export const fetchUpdateJournalStatusSuccess = (data) => ({ type: FETCH_UPDATE_JOURNAL_STATUS_SUCCESS, payload: data });
export const fetchUpdateJournalStatusFailure = (error) => ({ type: FETCH_UPDATE_JOURNAL_STATUS_FAILURE, payload: error });

export const fetchUpdateJournalStatusData = (journalId, statusAction, modifiedByUserId) => async (dispatch) => {
    dispatch(fetchUpdateJournalStatusRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/update-journal-status?modifiedByUserId=${modifiedByUserId}`, {
            method: 'POST', 
            headers: authHeaders(token), 
            body: JSON.stringify({ 
                journalId, 
                statusAction 
            }),
        });
        const data = await res.json();
        dispatch(fetchUpdateJournalStatusSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchUpdateJournalStatusFailure(err.message));
        return { ok: false, err };
    }
};

// ── Edit Journal Lines ────────────────────────────────────────────────────────
import { FETCH_EDIT_JOURNAL_LINES_REQUEST, FETCH_EDIT_JOURNAL_LINES_SUCCESS, FETCH_EDIT_JOURNAL_LINES_FAILURE } from './ActionType';

export const fetchEditJournalLinesRequest = () => ({ type: FETCH_EDIT_JOURNAL_LINES_REQUEST });
export const fetchEditJournalLinesSuccess = (data) => ({ type: FETCH_EDIT_JOURNAL_LINES_SUCCESS, payload: data });
export const fetchEditJournalLinesFailure = (error) => ({ type: FETCH_EDIT_JOURNAL_LINES_FAILURE, payload: error });

export const fetchEditJournalLinesData = (payload) => async (dispatch) => {
    dispatch(fetchEditJournalLinesRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/edit-journal-lines`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(payload),
        });
        const data = await res.json();
        dispatch(fetchEditJournalLinesSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchEditJournalLinesFailure(err.message));
        return { ok: false, err };
    }
};

// ============================================================================
// SI Series
// ============================================================================
import {
    FETCH_GET_SI_SERIES_REQUEST, FETCH_GET_SI_SERIES_SUCCESS, FETCH_GET_SI_SERIES_FAILURE,
    FETCH_INSERT_SI_SERIES_REQUEST, FETCH_INSERT_SI_SERIES_SUCCESS, FETCH_INSERT_SI_SERIES_FAILURE,
    FETCH_GET_ROBOT_CASHIER_REQUEST, FETCH_GET_ROBOT_CASHIER_SUCCESS, FETCH_GET_ROBOT_CASHIER_FAILURE,
    FETCH_INSERT_ROBOT_CASHIER_REQUEST, FETCH_INSERT_ROBOT_CASHIER_SUCCESS, FETCH_INSERT_ROBOT_CASHIER_FAILURE,
    // Cashier Transaction Journal
    FETCH_GET_CASHIER_TRANSACTIONS_REQUEST, FETCH_GET_CASHIER_TRANSACTIONS_SUCCESS, FETCH_GET_CASHIER_TRANSACTIONS_FAILURE,
    FETCH_POST_CASHIER_JOURNAL_REQUEST, FETCH_POST_CASHIER_JOURNAL_SUCCESS, FETCH_POST_CASHIER_JOURNAL_FAILURE,
} from './ActionType';

export const fetchGetSiSeriesRequest = () => ({ type: FETCH_GET_SI_SERIES_REQUEST });
export const fetchGetSiSeriesSuccess = (data) => ({ type: FETCH_GET_SI_SERIES_SUCCESS, payload: data });
export const fetchGetSiSeriesFailure = (error) => ({ type: FETCH_GET_SI_SERIES_FAILURE, payload: error });

export const fetchGetSiSeriesData = (page, pageSize, search) => async (dispatch) => {
    dispatch(fetchGetSiSeriesRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            page: page,
            pageSize: pageSize,
            search: search || ''
        });
        const res = await fetch(`${baseUrl}/accounting/get-si-series?${params}`, {
            method: 'GET', headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        const data = await res.json();
        dispatch(fetchGetSiSeriesSuccess(data));
        return { ok: true, data: data.Data, totalRecords: data.TotalRecords };
    } catch (err) {
        dispatch(fetchGetSiSeriesFailure(err.message));
        return { ok: false, err: err.message };
    }
};

export const fetchInsertSiSeriesRequest = () => ({ type: FETCH_INSERT_SI_SERIES_REQUEST });
export const fetchInsertSiSeriesSuccess = (data) => ({ type: FETCH_INSERT_SI_SERIES_SUCCESS, payload: data });
export const fetchInsertSiSeriesFailure = (error) => ({ type: FETCH_INSERT_SI_SERIES_FAILURE, payload: error });

export const fetchInsertSiSeriesData = (formData) => async (dispatch) => {
    dispatch(fetchInsertSiSeriesRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/insert-si-series`, {
            method: 'POST', headers: authHeaders(token), body: JSON.stringify(formData),
        });
        const data = await res.json();
        dispatch(fetchInsertSiSeriesSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchInsertSiSeriesFailure(err.message));
        return { ok: false, err };
    }
};

// ============================================================================
// Robot Cashier Assignment
// ============================================================================

export const fetchGetRobotCashierRequest = () => ({ type: FETCH_GET_ROBOT_CASHIER_REQUEST });
export const fetchGetRobotCashierSuccess = (data) => ({ type: FETCH_GET_ROBOT_CASHIER_SUCCESS, payload: data });
export const fetchGetRobotCashierFailure = (error) => ({ type: FETCH_GET_ROBOT_CASHIER_FAILURE, payload: error });

export const fetchGetRobotCashierData = () => async (dispatch) => {
    dispatch(fetchGetRobotCashierRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/get-robot-cashier`, {
            method: 'POST', headers: authHeaders(token),
        });
        const data = await res.json();
        console.log(data);
        dispatch(fetchGetRobotCashierSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchGetRobotCashierFailure(err.message));
        return { ok: false, err };
    }
};

export const fetchInsertRobotCashierRequest = () => ({ type: FETCH_INSERT_ROBOT_CASHIER_REQUEST });
export const fetchInsertRobotCashierSuccess = (data) => ({ type: FETCH_INSERT_ROBOT_CASHIER_SUCCESS, payload: data });
export const fetchInsertRobotCashierFailure = (error) => ({ type: FETCH_INSERT_ROBOT_CASHIER_FAILURE, payload: error });

export const fetchInsertRobotCashierData = (formData) => async (dispatch) => {
    dispatch(fetchInsertRobotCashierRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/insert-robot-cashier`, {
            method: 'POST', headers: authHeaders(token), body: JSON.stringify(formData),
        });
        const data = await res.json();
        dispatch(fetchInsertRobotCashierSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchInsertRobotCashierFailure(err.message));
        return { ok: false, err };
    }
};

// ============================================================================
// Cashier Transaction Journal (Auto-generated from cashier payments)
// ============================================================================

export const fetchGetCashierTransactionsRequest = () => ({ type: FETCH_GET_CASHIER_TRANSACTIONS_REQUEST });
export const fetchGetCashierTransactionsSuccess = (data) => ({ type: FETCH_GET_CASHIER_TRANSACTIONS_SUCCESS, payload: data });
export const fetchGetCashierTransactionsFailure = (error) => ({ type: FETCH_GET_CASHIER_TRANSACTIONS_FAILURE, payload: error });

export const fetchGetCashierTransactionsData = (page, pageSize, search, dateFrom, dateTo, status) => async (dispatch) => {
    dispatch(fetchGetCashierTransactionsRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            page: page,
            pageSize: pageSize,
            search: search || ''
        });
        if (dateFrom) params.append('dateFrom', dateFrom);
        if (dateTo) params.append('dateTo', dateTo);
        if (status) params.append('status', status);
        const res = await fetch(`${baseUrl}/accounting/get-cashier-transactions?${params}`, { 
            method: 'GET', 
            headers: { 'Authorization': `Bearer ${token}` } 
        });
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        const data = await res.json();
        dispatch(fetchGetCashierTransactionsSuccess(data));
        return { ok: true, data: data.data, totalRecords: data.totalRecords };
    } catch (err) {
        dispatch(fetchGetCashierTransactionsFailure(err.message));
        return { ok: false, err: err.message };
    }
};

export const fetchPostCashierJournalRequest = () => ({ type: FETCH_POST_CASHIER_JOURNAL_REQUEST });
export const fetchPostCashierJournalSuccess = (data) => ({ type: FETCH_POST_CASHIER_JOURNAL_SUCCESS, payload: data });
export const fetchPostCashierJournalFailure = (error) => ({ type: FETCH_POST_CASHIER_JOURNAL_FAILURE, payload: error });

export const fetchPostCashierJournalData = (formData) => async (dispatch) => {
    dispatch(fetchPostCashierJournalRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/post-cashier-journal`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(formData),
        });
        const data = await res.json();
        dispatch(fetchPostCashierJournalSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchPostCashierJournalFailure(err.message));
        return { ok: false, err };
    }
};

// ============================================================================
// Templates / Fees (migrated from Finance)
// ============================================================================
import {
    FETCH_TEMPLATE_TABLE_DATA_REQUEST, FETCH_TEMPLATE_TABLE_DATA_SUCCESS, FETCH_TEMPLATE_TABLE_DATA_FAILURE,
    FETCH_UPDATE_TEMPLATE_REQUEST, FETCH_UPDATE_TEMPLATE_SUCCESS, FETCH_UPDATE_TEMPLATE_FAILURE,
    FETCH_LIST_OF_USER_DATA_REQUEST, FETCH_LIST_OF_USER_DATA_SUCCESS, FETCH_LIST_OF_USER_DATA_FAILURE,
    FETCH_INSERT_OR_SERIES_DATA_REQUEST, FETCH_INSERT_OR_SERIES_DATA_SUCCESS, FETCH_INSERT_OR_SERIES_DATA_FAILURE,
    FETCH_INSERT_TABLE_OF_FEES_DATA_REQUEST, FETCH_INSERT_TABLE_OF_FEES_DATA_SUCCESS, FETCH_INSERT_TABLE_OF_FEES_DATA_FAILURE,
    FETCH_INSERT_TUITION_FEE_DATA_REQUEST, FETCH_INSERT_TUITION_FEE_DATA_SUCCESS, FETCH_INSERT_TUITION_FEE_DATA_FAILURE,
    FETCH_INSERT_MISCELLANEOUS_DATA_REQUEST, FETCH_INSERT_MISCELLANEOUS_DATA_SUCCESS, FETCH_INSERT_MISCELLANEOUS_DATA_FAILURE,
} from './ActionType';

// ── Template Table Data ──────────────────────────────────────────────────────

export const fetchTemplateTableDataRequest = () => ({ type: FETCH_TEMPLATE_TABLE_DATA_REQUEST });
export const fetchTemplateTableDataSuccess = (data) => ({ type: FETCH_TEMPLATE_TABLE_DATA_SUCCESS, payload: data });
export const fetchTemplateTableDataFailure = (error) => ({ type: FETCH_TEMPLATE_TABLE_DATA_FAILURE, payload: error });

export const fetchTemplateTableData = (selectedStatus, page = 1, pageSize = 10, search = '') => async (dispatch) => {
    dispatch(fetchTemplateTableDataRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            status: selectedStatus,
            page: page,
            pageSize: pageSize,
            search: search
        });
        const res = await fetch(`${baseUrl}/accounting/get-templates?${params}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        const data = await res.json();
        dispatch(fetchTemplateTableDataSuccess(data));
        return { ok: true, data: data.data || data, totalRecords: data.totalRecords || data.length };
    } catch (err) {
        dispatch(fetchTemplateTableDataFailure(err.message));
        return { ok: false, err: err.message };
    }
};

// ── Update Template ──────────────────────────────────────────────────────────

export const fetchUpdateTemplateRequest = () => ({ type: FETCH_UPDATE_TEMPLATE_REQUEST });
export const fetchUpdateTemplateSuccess = (data) => ({ type: FETCH_UPDATE_TEMPLATE_SUCCESS, payload: data });
export const fetchUpdateTemplateFailure = (error) => ({ type: FETCH_UPDATE_TEMPLATE_FAILURE, payload: error });

export const fetchUpdateTemplateData = (formData) => async (dispatch) => {
    dispatch(fetchUpdateTemplateRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/update-template`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(formData),
        });
        const data = await res.json();
        dispatch(fetchUpdateTemplateSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchUpdateTemplateFailure(err.message));
        return { ok: false, err };
    }
};

// ── List of Users ────────────────────────────────────────────────────────────

export const fetchListOfUserDataRequest = () => ({ type: FETCH_LIST_OF_USER_DATA_REQUEST });
export const fetchListOfUserDataSuccess = (data) => ({ type: FETCH_LIST_OF_USER_DATA_SUCCESS, payload: data });
export const fetchListOfUserDataFailure = (error) => ({ type: FETCH_LIST_OF_USER_DATA_FAILURE, payload: error });

export const fetchListOfUserData = () => async (dispatch) => {
    dispatch(fetchListOfUserDataRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/get-users`, {
            method: 'POST',
            headers: authHeaders(token),
        });
        const data = await res.json();
        dispatch(fetchListOfUserDataSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchListOfUserDataFailure(err.message));
        return { ok: false, err };
    }
};

// ── Insert OR Series ─────────────────────────────────────────────────────────

export const fetchInsertOrSeriesDataRequest = () => ({ type: FETCH_INSERT_OR_SERIES_DATA_REQUEST });
export const fetchInsertOrSeriesDataSuccess = (data) => ({ type: FETCH_INSERT_OR_SERIES_DATA_SUCCESS, payload: data });
export const fetchInsertOrSeriesDataFailure = (error) => ({ type: FETCH_INSERT_OR_SERIES_DATA_FAILURE, payload: error });

export const fetchInsertOrSeriesData = (formData) => async (dispatch) => {
    dispatch(fetchInsertOrSeriesDataRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/insert-or-series`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(formData),
        });
        const data = await res.json();
        dispatch(fetchInsertOrSeriesDataSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchInsertOrSeriesDataFailure(err.message));
        return { ok: false, err };
    }
};

// ── Insert Table of Fees ─────────────────────────────────────────────────────

export const fetchInsertTableOfFeesDataRequest = () => ({ type: FETCH_INSERT_TABLE_OF_FEES_DATA_REQUEST });
export const fetchInsertTableOfFeesDataSuccess = (data) => ({ type: FETCH_INSERT_TABLE_OF_FEES_DATA_SUCCESS, payload: data });
export const fetchInsertTableOfFeesDataFailure = (error) => ({ type: FETCH_INSERT_TABLE_OF_FEES_DATA_FAILURE, payload: error });

export const fetchInsertTableOfFeesData = (formData) => async (dispatch) => {
    dispatch(fetchInsertTableOfFeesDataRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/insert-table-of-fees`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(formData),
        });
        const data = await res.json();
        dispatch(fetchInsertTableOfFeesDataSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchInsertTableOfFeesDataFailure(err.message));
        return { ok: false, err };
    }
};

// ── Insert Tuition Fee ───────────────────────────────────────────────────────

export const fetchInsertTuitionFeeDataRequest = () => ({ type: FETCH_INSERT_TUITION_FEE_DATA_REQUEST });
export const fetchInsertTuitionFeeDataSuccess = (data) => ({ type: FETCH_INSERT_TUITION_FEE_DATA_SUCCESS, payload: data });
export const fetchInsertTuitionFeeDataFailure = (error) => ({ type: FETCH_INSERT_TUITION_FEE_DATA_FAILURE, payload: error });

export const fetchInsertTuitionFeeData = (formData) => async (dispatch) => {
    dispatch(fetchInsertTuitionFeeDataRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/insert-tuition-fee`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(formData),
        });
        const data = await res.json();
        dispatch(fetchInsertTuitionFeeDataSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchInsertTuitionFeeDataFailure(err.message));
        return { ok: false, err };
    }
};

// ── Insert Miscellaneous Fee ─────────────────────────────────────────────────

export const fetchInsertMiscellaneousDataRequest = () => ({ type: FETCH_INSERT_MISCELLANEOUS_DATA_REQUEST });
export const fetchInsertMiscellaneousDataSuccess = (data) => ({ type: FETCH_INSERT_MISCELLANEOUS_DATA_SUCCESS, payload: data });
export const fetchInsertMiscellaneousDataFailure = (error) => ({ type: FETCH_INSERT_MISCELLANEOUS_DATA_FAILURE, payload: error });

export const fetchInsertMiscellaneousData = (formData) => async (dispatch) => {
    dispatch(fetchInsertMiscellaneousDataRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/insert-miscellaneous`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(formData),
        });
        // A rejected template (400/500) comes back as text with the reason
        const text = await res.text();
        let data = null;
        try { data = text ? JSON.parse(text) : null; } catch { data = null; }
        if (!res.ok) {
            const message = (data && (data.message || data.Message)) || text || `Could not save the template (status ${res.status}).`;
            dispatch(fetchInsertMiscellaneousDataFailure(message));
            return { ok: false, error: message };
        }
        dispatch(fetchInsertMiscellaneousDataSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchInsertMiscellaneousDataFailure(err.message));
        return { ok: false, err };
    }
};


// ============================================================================
// Transaction Types / COA Assignment (New)
// ============================================================================
import {
    FETCH_GET_TRANSACTION_TYPES_REQUEST, FETCH_GET_TRANSACTION_TYPES_SUCCESS, FETCH_GET_TRANSACTION_TYPES_FAILURE,
    FETCH_CREATE_TRANSACTION_TYPES_REQUEST, FETCH_CREATE_TRANSACTION_TYPES_SUCCESS, FETCH_CREATE_TRANSACTION_TYPES_FAILURE,
    FETCH_UPDATE_TRANSACTION_TYPES_REQUEST, FETCH_UPDATE_TRANSACTION_TYPES_SUCCESS, FETCH_UPDATE_TRANSACTION_TYPES_FAILURE,
    FETCH_DELETE_TRANSACTION_TYPES_REQUEST, FETCH_DELETE_TRANSACTION_TYPES_SUCCESS, FETCH_DELETE_TRANSACTION_TYPES_FAILURE,
} from './ActionType';

// ── Get Transaction Types ────────────────────────────────────────────────────

export const fetchGetTransactionTypesRequest = () => ({ type: FETCH_GET_TRANSACTION_TYPES_REQUEST });
export const fetchGetTransactionTypesSuccess = (data) => ({ type: FETCH_GET_TRANSACTION_TYPES_SUCCESS, payload: data });
export const fetchGetTransactionTypesFailure = (error) => ({ type: FETCH_GET_TRANSACTION_TYPES_FAILURE, payload: error });

export const fetchGetTransactionTypes = (page = 1, pageSize = 10, schoolYear = '', campusId = null) => async (dispatch) => {
    dispatch(fetchGetTransactionTypesRequest());
    try {
        const token = getToken();
        const queryParams = new URLSearchParams({
            page: page.toString(),
            pageSize: pageSize.toString(),
            schoolYear: schoolYear,
        });
        
        if (campusId !== null && campusId !== undefined) {
            queryParams.append('campusId', campusId.toString());
        }
        
        const res = await fetch(`${baseUrl}/accounting/get-transaction-types?${queryParams}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        const data = await res.json();
        dispatch(fetchGetTransactionTypesSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchGetTransactionTypesFailure(err.message));
        return { ok: false, err: err.message };
    }
};

// ── Create Transaction Types ─────────────────────────────────────────────────

export const fetchCreateTransactionTypesRequest = () => ({ type: FETCH_CREATE_TRANSACTION_TYPES_REQUEST });
export const fetchCreateTransactionTypesSuccess = (data) => ({ type: FETCH_CREATE_TRANSACTION_TYPES_SUCCESS, payload: data });
export const fetchCreateTransactionTypesFailure = (error) => ({ type: FETCH_CREATE_TRANSACTION_TYPES_FAILURE, payload: error });

export const fetchCreateTransactionTypes = (payload) => async (dispatch) => {
    dispatch(fetchCreateTransactionTypesRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/create-transaction-types`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(payload),
        });
        const data = await res.json();
        dispatch(fetchCreateTransactionTypesSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchCreateTransactionTypesFailure(err.message));
        return { ok: false, err };
    }
};

// ── Update Transaction Types ─────────────────────────────────────────────────

export const fetchUpdateTransactionTypesRequest = () => ({ type: FETCH_UPDATE_TRANSACTION_TYPES_REQUEST });
export const fetchUpdateTransactionTypesSuccess = (data) => ({ type: FETCH_UPDATE_TRANSACTION_TYPES_SUCCESS, payload: data });
export const fetchUpdateTransactionTypesFailure = (error) => ({ type: FETCH_UPDATE_TRANSACTION_TYPES_FAILURE, payload: error });

export const fetchUpdateTransactionTypes = (id, payload) => async (dispatch) => {
    dispatch(fetchUpdateTransactionTypesRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/update-transaction-types/${id}`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(payload),
        });
        const data = await res.json();
        dispatch(fetchUpdateTransactionTypesSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchUpdateTransactionTypesFailure(err.message));
        return { ok: false, err };
    }
};

// ── Delete Transaction Types ─────────────────────────────────────────────────

export const fetchDeleteTransactionTypesRequest = () => ({ type: FETCH_DELETE_TRANSACTION_TYPES_REQUEST });
export const fetchDeleteTransactionTypesSuccess = (data) => ({ type: FETCH_DELETE_TRANSACTION_TYPES_SUCCESS, payload: data });
export const fetchDeleteTransactionTypesFailure = (error) => ({ type: FETCH_DELETE_TRANSACTION_TYPES_FAILURE, payload: error });

export const fetchDeleteTransactionTypes = (id) => async (dispatch) => {
    dispatch(fetchDeleteTransactionTypesRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/delete-transaction-types/${id}`, {
            method: 'DELETE',
            headers: authHeaders(token),
        });
        const data = await res.json();
        dispatch(fetchDeleteTransactionTypesSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchDeleteTransactionTypesFailure(err.message));
        return { ok: false, err };
    }
};



// ============================================================================
// Student Ledger — SOA / Statement of Account
// ============================================================================
import {
    FETCH_STUDENT_LEDGER_REQUEST,   FETCH_STUDENT_LEDGER_SUCCESS,   FETCH_STUDENT_LEDGER_FAILURE,
    FETCH_ALL_STUDENT_LEDGERS_REQUEST, FETCH_ALL_STUDENT_LEDGERS_SUCCESS, FETCH_ALL_STUDENT_LEDGERS_FAILURE,
    POST_LEDGER_TRANSACTION_REQUEST,  POST_LEDGER_TRANSACTION_SUCCESS,  POST_LEDGER_TRANSACTION_FAILURE,
    VOID_LEDGER_TRANSACTION_REQUEST,  VOID_LEDGER_TRANSACTION_SUCCESS,  VOID_LEDGER_TRANSACTION_FAILURE,
} from './ActionType';

// ── fetchStudentLedgerByStudentId ─────────────────────────────────────────────
// Returns the master summary (StudentLedgerMasterTable) and all child
// transactions (StudentLedgerChildTable) for a single student's SOA.
// Endpoint: GET /accounting/get-student-ledger-by-student/:studentId

export const fetchStudentLedgerRequest = () => ({ type: FETCH_STUDENT_LEDGER_REQUEST });
export const fetchStudentLedgerSuccess = (data) => ({ type: FETCH_STUDENT_LEDGER_SUCCESS, payload: data });
export const fetchStudentLedgerFailure = (error) => ({ type: FETCH_STUDENT_LEDGER_FAILURE, payload: error });

export const fetchStudentLedgerByStudentId = (studentId) => async (dispatch) => {
    dispatch(fetchStudentLedgerRequest());
    try {
        const token = getToken();
        // GET (the endpoint is [HttpGet]; the POST returned 405 and the Statement of Account showed no transactions)
        const res = await fetch(`${baseUrl}/accounting/get-student-ledger-by-student/${studentId}`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        if (!res.ok) {
            const text = await res.text().catch(() => '');
            throw new Error(text || `Could not load the student ledger (status ${res.status}).`);
        }
        const data = await res.json();
        dispatch(fetchStudentLedgerSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchStudentLedgerFailure(err.message));
        return { ok: false, err };
    }
};

// ── fetchAllStudentLedgers ────────────────────────────────────────────────────
// Returns a paginated list of all StudentLedgerMasterTable records for the
// data table view (with optional filters: calendarId, levelId, search, status).
// Endpoint: POST /accounting/get-all-student-ledgers

export const fetchAllStudentLedgersRequest = () => ({ type: FETCH_ALL_STUDENT_LEDGERS_REQUEST });
export const fetchAllStudentLedgersSuccess = (data) => ({ type: FETCH_ALL_STUDENT_LEDGERS_SUCCESS, payload: data });
export const fetchAllStudentLedgersFailure = (error) => ({ type: FETCH_ALL_STUDENT_LEDGERS_FAILURE, payload: error });

export const fetchAllStudentLedgers = (filters = {}) => async (dispatch) => {
    dispatch(fetchAllStudentLedgersRequest());
    try {
        const token = getToken();
        const {
            page      = 1,
            pageSize  = 10,
            search    = '',
            calendarId = null,
            levelId    = null,
            activeStatus = null,
        } = filters;

        const params = new URLSearchParams({
            page:     page.toString(),
            pageSize: pageSize.toString(),
            search:   search ?? '',
        });
        if (calendarId)   params.append('calendarId',   calendarId.toString());
        if (levelId)      params.append('levelId',      levelId.toString());
        if (activeStatus) params.append('activeStatus', activeStatus);

        const res = await fetch(`${baseUrl}/accounting/get-all-student-ledgers?${params}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        const data = await res.json();
        dispatch(fetchAllStudentLedgersSuccess(data));
        return { ok: true, data: data.Data || data.data || data, totalRecords: data.TotalRecords || data.totalRecords || 0 };
    } catch (err) {
        dispatch(fetchAllStudentLedgersFailure(err.message));
        return { ok: false, err: err.message };
    }
};

// ── postLedgerTransaction ─────────────────────────────────────────────────────
// Inserts a new debit or credit entry into StudentLedgerChildTable and
// recalculates the running balance + master totals on the backend.
// Endpoint: POST /accounting/post-ledger-transaction
//
// Payload shape (maps to StudentLedgerChildTable fields):
// {
//   StudentLedgerMasterId : number,
//   TransactionDate       : string (ISO date),
//   TransactionType       : string,   // e.g. "Tuition Fee", "Payment"
//   OrChildId             : number | null,
//   OrNumberUsed          : string,
//   ReferenceNo           : string,
//   Description           : string,
//   Debit                 : number,
//   Credit                : number,
//   CreatedByUserId       : number,
// }

export const postLedgerTransactionRequest = () => ({ type: POST_LEDGER_TRANSACTION_REQUEST });
export const postLedgerTransactionSuccess = (data) => ({ type: POST_LEDGER_TRANSACTION_SUCCESS, payload: data });
export const postLedgerTransactionFailure = (error) => ({ type: POST_LEDGER_TRANSACTION_FAILURE, payload: error });

export const postLedgerTransaction = (transactionData) => async (dispatch) => {
    dispatch(postLedgerTransactionRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/post-ledger-transaction`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(transactionData),
        });
        const data = await res.json();
        dispatch(postLedgerTransactionSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(postLedgerTransactionFailure(err.message));
        return { ok: false, err };
    }
};

// ── voidLedgerTransaction ─────────────────────────────────────────────────────
// Sets a StudentLedgerChildTable row's ActiveStatus to 'V' (voided) and
// reverses its effect on the master balance.
// Endpoint: POST /accounting/void-ledger-transaction
//
// Payload: { StudentLedgerChildId: number, VoidReason: string, VoidedByUserId: number }

export const voidLedgerTransactionRequest = () => ({ type: VOID_LEDGER_TRANSACTION_REQUEST });
export const voidLedgerTransactionSuccess = (data) => ({ type: VOID_LEDGER_TRANSACTION_SUCCESS, payload: data });
export const voidLedgerTransactionFailure = (error) => ({ type: VOID_LEDGER_TRANSACTION_FAILURE, payload: error });

export const voidLedgerTransaction = (childId, reason, voidedByUserId) => async (dispatch) => {
    dispatch(voidLedgerTransactionRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/void-ledger-transaction`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({
                StudentLedgerChildId: childId,
                VoidReason:           reason,
                VoidedByUserId:       voidedByUserId,
            }),
        });
        const data = await res.json();
        dispatch(voidLedgerTransactionSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(voidLedgerTransactionFailure(err.message));
        return { ok: false, err };
    }
};

// ============================================================================
// Financial Report
// ============================================================================
import {
    FETCH_FINANCIAL_REPORT_REQUEST,
    FETCH_FINANCIAL_REPORT_SUCCESS,
    FETCH_FINANCIAL_REPORT_FAILURE,
} from './ActionType';

export const fetchFinancialReportRequest = () => ({ type: FETCH_FINANCIAL_REPORT_REQUEST });
export const fetchFinancialReportSuccess = (data) => ({ type: FETCH_FINANCIAL_REPORT_SUCCESS, payload: data });
export const fetchFinancialReportFailure = (error) => ({ type: FETCH_FINANCIAL_REPORT_FAILURE, payload: error });

// Whole report for the Export button (not stored in Redux, so the table on screen keeps its page)
// -> { ok, data: { Summary, Data, TotalRecords } } | { ok: false, error }
export const fetchFinancialReportForExport = async (reportType, filters = {}) => {
    try {
        const token = getToken();
        const params = new URLSearchParams({ reportType, page: '1', pageSize: '1000' });
        if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
        if (filters.dateTo) params.append('dateTo', filters.dateTo);
        if (filters.asOfDate) params.append('asOfDate', filters.asOfDate);
        if (filters.calendarId) params.append('calendarId', filters.calendarId);
        if (filters.includeUnposted) params.append('includeUnposted', 'true');
        const res = await fetch(`${baseUrl}/accounting/get-financial-report?${params}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) {
            const text = await res.text().catch(() => '');
            let message = text;
            try { message = JSON.parse(text)?.message || text; } catch { /* plain text */ }
            return { ok: false, error: message || `Could not load the report (status ${res.status}).` };
        }
        return { ok: true, data: await res.json() };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
// reportType: 'daily-collection' | 'aging' | 'income'
// filters:    { dateFrom: string, dateTo: string, page, pageSize }
// Endpoint:   GET /accounting/get-financial-report
export const fetchFinancialReport = (reportType, filters = {}) => async (dispatch) => {
    dispatch(fetchFinancialReportRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            reportType: reportType,
            page: (filters.page ?? 1).toString(),
            pageSize: (filters.pageSize ?? 10).toString()
        });
        if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
        if (filters.dateTo) params.append('dateTo', filters.dateTo);
        // Aging of Accounts: point-in-time As of Date and optional school year
        if (filters.asOfDate) params.append('asOfDate', filters.asOfDate);
        if (filters.calendarId) params.append('calendarId', filters.calendarId);
        // Income Statement: also count unposted (pending) journal entries
        if (filters.includeUnposted) params.append('includeUnposted', 'true');
        const res = await fetch(`${baseUrl}/accounting/get-financial-report?${params}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) {
            const text = await res.text().catch(() => '');
            let message = text;
            try { message = JSON.parse(text)?.message || text; } catch { /* plain text */ }
            throw new Error(message || `Could not load the report (status ${res.status}).`);
        }
        const data = await res.json();
        dispatch(fetchFinancialReportSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchFinancialReportFailure(err.message));
        return { ok: false, err: err.message };
    }
};


// ============================================================================
// General Ledger Actions
// ============================================================================

export const fetchGeneralLedgerRequest = () => ({ type: 'FETCH_GENERAL_LEDGER_REQUEST' });
export const fetchGeneralLedgerSuccess = (data) => ({ type: 'FETCH_GENERAL_LEDGER_SUCCESS', payload: data });
export const fetchGeneralLedgerFailure = (error) => ({ type: 'FETCH_GENERAL_LEDGER_FAILURE', payload: error });

// fetchGeneralLedger — paginated, filterable general ledger list (positional parameters)
// Returns GL entries with search, date range, account, and school year filtering
// Endpoint: GET /accounting/get-general-ledger?page=&pageSize=&search=&schoolYearId=&accountId=&dateFrom=&dateTo=
export const fetchGeneralLedger = (
    page = 1,
    pageSize = 10,
    search = '',
    schoolYearId = null,
    accountId = null,
    dateFrom = null,
    dateTo = null
) => async (dispatch) => {
    dispatch(fetchGeneralLedgerRequest());
    try {
        const token = getToken();
        let url = `${baseUrl}/accounting/get-general-ledger?page=${page}&pageSize=${pageSize}&search=${encodeURIComponent(search ?? '')}`;
        if (schoolYearId) url += `&schoolYearId=${schoolYearId}`;
        if (accountId) url += `&accountId=${accountId}`;
        if (dateFrom) url += `&dateFrom=${encodeURIComponent(dateFrom)}`;
        if (dateTo) url += `&dateTo=${encodeURIComponent(dateTo)}`;

        const res = await fetch(url, {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${res.status}`);
        }

        const data = await res.json();
        dispatch(fetchGeneralLedgerSuccess(data));
        return {
            ok: true,
            data: data.data ?? data,
            summary: data.summary ?? null,
            totalRecords: data.totalRecords ?? 0,
        };
    } catch (err) {
        dispatch(fetchGeneralLedgerFailure(err.message));
        return { ok: false, error: err.message };
    }
};


// ══════════════════════════════════════════════════════════════════════════════
// PAYROLL APPROVAL ACTIONS
// ══════════════════════════════════════════════════════════════════════════════
// User Role: Accounting (userRoleId = 18)
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Fetch Payroll Approval Table
 * @param {number} page - Page number
 * @param {number} pageSize - Items per page
 * @param {string} search - Search term
 * @param {string} status - Status filter
 */
export const fetchPayrollApprovalTable = (page = 1, pageSize = 10, search = '', status = '') => async (dispatch) => {
    try {
        const token = getToken();
        const url = `${baseUrl}/accounting/get-payroll-approval-list?page=${page}&pageSize=${pageSize}&search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`;
        
        const response = await fetch(url, {
            method: 'GET',
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        return { ok: true, data: data.data, totalRecords: data.totalCount ?? data.totalRecords ?? 0 };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};

/**
 * Approve Payroll Record
 * @param {number} periodId - Payroll period ID
 * @param {string} remarks - Optional approval remarks
 */
export const approvePayrollRecord = (periodId, remarks = '') => async (dispatch) => {
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/accounting/approve-payroll`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json', 
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ periodId, remarks })
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        return { ok: true, message: data.message };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};

/**
 * Reject Payroll Record
 * @param {number} periodId - Payroll period ID
 * @param {string} reason - Rejection reason (required)
 */
export const rejectPayrollRecord = (periodId, reason) => async (dispatch) => {
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/accounting/reject-payroll`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json', 
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ periodId, reason })
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        return { ok: true, message: data.message };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
// fetchGeneralLedgerDetail: read-only journal detail for the General Ledger "View" modal
export const fetchGeneralLedgerDetail = (journalId) => async () => {
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/get-general-ledger-detail/${journalId}`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            throw new Error(errorData.Message || errorData.message || `HTTP error! status: ${res.status}`);
        }
        return { ok: true, data: await res.json() };
    } catch (err) {
        return { ok: false, err: err.message };
    }
};
// ============================================================================
// Cash and Bank Reconciliation
// Every call returns { ok, data, message }. Rule failures come back as 200 with data.Ok === false.
// ============================================================================
const bankReconCall = async (path, method = 'GET', body = null) => {
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/accounting/${path}`, {
            method,
            headers: authHeaders(token),
            body: body ? JSON.stringify(body) : undefined,
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
            return { ok: false, data, message: data?.Message || data?.message || `Request failed (${res.status})` };
        }
        if (data && typeof data === 'object' && !Array.isArray(data) && data.Ok === false) {
            return { ok: false, data, message: data.Message || 'The request was not completed.' };
        }
        return { ok: true, data, message: data?.Message || '' };
    } catch (err) {
        return { ok: false, data: null, message: err.message };
    }
};

export const fetchAccountingSettings = () => async () => bankReconCall('get-accounting-settings');
export const fetchSaveAccountingSettings = (settings) => async () => bankReconCall('save-accounting-settings', 'POST', settings);
export const fetchBankAccounts = (activeOnly = true) => async () => bankReconCall(`get-bank-accounts?activeOnly=${activeOnly}`);
export const fetchSaveBankAccount = (body) => async () => bankReconCall('save-bank-account', 'POST', body);
export const fetchUndepositedItems = () => async () => bankReconCall('get-undeposited-items');
export const fetchBankDeposits = (bankAccountId = null) => async () => bankReconCall(`get-bank-deposits${bankAccountId ? `?bankAccountId=${bankAccountId}` : ''}`);
export const fetchCreateBankDeposit = (body) => async () => bankReconCall('create-bank-deposit', 'POST', body);
export const fetchSaveBankStatement = (body) => async () => bankReconCall('save-bank-statement', 'POST', body);
export const fetchBankStatements = (bankAccountId = null) => async () => bankReconCall(`get-bank-statements${bankAccountId ? `?bankAccountId=${bankAccountId}` : ''}`);
export const fetchBankReconciliations = (bankAccountId = null, status = '') =>
    async () => bankReconCall(`get-bank-reconciliations?${bankAccountId ? `bankAccountId=${bankAccountId}&` : ''}status=${status}`);
export const fetchCreateBankReconciliation = (body) => async () => bankReconCall('create-bank-reconciliation', 'POST', body);
export const fetchBankReconWorkspace = (reconId) => async () => bankReconCall(`get-bank-recon-workspace/${reconId}`);
export const fetchAutoMatchBankRecon = (reconId) => async () => bankReconCall(`auto-match-bank-recon/${reconId}`, 'POST');
export const fetchMatchStatementLine = (body) => async () => bankReconCall('match-statement-line', 'POST', body);
export const fetchUnmatchStatementLine = (reconId, statementLineId) =>
    async () => bankReconCall(`unmatch-statement-line?reconId=${reconId}&statementLineId=${statementLineId}`, 'POST');
export const fetchSaveReconItem = (body) => async () => bankReconCall('save-recon-item', 'POST', body);
export const fetchDeleteReconItem = (itemId) => async () => bankReconCall(`delete-recon-item/${itemId}`, 'POST');
export const fetchPendingTransfers = () => async () => bankReconCall('get-pending-transfers');
export const fetchSubmitBankRecon = (reconId) => async () => bankReconCall(`submit-bank-recon/${reconId}`, 'POST');
export const fetchReturnBankRecon = (reconId, remarks = '') =>
    async () => bankReconCall(`return-bank-recon/${reconId}?remarks=${encodeURIComponent(remarks)}`, 'POST');
export const fetchApproveBankRecon = (reconId) => async () => bankReconCall(`approve-bank-recon/${reconId}`, 'POST');

// ============================================================================
// Accounts Payable and Check Vouchers (same { ok, data, message } contract as bank reconciliation)
// ============================================================================
const apQuery = ({ status = '', supplierId = null, search = '' } = {}) =>
    `status=${encodeURIComponent(status || '')}${supplierId ? `&supplierId=${supplierId}` : ''}&search=${encodeURIComponent(search || '')}`;
export const fetchApSuppliers = () => async () => bankReconCall('ap-suppliers');
export const fetchApBills = (filters) => async () => bankReconCall(`ap-bills?${apQuery(filters)}`);
export const fetchSaveDirectApBill = (body) => async () => bankReconCall('save-direct-ap-bill', 'POST', body);
export const fetchApBillPaidOutside = (body) => async () => bankReconCall('ap-bill-paid-outside', 'POST', body);
export const fetchVoidApBill = (body) => async () => bankReconCall('void-ap-bill', 'POST', body);
export const fetchApBillDueDate = (body) => async () => bankReconCall('ap-bill-due-date', 'POST', body);
export const fetchCheckVouchers = (filters) => async () => bankReconCall(`check-vouchers?${apQuery(filters)}`);
export const fetchCheckVoucher = (cvId) => async () => bankReconCall(`check-voucher/${cvId}`);
export const fetchSaveCheckVoucher = (body) => async () => bankReconCall('save-check-voucher', 'POST', body);
// action: submit | return | approve | release | cancel | void
export const fetchCheckVoucherAction = (action, cvId, body = {}) => async () => bankReconCall(`${action}-check-voucher/${cvId}`, 'POST', body);

// GET /accounting/school-years -> [{ CalendarId, SchoolYear, IsActive }] from the School Calendar, newest first
// GET accounting/miscellaneous/{miscId}/lines -> [{ MiscChildId, FeeName, CreditCoaChildId, AccountCode, AccountName }]
export const fetchMiscellaneousLines = async (miscId) => {
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/accounting/miscellaneous/${miscId}/lines`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        });
        if (!response.ok) {
            const text = await response.text().catch(() => "");
            return { ok: false, error: text || `Could not load the fee lines (status ${response.status}).`, data: [] };
        }
        const data = await response.json();
        return { ok: true, data: Array.isArray(data) ? data : [] };
    } catch (error) {
        return { ok: false, error: error.message, data: [] };
    }
};
// POST accounting/miscellaneous/{miscId}/accounts { lines: [{ miscChildId, creditCoaChildId }] } (every line needs an account)
export const saveMiscellaneousAccounts = async (miscId, lines) => {
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/accounting/miscellaneous/${miscId}/accounts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ lines }),
        });
        if (!response.ok) {
            const text = await response.text().catch(() => "");
            return { ok: false, error: text || `Could not save the accounts (status ${response.status}).` };
        }
        return { ok: true };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
export const fetchAccountingSchoolYears = async () => {
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/accounting/school-years`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        });
        if (!response.ok) throw new Error(`Could not load the school years (status ${response.status}).`);
        const data = await response.json();
        return { ok: true, data: Array.isArray(data) ? data : [] };
    } catch (error) {
        return { ok: false, error: error.message, data: [] };
    }
};