import {
    FETCH_RETURNEE_OLD_STUDENT_REQUEST, FETCH_RETURNEE_OLD_STUDENT_SUCCESS, FETCH_RETURNEE_OLD_STUDENT_FAILURE,
    FETCH_STUDENTBYID_REQUEST, FETCH_STUDENTBYID_SUCCESS, FETCH_STUDENTBYID_FAILURE,
    FETCH_UPDATE_STUDENT_FORM_REQUEST, FETCH_UPDATE_STUDENT_FORM_SUCCESS, FETCH_UPDATE_STUDENT_FORM_FAILURE,
    FETCH_LISTOFSTUDENTTABLE_REQUEST, FETCH_LISTOFSTUDENTTABLE_SUCCESS, FETCH_LISTOFSTUDENTTABLE_FAILURE,
    FETCH_INSERT_STUDENT_ENROLLMENT_REQUEST, FETCH_INSERT_STUDENT_ENROLLMENT_SUCCESS, FETCH_INSERT_STUDENT_ENROLLMENT_FAILURE,
    FETCH_LIST_OF_TUITION_FEE_REQUEST, FETCH_LIST_OF_TUITION_FEE_SUCCESS, FETCH_LIST_OF_TUITION_FEE_FAILURE,
    FETCH_INSERT_OVER_THE_COUNTER_PAYMENT_REQUEST, FETCH_INSERT_OVER_THE_COUNTER_PAYMENT_SUCCESS, FETCH_INSERT_OVER_THE_COUNTER_PAYMENT_FAILURE,
    FETCH_STUDENT_STATUS_REQUEST, FETCH_STUDENT_STATUS_SUCCESS, FETCH_STUDENT_STATUS_FAILURE,
    FETCH_PAYMENT_TRANSACTION_TYPE_REQUEST, FETCH_PAYMENT_TRANSACTION_TYPE_SUCCESS, FETCH_PAYMENT_TRANSACTION_TYPE_FAILURE,
    // FETCH_STUDENT_OR_NUMBER_REQUEST, FETCH_STUDENT_OR_NUMBER_SUCCESS, FETCH_STUDENT_OR_NUMBER_FAILURE,
    FETCH_INSERT_PAYMENT_REQUEST, FETCH_INSERT_PAYMENT_SUCCESS, FETCH_INSERT_PAYMENT_FAILURE,
    FETCH_PARENT_TRANSACTION_HISTORY_REQUEST, FETCH_PARENT_TRANSACTION_HISTORY_SUCCESS,FETCH_PARENT_TRANSACTION_HISTORY_FAILURE,
    FETCH_STUDENT_PENDING_TRANSACTION_REQUEST, FETCH_STUDENT_PENDING_TRANSACTION_SUCCESS, FETCH_STUDENT_PENDING_TRANSACTION_FAILURE,
    FETCH_GET_MISC_BREAKDOWN_REQUEST, FETCH_GET_MISC_BREAKDOWN_SUCCESS, FETCH_GET_MISC_BREAKDOWN_FAILURE,
    FETCH_SI_SERIES_REQUEST, FETCH_SI_SERIES_SUCCESS, FETCH_SI_SERIES_FAILURE,
    FETCH_PARENT_ADDRESS_REQUEST, FETCH_PARENT_ADDRESS_SUCCESS, FETCH_PARENT_ADDRESS_FAILURE,
} from "./ActionType";

import { getToken } from "../../services/tokenServices";

const baseUrl = import.meta.env.VITE_BASE_URL;

export const fetchReturneeOldStudentRequest = () => ({ type: FETCH_RETURNEE_OLD_STUDENT_REQUEST });
export const fetchReturneeOldStudentSuccess = (data) => ({ type: FETCH_RETURNEE_OLD_STUDENT_SUCCESS, payload: data });
export const fetchReturneeOldStudentFailure = (error) => ({ type: FETCH_RETURNEE_OLD_STUDENT_FAILURE, payload: error });

