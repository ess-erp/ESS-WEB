import {
    // Request Form
    FETCH_GET_REQUEST_FORM_REQUEST, FETCH_GET_REQUEST_FORM_SUCCESS, FETCH_GET_REQUEST_FORM_FAILURE,
    CREATE_REQUEST_FORM_REQUEST, CREATE_REQUEST_FORM_SUCCESS, CREATE_REQUEST_FORM_FAILURE,
    // Purchase Order
    FETCH_GET_PURCHASE_ORDER_REQUEST, FETCH_GET_PURCHASE_ORDER_SUCCESS, FETCH_GET_PURCHASE_ORDER_FAILURE,
    // Inventory
    FETCH_GET_INVENTORY_REQUEST, FETCH_GET_INVENTORY_SUCCESS, FETCH_GET_INVENTORY_FAILURE,
    CREATE_INVENTORY_STOCK_REQUEST, CREATE_INVENTORY_STOCK_SUCCESS, CREATE_INVENTORY_STOCK_FAILURE,
    // Supplier
    FETCH_GET_SUPPLIER_REQUEST, FETCH_GET_SUPPLIER_SUCCESS, FETCH_GET_SUPPLIER_FAILURE,
    FETCH_SUPPLIER_LIST_REQUEST, FETCH_SUPPLIER_LIST_SUCCESS, FETCH_SUPPLIER_LIST_FAILURE,
    FETCH_TRANSACTION_TYPE_LIST_REQUEST, FETCH_TRANSACTION_TYPE_LIST_SUCCESS, FETCH_TRANSACTION_TYPE_LIST_FAILURE,
    RESOLVE_REQUISITION_APPROVER_REQUEST, RESOLVE_REQUISITION_APPROVER_SUCCESS, RESOLVE_REQUISITION_APPROVER_FAILURE,
    CREATE_SUPPLIER_REQUEST, CREATE_SUPPLIER_SUCCESS, CREATE_SUPPLIER_FAILURE,
    UPDATE_SUPPLIER_REQUEST, UPDATE_SUPPLIER_SUCCESS, UPDATE_SUPPLIER_FAILURE,
    // RF Number Series
    FETCH_GET_RF_NUMBER_SERIES_REQUEST, FETCH_GET_RF_NUMBER_SERIES_SUCCESS, FETCH_GET_RF_NUMBER_SERIES_FAILURE,
    CREATE_RF_NUMBER_SERIES_REQUEST, CREATE_RF_NUMBER_SERIES_SUCCESS, CREATE_RF_NUMBER_SERIES_FAILURE,
    UPDATE_RF_NUMBER_SERIES_REQUEST, UPDATE_RF_NUMBER_SERIES_SUCCESS, UPDATE_RF_NUMBER_SERIES_FAILURE,
    // Requisition approval flow
    FETCH_RF_APPROVAL_QUEUE_REQUEST, FETCH_RF_APPROVAL_QUEUE_SUCCESS, FETCH_RF_APPROVAL_QUEUE_FAILURE, RF_APPROVAL_ACTION_REQUEST, RF_APPROVAL_ACTION_SUCCESS, RF_APPROVAL_ACTION_FAILURE, FETCH_RF_APPROVAL_HISTORY_REQUEST, FETCH_RF_APPROVAL_HISTORY_SUCCESS, FETCH_RF_APPROVAL_HISTORY_FAILURE,
} from './ActionType';
import { getToken } from '../../services/tokenServices';

const baseUrl = import.meta.env.VITE_BASE_URL;

// ─── helper ──────────────────────────────────────────────────────────────────
const authHeaders = (token) => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
});

// Parses a JSON response and throws with the server message on a non-2xx status.
const parseResponse = async (response) => {
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }
    return response.json();
};

// ============================================================================
// Request Form
// ============================================================================

export const fetchGetRequestFormRequest = () => ({ type: FETCH_GET_REQUEST_FORM_REQUEST });
export const fetchGetRequestFormSuccess = (data) => ({ type: FETCH_GET_REQUEST_FORM_SUCCESS, payload: data });
export const fetchGetRequestFormFailure = (error) => ({ type: FETCH_GET_REQUEST_FORM_FAILURE, payload: error });

