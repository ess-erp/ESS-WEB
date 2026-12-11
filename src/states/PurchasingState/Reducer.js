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
    FETCH_REQUISITION_APPROVAL_QUEUE_REQUEST, FETCH_REQUISITION_APPROVAL_QUEUE_SUCCESS, FETCH_REQUISITION_APPROVAL_QUEUE_FAILURE,
    UPDATE_REQUISITION_APPROVAL_REQUEST, UPDATE_REQUISITION_APPROVAL_SUCCESS, UPDATE_REQUISITION_APPROVAL_FAILURE,
    CREATE_SUPPLIER_REQUEST, CREATE_SUPPLIER_SUCCESS, CREATE_SUPPLIER_FAILURE,
    UPDATE_SUPPLIER_REQUEST, UPDATE_SUPPLIER_SUCCESS, UPDATE_SUPPLIER_FAILURE,
    // RF Number Series
    FETCH_GET_RF_NUMBER_SERIES_REQUEST, FETCH_GET_RF_NUMBER_SERIES_SUCCESS, FETCH_GET_RF_NUMBER_SERIES_FAILURE,
    CREATE_RF_NUMBER_SERIES_REQUEST, CREATE_RF_NUMBER_SERIES_SUCCESS, CREATE_RF_NUMBER_SERIES_FAILURE,
    UPDATE_RF_NUMBER_SERIES_REQUEST, UPDATE_RF_NUMBER_SERIES_SUCCESS, UPDATE_RF_NUMBER_SERIES_FAILURE,
} from './ActionType';

// ─── Initial State ────────────────────────────────────────────────────────────
const s = {
    loading: false,
    data: [],
    error: '',
    success: false,
};

const initialState = {
    // Request Form
    requestFormState: { ...s },
    createRequestFormState: { ...s },
    // Purchase Order
    purchaseOrderState: { loading: false, data: [], error: '', totalRecords: 0 },
    // Inventory
    inventoryState: { ...s },
    createInventoryStockState: { ...s },
    // Supplier
    supplierState: { ...s },
    supplierListState: { ...s },
    transactionTypeListState: { ...s },
    approverState: { loading: false, data: null, error: '' },
    approvalQueueState: { loading: false, data: [], error: '', totalRecords: 0 },
    updateApprovalState: { loading: false, data: null, error: '', success: false },
    createSupplierState: { ...s },
    updateSupplierState: { ...s },
    // RF Number Series
    rfNumberSeriesState: { ...s },
    createRfNumberSeriesState: { ...s },
    updateRfNumberSeriesState: { ...s },
};

const ok = (payload) => ({ loading: false, data: payload, error: '', success: true });
const err = (payload) => ({ loading: false, data: [], error: payload, success: false });
const req = () => ({ loading: true, data: [], error: '', success: false });