export const fetchReturneeOldStudentData = (userId, status) => async (dispatch) => {
    dispatch(fetchReturneeOldStudentRequest());

    try {
        const token = getToken();
        const url = `${baseUrl}/parent/returnee-old-student?userId=${userId}&status=${status}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        });

        const res = await response.json();

        dispatch(fetchReturneeOldStudentSuccess(res));
        return { ok: true, data: res.data };
    }
    catch (error) {
        dispatch(fetchReturneeOldStudentFailure(error.message));
        return { ok: false, error };
    }
};


// STUDENT BY ID
export const fetchStudentByIdRequest = () => ({ type: FETCH_STUDENTBYID_REQUEST });
export const fetchStudentByIdSuccess = (data) => ({ type: FETCH_STUDENTBYID_SUCCESS, payload: data });
export const fetchStudentByIdFailure = (error) => ({ type: FETCH_STUDENTBYID_FAILURE, payload: error });

export const fetchStudentByIdData = (appId) => async (dispatch) => {
    dispatch(fetchStudentByIdRequest());

    try {
        const token = getToken();
        const url = `${baseUrl}/parent/get-student-data-by-appid?appId=${appId}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        });

        const res = await response.json();
        console.log(res);

        dispatch(fetchStudentByIdSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchStudentByIdFailure(error.message));
        return { ok: false, error };
    }
};


// UPDATE STUDENT FORM
export const fetchUpdateStudentFormRequest = () => ({ type: FETCH_UPDATE_STUDENT_FORM_REQUEST });
export const fetchUpdateStudentFormSuccess = (data) => ({ type: FETCH_UPDATE_STUDENT_FORM_SUCCESS, payload: data });
export const fetchUpdateStudentFormFailure = (error) => ({ type: FETCH_UPDATE_STUDENT_FORM_FAILURE, payload: error });

export const fetchUpdateStudentFormData = (formData) => async (dispatch) => {
    dispatch(fetchUpdateStudentFormRequest());

    try {
        const token = getToken();
        const url = `${baseUrl}/parent/update-student-data-form`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(formData),
        });

        const res = await response.json();

        dispatch(fetchUpdateStudentFormSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchUpdateStudentFormFailure(error.message));
        return { ok: false, error };
    }
};


// LIST OF STUDENT TABLE
export const fetchListOfStudentTableRequest = () => ({ type: FETCH_LISTOFSTUDENTTABLE_REQUEST });
export const fetchListOfStudentTableSuccess = (data) => ({ type: FETCH_LISTOFSTUDENTTABLE_SUCCESS, payload: data });
export const fetchListOfStudentTableFailure = (error) => ({ type: FETCH_LISTOFSTUDENTTABLE_FAILURE, payload: error });

export const fetchListOfStudentTableData = (userId, type, page, pageSize, search) => async (dispatch) => {
    dispatch(fetchListOfStudentTableRequest());

    try {
        const token = getToken();
        const url = `${baseUrl}/parent/list-of-studenttable?userId=${userId}&type=${type}&page=${page}&pageSize=${pageSize}&search=${search}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        });

        const res = await response.json();
        console.log(res);

        dispatch(fetchListOfStudentTableSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchListOfStudentTableFailure(error));
        return { ok: false, error };
    }
};


// INSERT STUDENT ENROLLMENT
export const fetchInsertStudentEnrollmentRequest = () => ({ type: FETCH_INSERT_STUDENT_ENROLLMENT_REQUEST });
export const fetchInsertStudentEnrollmentSuccess = (data) => ({ type: FETCH_INSERT_STUDENT_ENROLLMENT_SUCCESS, payload: data });
export const fetchInsertStudentEnrollmentFailure = (error) => ({ type: FETCH_INSERT_STUDENT_ENROLLMENT_FAILURE, payload: error });

export const fetchInsertStudentEnrollmentData = (formData) => async (dispatch) => {
    dispatch(fetchInsertStudentEnrollmentRequest());

    try {
        const token = getToken();
        const url = `${baseUrl}/parent/insert-student-enrollment`;

        const response =  await fetch(url, {
            method: 'POST',
            headers: {
                // Don't set Content-Type when sending FormData - browser sets it automatically with boundary
                'Authorization': `Bearer ${token}`,
            },
            body: formData, // Send FormData directly, not JSON.stringify
        });

        console.log(response);

        const res = await response.json();

        dispatch(fetchInsertStudentEnrollmentSuccess(res));
        return { ok: true, data: res.data };
    }
    catch (error) {
        dispatch(fetchInsertStudentEnrollmentFailure(error.message));
        return { ok: false, error };
    }
};


// TUITION FEE
export const fetchListOfTuitionFeeRequest = () => ({ type: FETCH_LIST_OF_TUITION_FEE_REQUEST });
export const fetchListOfTuitionFeeSuccess = (data) => ({ type: FETCH_LIST_OF_TUITION_FEE_SUCCESS, payload: data });
export const fetchListOfTuitionFeeFailure = (error) => ({ type: FETCH_LIST_OF_TUITION_FEE_FAILURE, payload: error });

export const fetchListOfTuitionFeeData = (levelId, page, pageSize) => async (dispatch) => {
    dispatch(fetchListOfTuitionFeeRequest());

    try {
        const token = getToken();
        const url = `${baseUrl}/parent/list-of-tuition-fee?levelId=${levelId}&page=${page}&pageSize=${pageSize}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        });

        const res = await response.json();
        console.log(res);

        dispatch(fetchListOfTuitionFeeSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchListOfTuitionFeeFailure(error));
        return { ok: false, error };
    }
};