// mine = true: only the logged-in user's RFs (teacher / requester view). status: Pending, Approved, Rejected
export const fetchGetRequestFormData = (page = 1, pageSize = 10, search = '', status = '', mine = false) => async (dispatch) => {
    dispatch(fetchGetRequestFormRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/purchasing/get-request-forms?page=${page}&pageSize=${pageSize}&search=${encodeURIComponent(search || '')}&status=${encodeURIComponent(status || '')}${mine ? '&mine=true' : ''}`;
        const response = await fetch(url, { method: 'GET', headers: authHeaders(token) });
        const res = await parseResponse(response);
        dispatch(fetchGetRequestFormSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    } catch (error) {
        dispatch(fetchGetRequestFormFailure(error.message));
        return { ok: false, error: error.message };
    }
};
export const createRequestFormRequest = () => ({ type: CREATE_REQUEST_FORM_REQUEST });
export const createRequestFormSuccess = (data) => ({ type: CREATE_REQUEST_FORM_SUCCESS, payload: data });
export const createRequestFormFailure = (error) => ({ type: CREATE_REQUEST_FORM_FAILURE, payload: error });

// Saves one requisition (RequisitionMasterTable + RequisitionChildTable + RequisitionSupplierTable).
// payload: { RequestDate, RequestorId, CampusId, TransactionType, Remarks, UnitHeadId, BudgetOfficerId,
//            ApproverId, CreatedByUserId, Items: [{ Quantity, Unit, Description, UnitCost, Amount }],
//            Suppliers: [{ SupplierId }] }
export const createRequestFormData = (payload) => async (dispatch) => {
    dispatch(createRequestFormRequest());
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/purchasing/create-request-form`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(payload),
        });
        const res = await parseResponse(response);
        dispatch(createRequestFormSuccess(res));
        return { ok: true, data: res.data, message: res.message };
    } catch (error) {
        dispatch(createRequestFormFailure(error.message));
        return { ok: false, error: error.message };
    }
};
export const resolveRequisitionApproverRequest = () => ({ type: RESOLVE_REQUISITION_APPROVER_REQUEST });
export const resolveRequisitionApproverSuccess = (data) => ({ type: RESOLVE_REQUISITION_APPROVER_SUCCESS, payload: data });
export const resolveRequisitionApproverFailure = (error) => ({ type: RESOLVE_REQUISITION_APPROVER_FAILURE, payload: error });