const purchasingReducer = (state = initialState, action) => {
    switch (action.type) {
        // ── Request Form ──────────────────────────────────────────────────────
        case FETCH_GET_REQUEST_FORM_REQUEST: return { ...state, requestFormState: req() };
        case FETCH_GET_REQUEST_FORM_SUCCESS: return { ...state, requestFormState: ok(action.payload) };
        case FETCH_GET_REQUEST_FORM_FAILURE: return { ...state, requestFormState: err(action.payload) };

        case CREATE_REQUEST_FORM_REQUEST: return { ...state, createRequestFormState: req() };
        case CREATE_REQUEST_FORM_SUCCESS: return { ...state, createRequestFormState: ok(action.payload) };
        case CREATE_REQUEST_FORM_FAILURE: return { ...state, createRequestFormState: err(action.payload) };

        // ── Purchase Order ────────────────────────────────────────────────────
        case FETCH_GET_PURCHASE_ORDER_REQUEST:
            return { ...state, purchaseOrderState: { loading: true, data: [], error: '', totalRecords: 0 } };
        case FETCH_GET_PURCHASE_ORDER_SUCCESS: {
            const p = action.payload || {};
            const rows = Array.isArray(p) ? p : (p.Data || p.data || []);
            return {
                ...state,
                purchaseOrderState: {
                    loading: false,
                    data: rows,
                    error: '',
                    totalRecords: p.TotalRecords ?? p.totalRecords ?? p.totalCount ?? rows.length,
                },
            };
        }
        case FETCH_GET_PURCHASE_ORDER_FAILURE:
            return { ...state, purchaseOrderState: { loading: false, data: [], error: action.payload, totalRecords: 0 } };

        // ── Inventory ─────────────────────────────────────────────────────────
        case FETCH_GET_INVENTORY_REQUEST: return { ...state, inventoryState: req() };
        case FETCH_GET_INVENTORY_SUCCESS: return { ...state, inventoryState: ok(action.payload) };
        case FETCH_GET_INVENTORY_FAILURE: return { ...state, inventoryState: err(action.payload) };

        case CREATE_INVENTORY_STOCK_REQUEST: return { ...state, createInventoryStockState: req() };
        case CREATE_INVENTORY_STOCK_SUCCESS: return { ...state, createInventoryStockState: ok(action.payload) };
        case CREATE_INVENTORY_STOCK_FAILURE: return { ...state, createInventoryStockState: err(action.payload) };

        // ── Supplier ──────────────────────────────────────────────────────────
        case FETCH_GET_SUPPLIER_REQUEST: return { ...state, supplierState: req() };
        case FETCH_GET_SUPPLIER_SUCCESS: return { ...state, supplierState: ok(action.payload) };
        case FETCH_GET_SUPPLIER_FAILURE: return { ...state, supplierState: err(action.payload) };

        case FETCH_SUPPLIER_LIST_REQUEST: return { ...state, supplierListState: req() };
        case FETCH_SUPPLIER_LIST_SUCCESS: return { ...state, supplierListState: ok(action.payload) };
        case FETCH_SUPPLIER_LIST_FAILURE: return { ...state, supplierListState: err(action.payload) };

        case FETCH_TRANSACTION_TYPE_LIST_REQUEST: return { ...state, transactionTypeListState: req() };
        case FETCH_TRANSACTION_TYPE_LIST_SUCCESS: return { ...state, transactionTypeListState: ok(action.payload) };
        case FETCH_TRANSACTION_TYPE_LIST_FAILURE: return { ...state, transactionTypeListState: err(action.payload) };

        case RESOLVE_REQUISITION_APPROVER_REQUEST:
            return { ...state, approverState: { loading: true, data: null, error: '' } };
        case RESOLVE_REQUISITION_APPROVER_SUCCESS:
            return { ...state, approverState: { loading: false, data: action.payload, error: '' } };
        case RESOLVE_REQUISITION_APPROVER_FAILURE:
            return { ...state, approverState: { loading: false, data: null, error: action.payload } };
        case FETCH_REQUISITION_APPROVAL_QUEUE_REQUEST:
            return { ...state, approvalQueueState: { loading: true, data: [], error: '', totalRecords: 0 } };
        case FETCH_REQUISITION_APPROVAL_QUEUE_SUCCESS: {
            const payload = action.payload || {};
            const data = Array.isArray(payload) ? payload : payload.data || payload.Data || [];
            return { ...state, approvalQueueState: { loading: false, data, error: '', totalRecords: payload.totalRecords ?? payload.TotalRecords ?? data.length } };
        }
        case FETCH_REQUISITION_APPROVAL_QUEUE_FAILURE:
            return { ...state, approvalQueueState: { loading: false, data: [], error: action.payload, totalRecords: 0 } };
        case UPDATE_REQUISITION_APPROVAL_REQUEST:
            return { ...state, updateApprovalState: { loading: true, data: null, error: '', success: false } };
        case UPDATE_REQUISITION_APPROVAL_SUCCESS:
            return { ...state, updateApprovalState: { loading: false, data: action.payload, error: '', success: true } };
        case UPDATE_REQUISITION_APPROVAL_FAILURE:
            return { ...state, updateApprovalState: { loading: false, data: null, error: action.payload, success: false } };

        case CREATE_SUPPLIER_REQUEST: return { ...state, createSupplierState: req() };
        case CREATE_SUPPLIER_SUCCESS: return { ...state, createSupplierState: ok(action.payload) };
        case CREATE_SUPPLIER_FAILURE: return { ...state, createSupplierState: err(action.payload) };

        case UPDATE_SUPPLIER_REQUEST: return { ...state, updateSupplierState: req() };
        case UPDATE_SUPPLIER_SUCCESS: return { ...state, updateSupplierState: ok(action.payload) };
        case UPDATE_SUPPLIER_FAILURE: return { ...state, updateSupplierState: err(action.payload) };

        // ── RF Number Series ──────────────────────────────────────────────────
        case FETCH_GET_RF_NUMBER_SERIES_REQUEST: return { ...state, rfNumberSeriesState: req() };
        case FETCH_GET_RF_NUMBER_SERIES_SUCCESS: return { ...state, rfNumberSeriesState: ok(action.payload) };
        case FETCH_GET_RF_NUMBER_SERIES_FAILURE: return { ...state, rfNumberSeriesState: err(action.payload) };

        case CREATE_RF_NUMBER_SERIES_REQUEST: return { ...state, createRfNumberSeriesState: req() };
        case CREATE_RF_NUMBER_SERIES_SUCCESS: return { ...state, createRfNumberSeriesState: ok(action.payload) };
        case CREATE_RF_NUMBER_SERIES_FAILURE: return { ...state, createRfNumberSeriesState: err(action.payload) };

        case UPDATE_RF_NUMBER_SERIES_REQUEST: return { ...state, updateRfNumberSeriesState: req() };
        case UPDATE_RF_NUMBER_SERIES_SUCCESS: return { ...state, updateRfNumberSeriesState: ok(action.payload) };
        case UPDATE_RF_NUMBER_SERIES_FAILURE: return { ...state, updateRfNumberSeriesState: err(action.payload) };

        default:
            return state;
    }
};

export default purchasingReducer;