// INSERT OVER THE COUNTER PAYMENT
export const fetchInsertOverTheCounterPaymentRequest = () => ({ type: FETCH_INSERT_OVER_THE_COUNTER_PAYMENT_REQUEST });
export const fetchInsertOverTheCounterPaymentSuccess = (data) => ({ type: FETCH_INSERT_OVER_THE_COUNTER_PAYMENT_SUCCESS, payload: data });
export const fetchInsertOverTheCounterPaymentFailure = (error) => ({ type: FETCH_INSERT_OVER_THE_COUNTER_PAYMENT_FAILURE, payload: error });

export const fetchInsertOverTheCounterPaymentData = (payload) => async (dispatch) => {
    dispatch(fetchInsertOverTheCounterPaymentRequest());

    try {
        const token = getToken();
        const url = `${baseUrl}/parent/insert-over-the-counter-payment`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
        });

        const res = await response.json();
        console.log(res);

        dispatch(fetchInsertOverTheCounterPaymentSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchInsertOverTheCounterPaymentFailure(error));
        return { ok: false, error };
    }
};


// STUDENT STATUS
export const fetchStudentStatusRequest = () => ({ type: FETCH_STUDENT_STATUS_REQUEST });
export const fetchStudentStatusSuccess = (data) => ({ type: FETCH_STUDENT_STATUS_SUCCESS, payload: data });
export const fetchStudentStatusFailure = (error) => ({ type: FETCH_STUDENT_STATUS_FAILURE, payload: error });