export const resolveRequisitionApprover = ({ userId, hrDepTempChildId, departmentId }) => async (dispatch) => {
    dispatch(resolveRequisitionApproverRequest());
    try {
        const params = new URLSearchParams();
        if (userId != null) params.set('userId', userId);
        if (hrDepTempChildId != null) params.set('hrDepTempChildId', hrDepTempChildId);
        if (departmentId != null) params.set('departmentId', departmentId);
        const response = await fetch(`${baseUrl}/purchasing/resolve-requisition-approver?${params}`, {
            method: 'GET', headers: authHeaders(getToken()),
        });
        const result = await parseResponse(response);
        dispatch(resolveRequisitionApproverSuccess(result.data ?? result));
        return { ok: true, data: result.data ?? result };
    } catch (error) {
        dispatch(resolveRequisitionApproverFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// ============================================================================
// Purchase Order
// ============================================================================

export const fetchGetPurchaseOrderRequest = () => ({ type: FETCH_GET_PURCHASE_ORDER_REQUEST });
export const fetchGetPurchaseOrderSuccess = (data) => ({ type: FETCH_GET_PURCHASE_ORDER_SUCCESS, payload: data });
export const fetchGetPurchaseOrderFailure = (error) => ({ type: FETCH_GET_PURCHASE_ORDER_FAILURE, payload: error });

// Paginated PO list (one PO per approved RF). Backend: GET /purchasing/get-purchase-orders → { data: [...], totalRecords }
export const fetchGetPurchaseOrderData = (page = 1, pageSize = 10, search = '') => async (dispatch) => {
    dispatch(fetchGetPurchaseOrderRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/purchasing/get-purchase-orders?page=${page}&pageSize=${pageSize}&search=${encodeURIComponent(search || '')}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || errorData.Message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();
        dispatch(fetchGetPurchaseOrderSuccess(res));
        return { ok: true, data: res.Data ?? res.data ?? [] };
    } catch (error) {
        dispatch(fetchGetPurchaseOrderFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// The Purchase Order PDF (rendered from the RF by the API). download=true asks the API for a file attachment.
// Returns { ok, blob, fileName } or { ok: false, error }. The login cookie is sent by services/apiFetch.js.
export const fetchPurchaseOrderPdf = async (purchaseOrderId, download = false) => {
    try {
        const response = await fetch(`${baseUrl}/purchasing/purchase-order-pdf/${purchaseOrderId}?download=${download}`, { method: 'GET' });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Could not load the Purchase Order (status ${response.status}).`);
        }
        const blob = await response.blob();
        const disposition = response.headers.get('Content-Disposition') || '';
        const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
        return { ok: true, blob, fileName: match ? decodeURIComponent(match[1]) : `PurchaseOrder-${purchaseOrderId}.pdf` };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
// ============================================================================
// Inventory
// ============================================================================

export const fetchGetInventoryRequest = () => ({ type: FETCH_GET_INVENTORY_REQUEST });
export const fetchGetInventorySuccess = (data) => ({ type: FETCH_GET_INVENTORY_SUCCESS, payload: data });
export const fetchGetInventoryFailure = (error) => ({ type: FETCH_GET_INVENTORY_FAILURE, payload: error });

export const fetchGetInventoryData = (page, pageSize, search) => async (dispatch) => {
    dispatch(fetchGetInventoryRequest());
    try {
        const token = getToken();
        const res = await fetch(
            `${baseUrl}/purchasing/get-inventory?page=${page}&pageSize=${pageSize}&search=${encodeURIComponent(search || '')}`,
            { method: 'GET', headers: authHeaders(token) }
        );
        const data = await parseResponse(res);
        dispatch(fetchGetInventorySuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchGetInventoryFailure(err.message));
        return { ok: false, err };
    }
};

// Not a Redux action. The image endpoint needs the Bearer header, so <img src> can't load it directly.
// Returns an object URL; the caller must call URL.revokeObjectURL when done.
export const fetchInventoryImageBlobUrl = async (stockId) => {
    const response = await fetch(`${baseUrl}/purchasing/get-inventory-image/${encodeURIComponent(stockId)}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (!response.ok) {
        throw new Error(`Failed to load image (status ${response.status})`);
    }
    const blob = await response.blob();
    return URL.createObjectURL(blob);
};

export const createInventoryStockRequest = () => ({ type: CREATE_INVENTORY_STOCK_REQUEST });
export const createInventoryStockSuccess = (data) => ({ type: CREATE_INVENTORY_STOCK_SUCCESS, payload: data });
export const createInventoryStockFailure = (error) => ({ type: CREATE_INVENTORY_STOCK_FAILURE, payload: error });

// Creates one stock item for a supplier. `payload` is FormData:
//   SupplierId, ItemCode, StockName, Quantity, DatePurchased, Remarks, ImageFile (optional)
export const createInventoryStockData = (payload) => async (dispatch) => {
    dispatch(createInventoryStockRequest());
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/purchasing/create-inventory-stock`, {
            method: 'POST',
            // No Content-Type for FormData: the browser sets it with the multipart boundary.
            headers: { Authorization: `Bearer ${token}` },
            body: payload,
        });
        const res = await parseResponse(response);
        dispatch(createInventoryStockSuccess(res));
        return { ok: true, data: res.data, message: res.message };
    } catch (error) {
        dispatch(createInventoryStockFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// ============================================================================
// Supplier
// ============================================================================

export const fetchGetSupplierRequest = () => ({ type: FETCH_GET_SUPPLIER_REQUEST });
export const fetchGetSupplierSuccess = (data) => ({ type: FETCH_GET_SUPPLIER_SUCCESS, payload: data });
export const fetchGetSupplierFailure = (error) => ({ type: FETCH_GET_SUPPLIER_FAILURE, payload: error });

export const fetchGetSupplierData = (page = 1, pageSize = 10, search = '', status = '') => async (dispatch) => {
    dispatch(fetchGetSupplierRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/purchasing/get-suppliers?page=${page}&pageSize=${pageSize}&search=${encodeURIComponent(search || '')}&status=${encodeURIComponent(status || '')}`;
        const response = await fetch(url, { method: 'GET', headers: authHeaders(token) });
        const res = await parseResponse(response);
        dispatch(fetchGetSupplierSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    } catch (error) {
        dispatch(fetchGetSupplierFailure(error.message));
        return { ok: false, error: error.message };
    }
};
export const fetchSupplierListRequest = () => ({ type: FETCH_SUPPLIER_LIST_REQUEST });
export const fetchSupplierListSuccess = (data) => ({ type: FETCH_SUPPLIER_LIST_SUCCESS, payload: data });
export const fetchSupplierListFailure = (error) => ({ type: FETCH_SUPPLIER_LIST_FAILURE, payload: error });
// Full supplier list for dropdowns (no pagination)
export const fetchSupplierListData = (search = '') => async (dispatch) => {
    dispatch(fetchSupplierListRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/purchasing/get-supplier-list?search=${encodeURIComponent(search)}`;
        const response = await fetch(url, { method: 'GET', headers: authHeaders(token) });
        const res = await parseResponse(response);
        dispatch(fetchSupplierListSuccess(res));
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch(fetchSupplierListFailure(error.message));
        return { ok: false, error: error.message };
    }
};
export const fetchTransactionTypeListRequest = () => ({ type: FETCH_TRANSACTION_TYPE_LIST_REQUEST });
export const fetchTransactionTypeListSuccess = (data) => ({ type: FETCH_TRANSACTION_TYPE_LIST_SUCCESS, payload: data });
export const fetchTransactionTypeListFailure = (error) => ({ type: FETCH_TRANSACTION_TYPE_LIST_FAILURE, payload: error });
// Transaction types created by Accounts Payable, for the requisition form dropdown (no paging)
// Transaction types created by Account Payable users (role 21) for the active school year
export const fetchTransactionTypeListData = (search = '') => async (dispatch) => {
    dispatch(fetchTransactionTypeListRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/purchasing/get-transaction-type-list?search=${encodeURIComponent(search || '')}`;
        const response = await fetch(url, { method: 'GET', headers: authHeaders(token) });
        const res = await parseResponse(response);
        dispatch(fetchTransactionTypeListSuccess(res));
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch(fetchTransactionTypeListFailure(error.message));
        return { ok: false, error: error.message };
    }
};
export const createSupplierRequest = () => ({ type: CREATE_SUPPLIER_REQUEST });
export const createSupplierSuccess = (data) => ({ type: CREATE_SUPPLIER_SUCCESS, payload: data });
export const createSupplierFailure = (error) => ({ type: CREATE_SUPPLIER_FAILURE, payload: error });

// Saves one supplier (SupplierMasterTable) with optional price-list rows (SupplierItemChildTable).
// payload: SupplierMasterTable columns (CompanyName, TradeName, SupplierCategory, PrimaryContactPerson, JobTitle,
//   ContactPhone, ContactEmail, CorporatePhone, CorporateEmail, Website, BillingAddress, ShippingWarehouseAddress,
//   PaymentTerms, DefaultCurrency, CreditLimit, BankName, AccountHolderName, AccountNumber, SwiftRoutingCode, TIN,
//   TaxRate, IsVatRegistered, ComplianceNotes, ActiveStatus, CreatedByUserId) + optional Items[] (SupplierItemChildTable)
export const createSupplierData = (payload) => async (dispatch) => {
    dispatch(createSupplierRequest());
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/purchasing/create-supplier`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(payload),
        });
        const res = await parseResponse(response);
        dispatch(createSupplierSuccess(res));
        return { ok: true, data: res.data, message: res.message };
    } catch (error) {
        dispatch(createSupplierFailure(error.message));
        return { ok: false, error: error.message };
    }
};
export const updateSupplierRequest = () => ({ type: UPDATE_SUPPLIER_REQUEST });
export const updateSupplierSuccess = (data) => ({ type: UPDATE_SUPPLIER_SUCCESS, payload: data });
export const updateSupplierFailure = (error) => ({ type: UPDATE_SUPPLIER_FAILURE, payload: error });

export const updateSupplierData = (payload) => async (dispatch) => {
    dispatch(updateSupplierRequest());
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/purchasing/update-supplier`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(payload),
        });
        const res = await parseResponse(response);
        dispatch(updateSupplierSuccess(res));
        return { ok: true, data: res.data, message: res.message };
    } catch (error) {
        dispatch(updateSupplierFailure(error.message));
        return { ok: false, error: error.message };
    }
};
// ============================================================================
// RF Number Series
// ============================================================================

export const fetchGetRfNumberSeriesRequest = () => ({ type: FETCH_GET_RF_NUMBER_SERIES_REQUEST });
export const fetchGetRfNumberSeriesSuccess = (data) => ({ type: FETCH_GET_RF_NUMBER_SERIES_SUCCESS, payload: data });
export const fetchGetRfNumberSeriesFailure = (error) => ({ type: FETCH_GET_RF_NUMBER_SERIES_FAILURE, payload: error });

// RF series list (RfSeriesTable). Backend: GET /purchasing/get-rf-series → { data: [...], totalRecords }
export const fetchGetRfNumberSeriesData = (page = 1, pageSize = 10, search = '', status = '', calendarId = '') => async (dispatch) => {
    dispatch(fetchGetRfNumberSeriesRequest());
    try {
        const params = new URLSearchParams({ page, pageSize, search: search || '', status: status || '' });
        if (calendarId) params.set('calendarId', calendarId);
        const res = await fetch(`${baseUrl}/purchasing/get-rf-series?${params.toString()}`, { method: 'GET' });
        const data = await parseResponse(res);
        dispatch(fetchGetRfNumberSeriesSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(fetchGetRfNumberSeriesFailure(err.message));
        return { ok: false, error: err.message };
    }
};

// Dropdowns of the create modal: school calendars, purchasing users, and whether the user may create a series.
// Returns { ok, data: { calendars, purchasingUsers, canCreate } } or { ok: false, error }
export const fetchRfSeriesOptions = async () => {
    try {
        const res = await fetch(`${baseUrl}/purchasing/get-rf-series-options`, { method: 'GET' });
        const body = await parseResponse(res);
        return { ok: true, data: body.data ?? {} };
    } catch (err) {
        return { ok: false, error: err.message };
    }
};export const createRfNumberSeriesRequest = () => ({ type: CREATE_RF_NUMBER_SERIES_REQUEST });
export const createRfNumberSeriesSuccess = (data) => ({ type: CREATE_RF_NUMBER_SERIES_SUCCESS, payload: data });
export const createRfNumberSeriesFailure = (error) => ({ type: CREATE_RF_NUMBER_SERIES_FAILURE, payload: error });

// POST /purchasing/create-rf-series { CalendarId, AssignedUserId, StartNumber, EndNumber, Remarks }
export const createRfNumberSeriesData = (payload) => async (dispatch) => {
    dispatch(createRfNumberSeriesRequest());
    try {
        const res = await fetch(`${baseUrl}/purchasing/create-rf-series`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const data = await parseResponse(res);   // throws the server message on 400 / 403 / 409
        dispatch(createRfNumberSeriesSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(createRfNumberSeriesFailure(err.message));
        return { ok: false, error: err.message };
    }
};

export const updateRfNumberSeriesRequest = () => ({ type: UPDATE_RF_NUMBER_SERIES_REQUEST });
export const updateRfNumberSeriesSuccess = (data) => ({ type: UPDATE_RF_NUMBER_SERIES_SUCCESS, payload: data });
export const updateRfNumberSeriesFailure = (error) => ({ type: UPDATE_RF_NUMBER_SERIES_FAILURE, payload: error });

export const updateRfNumberSeriesData = (payload) => async (dispatch) => {
    dispatch(updateRfNumberSeriesRequest());
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/purchasing/update-rf-number-series`, {
            method: 'PUT',
            headers: authHeaders(token),
            body: JSON.stringify(payload),
        });
        const data = await res.json();
        dispatch(updateRfNumberSeriesSuccess(data));
        return { ok: true, data };
    } catch (err) {
        dispatch(updateRfNumberSeriesFailure(err.message));
        return { ok: false, err };
    }
};

// ============================================================================
// Requisition approval flow
//   Faculty:     SAC -> Principal -> Purchasing Staff (validate) -> Purchasing Head OR Finance Head
//   Non-faculty: Purchasing Staff (validate) -> Purchasing Head OR Finance Head
// The backend picks the step from the logged-in user's roles.
// ============================================================================

export const fetchRfApprovalQueueRequest = () => ({ type: FETCH_RF_APPROVAL_QUEUE_REQUEST });
export const fetchRfApprovalQueueSuccess = (data) => ({ type: FETCH_RF_APPROVAL_QUEUE_SUCCESS, payload: data });
export const fetchRfApprovalQueueFailure = (error) => ({ type: FETCH_RF_APPROVAL_QUEUE_FAILURE, payload: error });

// GET purchasing/get-rf-approval-queue -> { success, message, data: [RequestFormListItemDto], totalRecords }
// step: 'SAC' | 'PRINCIPAL' | 'PURCHASING_STAFF' | 'FINAL' to show only that step (a user may act on several)
export const fetchRfApprovalQueueData = (page = 1, pageSize = 10, search = '', step = '') => async (dispatch) => {
    dispatch(fetchRfApprovalQueueRequest());
    try {
        const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), search: search || '' });
        if (step) params.set('step', step);
        const response = await fetch(`${baseUrl}/purchasing/get-rf-approval-queue?${params}`, {
            method: 'GET', headers: authHeaders(getToken()),
        });
        const res = await parseResponse(response);
        dispatch(fetchRfApprovalQueueSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    } catch (error) {
        dispatch(fetchRfApprovalQueueFailure(error.message));
        return { ok: false, error: error.message };
    }
};

export const rfApprovalActionRequest = () => ({ type: RF_APPROVAL_ACTION_REQUEST });
export const rfApprovalActionSuccess = (data) => ({ type: RF_APPROVAL_ACTION_SUCCESS, payload: data });
export const rfApprovalActionFailure = (error) => ({ type: RF_APPROVAL_ACTION_FAILURE, payload: error });

// POST purchasing/rf-approval-action. payload: { RequisitionMasterId, Action: 'Approve' | 'Reject', Remarks,
//   SupplierId + Items: [{ ReqChildId, ItemChildId }] (only when validating, step PURCHASING_STAFF) }
// -> { success, message, data: { RequisitionMasterId, ApprovalStatus, CurrentApprovalStep, CurrentStepLabel, PurchaseOrderId, PoNumber, RfNo } }
export const rfApprovalActionData = (payload) => async (dispatch) => {
    dispatch(rfApprovalActionRequest());
    try {
        const response = await fetch(`${baseUrl}/purchasing/rf-approval-action`, {
            method: 'POST', headers: authHeaders(getToken()), body: JSON.stringify(payload),
        });
        const res = await parseResponse(response);
        dispatch(rfApprovalActionSuccess(res));
        return { ok: true, data: res.data, message: res.message };
    } catch (error) {
        dispatch(rfApprovalActionFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// GET purchasing/get-supplier-items?supplierId=&search= -> { data: [{ SupplierItemId, ItemCode, ItemName, Description,
//   ItemCategory, UnitOfMeasure, UnitPrice }] } (max 200 rows). Returns { ok, data } or { ok: false, error }
export const fetchSupplierItems = async (supplierId, search = '') => {
    try {
        const params = new URLSearchParams({ supplierId: String(supplierId), search: search || '' });
        const res = await fetch(`${baseUrl}/purchasing/get-supplier-items?${params.toString()}`, { method: 'GET' });
        const body = await parseResponse(res);
        return { ok: true, data: body.data ?? [] };
    } catch (err) {
        return { ok: false, error: err.message };
    }
};

// GET purchasing/get-my-rf-series -> { data: { HasSeries, RfSeriesId, SchoolYear, NextNumber, EndNumber, Remaining, Message } }
export const fetchMyRfSeries = async () => {
    try {
        const res = await fetch(`${baseUrl}/purchasing/get-my-rf-series`, { method: 'GET' });
        const body = await parseResponse(res);
        return { ok: true, data: body.data ?? {} };
    } catch (err) {
        return { ok: false, error: err.message };
    }
};
export const fetchRfApprovalHistoryRequest = () => ({ type: FETCH_RF_APPROVAL_HISTORY_REQUEST });
export const fetchRfApprovalHistorySuccess = (data) => ({ type: FETCH_RF_APPROVAL_HISTORY_SUCCESS, payload: data });
export const fetchRfApprovalHistoryFailure = (error) => ({ type: FETCH_RF_APPROVAL_HISTORY_FAILURE, payload: error });

// GET purchasing/get-rf-approval-history/{id} -> { success, message, data: [ { ActionDate, ActionByName, ActionRole,
//   PreviousStatus, NewStatus, Remarks } ] }
export const fetchRfApprovalHistoryData = (requisitionMasterId) => async (dispatch) => {
    dispatch(fetchRfApprovalHistoryRequest());
    try {
        const response = await fetch(`${baseUrl}/purchasing/get-rf-approval-history/${encodeURIComponent(requisitionMasterId)}`, {
            method: 'GET', headers: authHeaders(getToken()),
        });
        const res = await parseResponse(response);
        dispatch(fetchRfApprovalHistorySuccess(res.data || []));
        return { ok: true, data: res.data || [] };
    } catch (error) {
        dispatch(fetchRfApprovalHistoryFailure(error.message));
        return { ok: false, error: error.message };
    }
};