export const fetchStudentStatusData = (status) => async (dispatch) => {
    dispatch(fetchStudentStatusRequest());

    try {
        const token = getToken();
        const url = `${baseUrl}/parent/student-status?status=${status}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        });

        const res = await response.json();
        console.log(res);

        dispatch(fetchStudentStatusSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchStudentStatusFailure(error));
        return { ok: false, error };
    }
};


// PAYMENT TRANSACTION TYPE
export const fetchPaymentTransactionTypeRequest = () => ({ type: FETCH_PAYMENT_TRANSACTION_TYPE_REQUEST });
export const fetchPaymentTransactionTypeSuccess = (data) => ({ type: FETCH_PAYMENT_TRANSACTION_TYPE_SUCCESS, payload: data });
export const fetchPaymentTransactionTypeFailure = (error) => ({ type: FETCH_PAYMENT_TRANSACTION_TYPE_FAILURE, payload: error });

export const fetchPaymentTransactionTypeData = () => async (dispatch) => {
    dispatch(fetchPaymentTransactionTypeRequest());

    try {
        const token = getToken();
        const url = `${baseUrl}/parent/get-payment-transaction-type`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        });

        const res = await response.json();

        dispatch(fetchPaymentTransactionTypeSuccess(res));
        return { ok: true, data: res.data };
    }
    catch (error) {
        dispatch(fetchPaymentTransactionTypeFailure(error.message));
        return { ok: false, error };
    }
};


// // STUDENT OR NUMBER
// export const fetchStudentOrNumberRequest = () => ({ type: FETCH_STUDENT_OR_NUMBER_REQUEST });
// export const fetchStudentOrNumberSuccess = (data) => ({ type: FETCH_STUDENT_OR_NUMBER_SUCCESS, payload: data });
// export const fetchStudentOrNumberFailure = (error) => ({ type: FETCH_STUDENT_OR_NUMBER_FAILURE, payload: error });
 
// export const fetchStudentOrNumberData = (userId) => async (dispatch) => {
//     dispatch(fetchStudentOrNumberRequest());
    
//     try {
//         const token = getToken();
//         const url = `${baseUrl}/parent/student-or-number?userId=${userId}`;
//         const response = await fetch(url, {
//             method: 'POST',
//             headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
//         });
//         const res = await response.json();

//         dispatch(fetchStudentOrNumberSuccess(res));
//         return { ok: true, data: res };
//     } catch (error) {
//         dispatch(fetchStudentOrNumberFailure(error.message));
//         return { ok: false, error };
//     }
// };


// INSERT PAYMENT
export const fetchInsertPaymentRequest = () => ({ type: FETCH_INSERT_PAYMENT_REQUEST });
export const fetchInsertPaymentSuccess = (data) => ({ type: FETCH_INSERT_PAYMENT_SUCCESS, payload: data });
export const fetchInsertPaymentFailure = (error) => ({ type: FETCH_INSERT_PAYMENT_FAILURE, payload: error });
 
export const fetchInsertPaymentData = (formData) => async (dispatch) => {
    dispatch(fetchInsertPaymentRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/parent/parent-insert-payment`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json', 
              'Authorization': `Bearer ${token}` },
            body: JSON.stringify(formData),
        });
        const res = await response.json();
        dispatch(fetchInsertPaymentSuccess(res));
        return { ok: true, data: res };
    } catch (error) {
        dispatch(fetchInsertPaymentFailure(error.message));
        return { ok: false, error };
    }
};

//Payment Transaction History
export const fetchParentTransactionHistoryRequest = () => ({ type: FETCH_PARENT_TRANSACTION_HISTORY_REQUEST });
export const fetchParentTransactionHistorySuccess = (data) => ({ type: FETCH_PARENT_TRANSACTION_HISTORY_SUCCESS, payload: data });
export const fetchParentTransactionHistoryFailure = (error) => ({ type: FETCH_PARENT_TRANSACTION_HISTORY_FAILURE, payload: error });

export const fetchParentTransactionHistoryData = (StartDate, EndDate, page, pageSize, search) => async (dispatch) => {
    dispatch(fetchParentTransactionHistoryRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/parent/parent-transaction-history-table?startDate=${StartDate}&endDate=${EndDate}&page=${page}&pageSize=${pageSize}&search=${search}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();
        console.log(res);

        dispatch(fetchParentTransactionHistorySuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchParentTransactionHistoryFailure(error));
        return { ok: false, error };
    };
};

// Student Pending Transaction
export const fetchStudentPendingTransactionRequest = () => ({ type: FETCH_STUDENT_PENDING_TRANSACTION_REQUEST });
export const fetchStudentPendingTransactionSuccess = (data) => ({ type: FETCH_STUDENT_PENDING_TRANSACTION_SUCCESS, payload: data });
export const fetchStudentPendingTransactionFailure = (error) => ({ type: FETCH_STUDENT_PENDING_TRANSACTION_FAILURE, payload: error });

export const fetchStudentPendingTransactionData = (appId) => async (dispatch) => {
    dispatch(fetchStudentPendingTransactionRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/parent/student-pending-transaction?appId=${appId}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        });
        const res = await response.json();
        dispatch(fetchStudentPendingTransactionSuccess(res));
        return { ok: true, data: res };
    } catch (error) {
        dispatch(fetchStudentPendingTransactionFailure(error.message));
        return { ok: false, error };
    }
};


export const fetchSISeriesRequest = () => ({ type: FETCH_SI_SERIES_REQUEST });
export const fetchSISeriesSuccess = (data) => ({ type: FETCH_SI_SERIES_SUCCESS, payload: data });
export const fetchSISeriesFailure = (error) => ({ type: FETCH_SI_SERIES_FAILURE, payload: error });

export const fetchSISeriesData = (userId) => async (dispatch) => {
    dispatch(fetchSISeriesRequest());
     try {
        const token = getToken();
        const url = `${baseUrl}/parent/get-si-series?userId=${userId}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        });
        const res = await response.json();
        dispatch(fetchSISeriesSuccess(res));
        return { ok: true, data: res };
    } catch (error) {
        dispatch(fetchSISeriesFailure(error.message));
        return { ok: false, error };
    }
};
// Miscellaneous Breakdown
export const fetchGetMiscBreakdownRequest = () => ({ type: FETCH_GET_MISC_BREAKDOWN_REQUEST });
export const fetchGetMiscBreakdownSuccess = (data) => ({ type: FETCH_GET_MISC_BREAKDOWN_SUCCESS, payload: data });
export const fetchGetMiscBreakdownFailure = (error) => ({ type: FETCH_GET_MISC_BREAKDOWN_FAILURE, payload: error });

export const fetchGetMiscBreakdownData = (levelId) => async (dispatch) => {
    dispatch(fetchGetMiscBreakdownRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/parent/get-misc-breakdown?levelId=${levelId}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        });
        const res = await response.json();
        dispatch(fetchGetMiscBreakdownSuccess(res));
        return { ok: true, data: res };
    } catch (error) {
        dispatch(fetchGetMiscBreakdownFailure(error.message));
        return { ok: false, error };
    }
};

// Get Parent Address
export const fetchParentAddressRequest = () => ({ type: FETCH_PARENT_ADDRESS_REQUEST });
export const fetchParentAddressSuccess = (data) => ({ type: FETCH_PARENT_ADDRESS_SUCCESS, payload: data });
export const fetchParentAddressFailure = (error) => ({ type: FETCH_PARENT_ADDRESS_FAILURE, payload: error });

export const fetchParentAddressData = (userId) => async (dispatch) => {
    dispatch(fetchParentAddressRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/parent/get-parent-address?userId=${userId}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            }
        });

        const res = await response.json();
        const addressData = res.data || res;

        if (res.success === false) {
            throw new Error(res.message || "Failed to fetch parent address");
        }

        dispatch(fetchParentAddressSuccess(addressData));
        return { ok: true, data: addressData };
    }
    catch (error) {
        console.error("Fetch Parent Address Error:", error);
        dispatch(fetchParentAddressFailure(error.message));
        return { ok: false, error };
    }
};

// ── Parent cart payment ─────────────────────────────────────────────
import {
    FETCH_PAYABLE_ITEMS_REQUEST, FETCH_PAYABLE_ITEMS_SUCCESS, FETCH_PAYABLE_ITEMS_FAILURE,
    FETCH_CART_CHECKOUT_REQUEST, FETCH_CART_CHECKOUT_SUCCESS, FETCH_CART_CHECKOUT_FAILURE,
    FETCH_PAYMENT_STUDENTS_REQUEST, FETCH_PAYMENT_STUDENTS_SUCCESS, FETCH_PAYMENT_STUDENTS_FAILURE,
} from "./ActionType";

const readError = async (response) => {
    const text = await response.text();
    try {
        const json = JSON.parse(text);
        if (json && typeof json.message === 'string') return json.message;
    } catch { /* plain text */ }
    return text || `Request failed (${response.status})`;
};

// Students of the logged-in parent (pending + enrolled) for the student picker
export const fetchPaymentStudentsData = (userId) => async (dispatch) => {
    dispatch({ type: FETCH_PAYMENT_STUDENTS_REQUEST });
    try {
        const token = getToken();
        const load = async (type) => {
            const response = await fetch(
                `${baseUrl}/parent/list-of-studenttable?userId=${userId}&type=${type}&page=1&pageSize=100&search=`,
                { method: 'GET', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` } }
            );
            if (!response.ok) throw new Error(await readError(response));
            const res = await response.json();
            return Array.isArray(res.data) ? res.data : [];
        };
        // Every child of the signed-in parent (pending, enrolled, and Old students who have no application for
        // the new school year yet: opening Online Payment during enrollment creates it)
        const data = await load('all');
        dispatch({ type: FETCH_PAYMENT_STUDENTS_SUCCESS, payload: data });
        return { ok: true, data };
    } catch (error) {
        dispatch({ type: FETCH_PAYMENT_STUDENTS_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};

// GET /parent/payable-items?studentId=  (server checks the student belongs to the JWT parent)
export const fetchPayableItemsData = (studentId) => async (dispatch) => {
    dispatch({ type: FETCH_PAYABLE_ITEMS_REQUEST });
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/parent/payable-items?studentId=${encodeURIComponent(studentId)}`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        });
        if (!response.ok) throw new Error(await readError(response));
        const res = await response.json();
        dispatch({ type: FETCH_PAYABLE_ITEMS_SUCCESS, payload: res });
        return { ok: true, data: res };
    } catch (error) {
        dispatch({ type: FETCH_PAYABLE_ITEMS_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};

// POST /payments/create-checkout  body: { StudentId, Items: [{ ItemKey, Quantity, Amount }] }
// Quantity of an Assessment Plan = installments to pay. The server recomputes every amount.
// -> { RequestId, Status (PAID in test mode, PENDING when the parent must finish on the gateway), RedirectUrl, TotalAmount, Lines, Message }
export const fetchCartCheckoutData = (payload) => async (dispatch) => {
    dispatch({ type: FETCH_CART_CHECKOUT_REQUEST });
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/payments/create-checkout`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(payload),
        });
        if (!response.ok) throw new Error(await readError(response));
        const res = await response.json();
        dispatch({ type: FETCH_CART_CHECKOUT_SUCCESS, payload: res });
        return { ok: true, data: res };
    } catch (error) {
        dispatch({ type: FETCH_CART_CHECKOUT_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};

// ---- Why a child's ARC is on hold (past-due tuition, CFW or Academic hold) and which office to contact ----
export const fetchChildrenArcHolds = async () => {
    try {
        const response = await fetch(`${baseUrl}/parent/get-children-arc-holds`, { method: 'GET' });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Could not load the report card notices (status ${response.status}).`);
        }
        const res = await response.json();
        return { ok: true, data: res.data || [] };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
// ---- Released ARC (report cards) of the parent's children -------------------
export const fetchChildrenArc = async () => {
    try {
        const response = await fetch(`${baseUrl}/parent/get-children-arc`, { method: 'GET' });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Could not load the report cards (status ${response.status}).`);
        }
        const res = await response.json();
        return { ok: true, data: res.data || [] };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
export const fetchChildArcPdf = async ({ studentId, calendarId, term, download = false }) => {
    try {
        const qs = new URLSearchParams({ studentId: String(studentId), calendarId: String(calendarId), term: String(term), download: String(download) });
        const response = await fetch(`${baseUrl}/parent/child-arc-pdf?${qs.toString()}`, { method: 'GET' });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Could not load the report card (status ${response.status}).`);
        }
        const blob = await response.blob();
        const disposition = response.headers.get('Content-Disposition') || '';
        const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
        return { ok: true, blob, fileName: match ? decodeURIComponent(match[1]) : `ARC-${studentId}-${term}.pdf` };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};

// Number of the signed-in parent's pending and enrolled children (List of Student cards). -> { ok, pending, enrolled }
export const fetchStudentListCounts = async () => {
    try {
        const token = getToken();
        const count = async (type) => {
            const response = await fetch(`${baseUrl}/parent/list-of-studenttable?type=${type}&page=1&pageSize=1&search=`, {
                method: 'GET',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            });
            if (!response.ok) throw new Error(await readError(response));
            const res = await response.json();
            return Number(res.totalRecords || 0);
        };
        const [pending, enrolled] = await Promise.all([count('pending'), count('enrolled')]);
        return { ok: true, pending, enrolled };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};