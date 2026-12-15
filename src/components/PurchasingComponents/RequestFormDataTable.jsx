import { useState, useEffect, useRef, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import { 
    Eye, 
    Plus,
    FileText,
    Calendar,
    Search,
    Filter,
    X,
    ChevronDown,
    ChevronUp,
    CheckCircle,
    Clock,
    XCircle,
    Trash2
} from "lucide-react";
import DataTable from "react-data-table-component";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import { fetchGetRequestFormData, createRequestFormData, fetchSupplierListData, fetchTransactionTypeListData, resolveRequisitionApprover, fetchRfApprovalHistoryData } from "../../states/PurchasingState/Action";
import { fetchCampusData } from "../../states/OnlineApplicationState/Action";
import { fetchAllEmployees } from "../../states/HumanResourcesState/Action";

// ─── Status Options ───────────────────────────────────────────────────────────
const STATUS_OPTIONS = [
    { value: "", label: "All Status" },
    { value: "Pending", label: "Pending" },
    { value: "Approved", label: "Approved" },
    { value: "Rejected", label: "Rejected" },
];

// ─── Main Component ───────────────────────────────────────────────────────────
// mineOnly: only the logged-in user's RFs (teacher / requester view)
const RequestFormDataTable = ({ mineOnly = false }) => {
    const dispatch = useDispatch();
    const [user] = useState(() => {
        const saved = localStorage.getItem("userData");
        return saved ? JSON.parse(saved) : null;
    });

    // Redux State
    const requestFormState = useSelector((s) => s.purchasing.requestFormState);
    const createRequestState = useSelector((s) => s.purchasing.createRequestFormState);
    const rfHistoryState = useSelector((s) => s.purchasing.rfApprovalHistoryState);
    
    // Extract data
    const responseData = requestFormState.data || {};
    const requests = Array.isArray(responseData) ? responseData : (responseData.Data || responseData.data || []);
    const totalRecords = responseData.TotalRecords || responseData.totalRecords || 0;
    const loading = requestFormState.loading || false;

    // Table State
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState(null);
    const [showFilters, setShowFilters] = useState(false);

    // Modal State
    const [isAddModal, setIsAddModal] = useState(false);
    const [isViewModal, setIsViewModal] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);

    // ── Requisition form state ───────────────────────────────────────────────
    const rowId = useRef(1);
    const newItem = () => ({ id: rowId.current++, qty: "", unit: "", description: "" });
    const newSupplierRow = () => ({ id: rowId.current++, supplier: null });
    const [requestDate, setRequestDate] = useState(new Date().toISOString().split("T")[0]);
    const [requestedBy, setRequestedBy] = useState(null);
    const [campus, setCampus] = useState(null);
    const [transactionType, setTransactionType] = useState(null);
    const [items, setItems] = useState(() => [newItem()]);
    const [usedFor, setUsedFor] = useState("");
    const [unitHead, setUnitHead] = useState(null);
    const [budgetOfficer, setBudgetOfficer] = useState(null);
    const [approver, setApprover] = useState(null);
    const [approverResolution, setApproverResolution] = useState({ loading: false, error: "" });
    const [supplierRows, setSupplierRows] = useState(() => [newSupplierRow()]);
    const [formErrors, setFormErrors] = useState({});
    const [resultModal, setResultModal] = useState({ open: false, success: true, message: "" });

    // ── Dropdown data (reused from existing Redux slices) ────────────────────
    const toArray = (v) => (Array.isArray(v) ? v : v?.data || v?.Data || []);
    const campusList = useSelector((s) => toArray(s.online.campusState?.data));
    const employeeList = useSelector((s) => toArray(s.hr.allEmployeesState?.data));
    const transactionTypeList = useSelector((s) => toArray(s.purchasing.transactionTypeListState?.data));
    const transactionTypeLoading = useSelector((s) => Boolean(s.purchasing.transactionTypeListState?.loading));
    const supplierList = useSelector((s) => toArray(s.purchasing.supplierListState?.data));

    // An RF belongs to one campus: CampusId 3 ("Both-Campus") is for users, not requisitions
    const campusOptions = campusList
        .filter((c) => Number(c.CampusId) !== 3)
        .map((c) => ({ value: c.CampusId, label: c.CampusName }));
    const employeeOptions = employeeList.map((e) => ({ value: e.EmployeeId ?? e.Id, label: e.Fullname }));
    const transactionTypeOptions = transactionTypeList.map((t) => ({ value: t.FeesChildId, label: t.TransactionType, code: t.TransactionCode }));
    const supplierOptions = supplierList.map((x) => ({
        value: x.SupplierId,
        label: x.CompanyName || x.TradeName,
        address: x.BillingAddress || x.ShippingWarehouseAddress || "",
        contact: x.ContactPhone || x.CorporatePhone || "",
    }));

    const money = (v) => Number(v || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const priced = (v) => (Number(v) > 0 ? `₱${money(v)}` : "—");   // 0 means "not validated yet"
    const rfNoLabel = (r) => (r?.RfNo ? <span className="font-mono font-bold text-gray-900">{r.RfNo}</span> : <span className="text-gray-400 italic">Pending validation</span>);

    // ── Fetch Data ────────────────────────────────────────────────────────────
    const fetchData = () => {
        dispatch(fetchGetRequestFormData(
            page, 
            pageSize, 
            search,
            statusFilter?.value || null,
            mineOnly
        ));
    };

    useEffect(() => {
        fetchData();
    }, [page, pageSize, search, statusFilter]);

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleView = (request) => {
        setSelectedRequest(request);
        dispatch(fetchRfApprovalHistoryData(request.RequisitionMasterId));
        setIsViewModal(true);
    };

    const handleOpenAddModal = async () => {
        dispatch(fetchCampusData());
        dispatch(fetchAllEmployees());
        dispatch(fetchSupplierListData());
        dispatch(fetchTransactionTypeListData());
        setRequestDate(new Date().toISOString().split("T")[0]);
        setRequestedBy(null);
        setCampus(null);
        setTransactionType(null);
        setItems([newItem()]);
        setUsedFor("");
        setUnitHead(null);
        setBudgetOfficer(null);
        setApprover(null);
        setApproverResolution({ loading: true, error: "" });
        setSupplierRows([newSupplierRow()]);
        setFormErrors({});
        setIsAddModal(true);

        const resolved = await dispatch(resolveRequisitionApprover({
            userId: user?.UserId,
            hrDepTempChildId: user?.HrDepTempChildId ?? user?.DepChildId,
            departmentId: user?.DepartmentId,
        }));
        if (resolved.ok && (resolved.data?.ApproverUserId || resolved.data?.DepartmentHeadId)) {
            setApprover({
                value: resolved.data.ApproverUserId ?? resolved.data.DepartmentHeadId,
                label: resolved.data.DepartmentHeadName || resolved.data.DepartmentHeadFullname || `User ${resolved.data.DepartmentHeadId}`,
            });
            setApproverResolution({ loading: false, error: "" });
        } else {
            setApproverResolution({ loading: false, error: resolved.error || "No Department Head is assigned to your department." });
        }
    };

    // Items rows
    const handleAddItem = () => setItems((prev) => [...prev, newItem()]);
    const handleRemoveItem = (id) => setItems((prev) => (prev.length > 1 ? prev.filter((i) => i.id !== id) : prev));
    const handleItemChange = (id, field, value) =>
        setItems((prev) => prev.map((i) => (i.id === id ? { ...i, [field]: value } : i)));

    // Supplier rows
    const handleAddSupplier = () => setSupplierRows((prev) => [...prev, newSupplierRow()]);
    const handleRemoveSupplier = (id) => setSupplierRows((prev) => prev.filter((r) => r.id !== id));
    const handleSupplierChange = (id, supplier) =>
        setSupplierRows((prev) => prev.map((r) => (r.id === id ? { ...r, supplier } : r)));

    const validateForm = () => {
        const errors = {};
        if (!requestDate) errors.requestDate = "Request date is required";
        if (!requestedBy) errors.requestedBy = "Please select who is requesting";
        if (!campus) errors.campus = "Please select campus";
        if (!transactionType) errors.transactionType = "Please select a transaction type";
        // Approver (Department Head) is optional: the approval flow is SAC / Principal / Purchasing / Purchasing Head or Finance Head

        const filled = items.filter((i) => i.description.trim() !== "");
        if (filled.length === 0) errors.items = "Please add at least one item with a description";
        else if (filled.some((i) => !(parseFloat(i.qty) > 0))) errors.items = "Every item needs a quantity greater than 0";

        setFormErrors(errors);
        return errors;
    };

    const isSubmitting = useRef(false); // the shared modal buttons ignore `disabled`, so block double clicks here
    const handleSubmit = async () => {
        if (isSubmitting.current) return;
        const errors = validateForm();
        const problems = Object.values(errors);
        if (problems.length) {
            // The form is long, so list the problems instead of relying on inline messages the user may not see
            setResultModal({ open: true, success: false, message: `Please fix the following: ${problems.join("; ")}.` });
            return;
        }
        isSubmitting.current = true;
        try {
            await submitRequestForm();
        } finally {
            isSubmitting.current = false;
        }
    };
    const submitRequestForm = async () => {

        const payload = {
            RequestDate: requestDate,
            RequestorId: requestedBy.value,
            HrDepTempChildId: user?.HrDepTempChildId ?? user?.DepChildId ?? null,
            CampusId: campus.value,
            TransactionType: transactionType.label.slice(0, 50),
            Remarks: usedFor.trim(),
            UnitHeadId: unitHead?.value ?? null,
            BudgetOfficerId: budgetOfficer?.value ?? null,
            ApproverId: approver?.value ?? null,
            ApprovalStatus: "Pending",
            CreatedByUserId: user?.UserId,
            Items: items
                .filter((i) => i.description.trim() !== "")
                .map((i) => ({
                    Quantity: parseInt(i.qty, 10) || 0,
                    Unit: i.unit.trim(),
                    Description: i.description.trim(),
                })),
            Suppliers: supplierRows.filter((r) => r.supplier).map((r) => ({ SupplierId: r.supplier.value })),
        };

        const result = await dispatch(createRequestFormData(payload));
        if (result.ok) {
            setIsAddModal(false);
            setResultModal({ open: true, success: true, message: result.message || "Requisition form submitted successfully!" });
            fetchData();
        } else {
            setResultModal({ open: true, success: false, message: result.error || "Failed to submit requisition form" });
        }
    };
    const handleClearFilters = () => {
        setSearch("");
        setStatusFilter(null);
        setPage(1);
    };

    // Editable item columns. Handlers use functional setState, so the columns can stay stable
    // and the inputs keep focus while typing.
    const cellInput = "w-full px-2 py-1.5 text-sm border border-gray-200 rounded focus:outline-none focus:ring-2 focus:ring-green-400";
    const itemColumns = useMemo(
        () => [
            {
                name: "QTY.",
                width: "100px",
                cell: (r) => (
                    <input type="number" min="0" step="1" value={r.qty} placeholder="0"
                        onChange={(e) => handleItemChange(r.id, "qty", e.target.value)}
                        className={`${cellInput} text-center`} />
                ),
            },
            {
                name: "UNIT",
                width: "130px",
                cell: (r) => (
                    <input type="text" value={r.unit} placeholder="e.g. roll"
                        maxLength={50}
                        onChange={(e) => handleItemChange(r.id, "unit", e.target.value)}
                        className={cellInput} />
                ),
            },
            {
                name: "DESCRIPTION",
                grow: 3,
                minWidth: "240px",
                cell: (r) => (
                    <input type="text" value={r.description} placeholder="Item description"
                        maxLength={50}
                        onChange={(e) => handleItemChange(r.id, "description", e.target.value)}
                        className={cellInput} />
                ),
            },
            {
                name: "",
                width: "70px",
                center: true,
                cell: (r) => (
                    <button type="button" onClick={() => handleRemoveItem(r.id)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded transition" title="Remove row">
                        <Trash2 size={16} />
                    </button>
                ),
            },
        ],
        []
    );

    const selectedSupplierIds = supplierRows.filter((r) => r.supplier).map((r) => r.supplier.value);
    const supplierColumns = [
        {
            name: "#",
            width: "60px",
            cell: (_r, index) => <span className="text-sm font-semibold text-gray-600">{index + 1}</span>,
        },
        {
            name: "SUPPLIER NAME",
            grow: 2,
            minWidth: "260px",
            cell: (r) => (
                <div className="w-full py-1">
                    <SearchableSelect
                        options={supplierOptions.filter((o) => o.value === r.supplier?.value || !selectedSupplierIds.includes(o.value))}
                        value={r.supplier}
                        onChange={(opt) => handleSupplierChange(r.id, opt)}
                        placeholder="Search supplier..."
                        showSearchIcon={false}
                    />
                </div>
            ),
        },
        {
            name: "ADDRESS",
            grow: 2,
            minWidth: "220px",
            cell: (r) => <span className="text-sm text-gray-700">{r.supplier?.address || "—"}</span>,
        },
        {
            name: "CONTACT #",
            width: "170px",
            cell: (r) => <span className="text-sm text-gray-700">{r.supplier?.contact || "—"}</span>,
        },
        {
            name: "",
            width: "70px",
            center: true,
            cell: (r) => (
                <button type="button" onClick={() => handleRemoveSupplier(r.id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded transition" title="Remove supplier">
                    <Trash2 size={16} />
                </button>
            ),
        },
    ];

    const tableStyles = {
        headRow: { style: { backgroundColor: "#f9fafb", minHeight: "40px" } },
        headCells: { style: { fontSize: "11px", fontWeight: "700", color: "#6b7280" } },
        rows: { style: { minHeight: "52px" } },
    };

    const fieldLabel = "block mb-1.5 text-xs font-bold text-gray-700 uppercase tracking-wide";

    // ── Status Badge ──────────────────────────────────────────────────────────
    const getStatusBadge = (status) => {
        const statusConfig = {
            Pending: { bg: "bg-yellow-100", text: "text-yellow-700", icon: Clock },
            Approved: { bg: "bg-green-100", text: "text-green-700", icon: CheckCircle },
            Rejected: { bg: "bg-red-100", text: "text-red-700", icon: XCircle },
        };

        const config = statusConfig[status] || statusConfig.Pending;
        const Icon = config.icon;

        return (
            <div className={`flex items-center gap-1.5 ${config.bg} ${config.text} px-3 py-1 rounded-full w-fit`}>
                <Icon size={14} />
                <span className="text-xs font-bold">{status}</span>
            </div>
        );
    };

    // ── DataTable Columns ─────────────────────────────────────────────────────
    const columns = [
        {
            name: "RF No.",
            selector: (r) => r.RfNo || "",
            sortable: true,
            minWidth: "140px",
            cell: (r) => (
                <div className="flex flex-col py-1">
                    <span className="text-xs">{rfNoLabel(r)}</span>
                    <span className="text-[10px] text-gray-400">Ref. #{r.RequisitionMasterId}</span>
                </div>
            ),
        },
        {
            name: "Date",
            selector: (r) => r.DateRequest,
            sortable: true,
            minWidth: "120px",
            cell: (r) => (
                <span className="text-xs font-semibold text-gray-900">
                    {r.DateRequest ? new Date(r.DateRequest).toLocaleDateString("en-PH") : "—"}
                </span>
            ),
        },
        {
            name: "Requested By",
            selector: (r) => r.RequestorName || "—",
            sortable: true,
            minWidth: "170px",
            grow: 1,
            cell: (r) => <span className="text-sm font-semibold text-gray-900">{r.RequestorName || "—"}</span>,
        },
        {
            name: "Campus",
            selector: (r) => r.CampusName || "—",
            sortable: true,
            minWidth: "130px",
            omit: window.innerWidth < 768,
        },
        {
            name: "Transaction",
            selector: (r) => r.TransactionType || "—",
            sortable: true,
            minWidth: "160px",
        },
        {
            name: "Used For",
            selector: (r) => r.Remarks || "—",
            minWidth: "200px",
            grow: 1,
            omit: window.innerWidth < 1024,
            cell: (r) => <span className="text-xs text-gray-700 line-clamp-2">{r.Remarks || "—"}</span>,
        },
        {
            name: "Total",
            selector: (r) => r.TotalAmount || 0,
            sortable: true,
            right: true,
            minWidth: "130px",
            cell: (r) => <span className="text-sm font-bold text-gray-900">{priced(r.TotalAmount)}</span>,
        },
        {
            name: "Status",
            selector: (r) => r.ApprovalStatus || r.ActiveStatus,
            sortable: true,
            minWidth: "130px",
            cell: (r) => (
                <div className="flex flex-col gap-1 py-1">
                    {getStatusBadge(r.ApprovalStatus || "Pending")}
                    {r.ApprovalStatus === "Pending" && r.CurrentStepLabel && (
                        <span className="text-[11px] text-gray-500">{r.CurrentStepLabel}</span>
                    )}
                </div>
            ),
        },
        {
            name: "Actions",
            minWidth: "90px",
            maxWidth: "100px",
            center: true,
            cell: (r) => (
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        handleView(r);
                    }}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="View Details"
                >
                    <Eye size={18} />
                </button>
            ),
        },
    ];
    // Custom styles for DataTable with animation
    const customStyles = {
        headRow: {
            style: {
                backgroundColor: "#f9fafb",
                borderBottom: "2px solid #e5e7eb",
                minHeight: "48px",
            },
        },
        headCells: {
            style: {
                fontSize: "11px",
                fontWeight: "700",
                textTransform: "uppercase",
                color: "#6b7280",
                paddingLeft: "16px",
                paddingRight: "16px",
            },
        },
        rows: {
            style: {
                minHeight: "60px",
                "&:hover": {
                    backgroundColor: "#f0fdf4",
                    cursor: "pointer",
                    transform: "scale(1.01)",
                    transition: "all 0.2s ease-in-out",
                },
                animation: "fadeInUp 0.5s ease-in-out",
                "@keyframes fadeInUp": {
                    "0%": {
                        opacity: 0,
                        transform: "translateY(20px)",
                    },
                    "100%": {
                        opacity: 1,
                        transform: "translateY(0)",
                    },
                },
            },
        },
        cells: {
            style: {
                paddingLeft: "16px",
                paddingRight: "16px",
            },
        },
    };

    return (
        <div className="w-full pt-2">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                {/* Header */}
                <div className="bg-gradient-to-r from-green-600 to-green-500 px-4 sm:px-6 py-4 sm:py-5">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex-1">
                            <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                                <FileText size={20} className="sm:w-6 sm:h-6" />
                                Purchase Requests
                            </h2>
                            <p className="text-green-100 text-xs sm:text-sm mt-1">
                                Create and manage purchase requests
                            </p>
                        </div>
                    </div>
                </div>

                {/* Filters Section */}
                <div className="border-b border-gray-200 bg-gray-50 px-4 sm:px-6 py-3 sm:py-4">
                    <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
                        {/* Search */}
                        <div className="relative flex-1 min-w-full sm:min-w-[200px]">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                            <input
                                type="text"
                                placeholder="Search by item name, purpose..."
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent"
                            />
                        </div>

                        <div className="flex gap-2">
                            {/* Filters Toggle */}
                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                                    showFilters ? "bg-green-600 text-white" : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
                                }`}
                            >
                                <Filter size={16} />
                                <span className="hidden sm:inline">Filters</span>
                                {showFilters ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </button>

                            {/* Add New Request Button */}
                            <button
                                onClick={handleOpenAddModal}
                                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
                            >
                                <Plus size={16} />
                                <span>New Request</span>
                            </button>

                            {/* Clear Filters */}
                            {(search || statusFilter) && (
                                <button
                                    onClick={handleClearFilters}
                                    className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2.5 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
                                >
                                    <X size={16} />
                                    <span className="hidden sm:inline">Clear</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Expanded Filters */}
                    <AnimatePresence>
                        {showFilters && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.2 }}
                                className="mt-4 overflow-hidden"
                            >
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    <div>
                                        <SearchableSelect
                                            label="Status"
                                            options={STATUS_OPTIONS}
                                            value={statusFilter}
                                            onChange={setStatusFilter}
                                            placeholder="Select status..."
                                            showSearchIcon={false}
                                        />
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* DataTable */}
                <div className="overflow-x-auto">
                    <div className="min-w-full inline-block align-middle">
                        <DataTable
                            columns={columns}
                            data={requests}
                            progressPending={loading}
                            pagination
                            paginationServer
                            paginationTotalRows={totalRecords}
                            paginationDefaultPage={page}
                            onChangePage={(newPage) => setPage(newPage)}
                            onChangeRowsPerPage={(newPageSize, newPage) => {
                                setPageSize(newPageSize);
                                setPage(newPage);
                            }}
                            highlightOnHover
                            pointerOnHover
                            responsive
                            customStyles={customStyles}
                            noDataComponent={
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.5 }}
                                    className="py-12 sm:py-16 text-center px-4"
                                >
                                    <motion.div
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                                    >
                                        <FileText className="mx-auto text-gray-300 mb-4" size={48} />
                                    </motion.div>
                                    <p className="text-gray-500 font-medium text-base sm:text-lg">No requests found</p>
                                    <p className="text-gray-400 text-xs sm:text-sm mt-2 max-w-md mx-auto">
                                        Create a new purchase request to get started.
                                    </p>
                                </motion.div>
                            }
                        />
                    </div>
                </div>
            </div>

            {/* Add New Request Modal - Requisition Form */}
            <ModalComponent
                isOpen={isAddModal}
                onClose={() => { if (!createRequestState.loading) setIsAddModal(false); }}
                title={
                    <div className="flex items-center justify-center w-full gap-3">
                        <div className="bg-green-600 text-white rounded-lg p-2">
                            <FileText size={20} />
                        </div>
                        <div className="text-center">
                            <p className="font-bold text-base text-gray-900">New Requisition Form</p>
                            <p className="text-xs text-gray-500">Elizabeth Seton School · Service Administration Unit · Purchasing Department</p>
                        </div>
                    </div>
                }
                size="w-[95vw] max-w-6xl"
                maxHeight="90vh"
                body={
                    <div className="overflow-y-auto max-h-[calc(90vh-180px)] px-4 py-4 space-y-4 text-left">
                        {/* Request details */}
                        <div className="rounded-lg border border-gray-200 p-4 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className={fieldLabel}>Date <span className="text-red-500">*</span></label>
                                    <input
                                        type="date"
                                        value={requestDate}
                                        onChange={(e) => setRequestDate(e.target.value)}
                                        className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400 ${
                                            formErrors.requestDate ? "border-red-500" : "border-gray-300"
                                        }`}
                                    />
                                    {formErrors.requestDate && <p className="text-red-500 text-xs mt-1">{formErrors.requestDate}</p>}
                                </div>
                                <div>
                                    <label className={fieldLabel}>Requested By <span className="text-red-500">*</span></label>
                                    <SearchableSelect
                                        options={employeeOptions}
                                        value={requestedBy}
                                        onChange={setRequestedBy}
                                        placeholder="Search employee..."
                                        showSearchIcon={false}
                                    />
                                    {formErrors.requestedBy && <p className="text-red-500 text-xs mt-1">{formErrors.requestedBy}</p>}
                                </div>
                                <div>
                                    <label className={fieldLabel}>Campus <span className="text-red-500">*</span></label>
                                    <SearchableSelect
                                        options={campusOptions}
                                        value={campus}
                                        onChange={setCampus}
                                        placeholder="Select campus..."
                                        showSearchIcon={false}
                                    />
                                    {formErrors.campus && <p className="text-red-500 text-xs mt-1">{formErrors.campus}</p>}
                                </div>
                            </div>

                            <div className="md:w-1/3">
                                <label className={fieldLabel}>Transaction Type <span className="text-red-500">*</span></label>
                                <SearchableSelect
                                    options={transactionTypeOptions}
                                    value={transactionType}
                                    onChange={setTransactionType}
                                    placeholder="Search transaction type..."
                                    showSearchIcon={false}
                                />
                                {formErrors.transactionType && <p className="text-red-500 text-xs mt-1">{formErrors.transactionType}</p>}
                                {!transactionTypeLoading && transactionTypeOptions.length === 0 && (
                                    <p className="text-amber-600 text-xs mt-1">No transaction types yet. Account Payable creates them in Accounting &gt; Transaction Types.</p>
                                )}
                            </div>                        </div>

                        {/* Items */}
                        <div className="rounded-lg border border-gray-200 overflow-hidden">
                            <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 border-b border-gray-200">
                                <h4 className="text-sm font-bold text-gray-800">Items <span className="text-red-500">*</span></h4>
                                <button
                                    type="button"
                                    onClick={handleAddItem}
                                    className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg transition"
                                >
                                    <Plus size={14} /> Add Row
                                </button>
                            </div>
                            <DataTable
                                columns={itemColumns}
                                data={items}
                                keyField="id"
                                customStyles={tableStyles}
                                dense
                                noDataComponent={<div className="py-6 text-sm text-gray-500">No items</div>}
                            />
                        </div>
                        {formErrors.items && <p className="text-red-500 text-xs -mt-2">{formErrors.items}</p>}

                        {/* Used for + approvers */}
                        <div className="rounded-lg border border-gray-200 p-4 space-y-4">
                            <div>
                                <label className={fieldLabel}>Used For</label>
                                <textarea
                                    value={usedFor}
                                    onChange={(e) => setUsedFor(e.target.value)}
                                    placeholder="What will this requisition be used for?"
                                    rows={2}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                                />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className={fieldLabel}>Unit Head</label>
                                    <SearchableSelect options={employeeOptions} value={unitHead} onChange={setUnitHead}
                                        placeholder="Search employee..." showSearchIcon={false} />
                                </div>
                                <div>
                                    <label className={fieldLabel}>Budget Officer</label>
                                    <SearchableSelect options={employeeOptions} value={budgetOfficer} onChange={setBudgetOfficer}
                                        placeholder="Search employee..." showSearchIcon={false} />
                                </div>
                                <div>
                                    <label className={fieldLabel}>Approval (Department Head)</label>
                                    <SearchableSelect options={employeeOptions} value={approver} onChange={setApprover}
                                        placeholder={approverResolution.loading ? "Resolving Department Head..." : "Department Head not assigned"}
                                        isDisabled={approverResolution.loading || Boolean(approver)} showSearchIcon={false} />
                                    {formErrors.approver && <p className="text-red-500 text-xs mt-1">{formErrors.approver}</p>}
                                </div>
                            </div>
                        </div>

                        {/* Suggested suppliers */}
                        <div className="rounded-lg border border-gray-200 overflow-hidden">
                            <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 border-b border-gray-200">
                                <h4 className="text-sm font-bold text-gray-800">Suggested Suppliers</h4>
                                <button
                                    type="button"
                                    onClick={handleAddSupplier}
                                    className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg transition"
                                >
                                    <Plus size={14} /> Add Row
                                </button>
                            </div>
                            <DataTable
                                columns={supplierColumns}
                                data={supplierRows}
                                keyField="id"
                                customStyles={tableStyles}
                                dense
                                noDataComponent={<div className="py-6 text-sm text-gray-500">No suggested suppliers. Click Add Row to add one.</div>}
                            />
                        </div>
                    </div>
                }
                buttons={[
                    {
                        label: createRequestState.loading ? "Submitting..." : "Submit Requisition",
                        type: "green",
                        onClick: handleSubmit,
                        disabled: createRequestState.loading,
                        // ModalComponent closes the modal after onClick unless this is false; that hid validation
                        // errors and dropped the form before the request was sent
                        closeOnClick: false,
                    },
                    {
                        label: "Cancel",
                        type: "red",
                        onClick: () => { if (!createRequestState.loading) setIsAddModal(false); },
                        closeOnClick: false,
                    },
                ]}
            />

            {/* Result Modal */}
            <ModalComponent
                isOpen={resultModal.open}
                onClose={() => setResultModal((p) => ({ ...p, open: false }))}
                title={
                    <span className={`font-bold text-lg ${resultModal.success ? "text-green-700" : "text-red-700"}`}>
                        {resultModal.success ? "Success" : "Error"}
                    </span>
                }
                body={resultModal.message}
                buttons={[
                    {
                        label: "OK",
                        type: resultModal.success ? "green" : "red",
                        onClick: () => setResultModal((p) => ({ ...p, open: false })),
                    },
                ]}
            />

            {/* View Request Modal */}
            <ModalComponent
                isOpen={isViewModal}
                onClose={() => setIsViewModal(false)}
                title={
                    <div className="flex items-center gap-2">
                        <div className="bg-blue-600 text-white rounded-lg p-2">
                            <FileText size={20} />
                        </div>
                        <span className="font-bold text-base sm:text-lg text-gray-900">Request Details</span>
                    </div>
                }
                size="w-[95vw] max-w-3xl"
                body={
                    selectedRequest && (
                        <div className="space-y-4 p-4 text-left">
                            {/* Fields from GET purchasing/get-request-forms (RequestFormListItemDto) */}
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">RF No.</p>
                                    <p className="text-sm font-semibold text-gray-900">{rfNoLabel(selectedRequest)}</p>
                                    <p className="text-[10px] text-gray-400">Ref. #{selectedRequest.RequisitionMasterId}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Status</p>
                                    {getStatusBadge(selectedRequest.ApprovalStatus || "Pending")}
                                    {selectedRequest.ApprovalStatus === "Pending" && selectedRequest.CurrentStepLabel && (
                                        <p className="text-xs text-gray-500 mt-1">{selectedRequest.CurrentStepLabel}</p>
                                    )}
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Request Date</p>
                                    <p className="text-sm font-semibold text-gray-900">
                                        {selectedRequest.DateRequest ? new Date(selectedRequest.DateRequest).toLocaleDateString("en-PH") : "—"}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Requested By</p>
                                    <p className="text-sm font-semibold text-gray-900">{selectedRequest.RequestorName || "—"}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Campus</p>
                                    <p className="text-sm font-semibold text-gray-900">{selectedRequest.CampusName || "—"}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Transaction Type</p>
                                    <p className="text-sm font-semibold text-gray-900">{selectedRequest.TransactionType || "—"}</p>
                                </div>
                                {selectedRequest.RfNo && (
                                    <>
                                        <div>
                                            <p className="text-xs text-gray-500 font-medium">Supplier</p>
                                            <p className="text-sm text-gray-900">{selectedRequest.SupplierName || "—"}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500 font-medium">Validated By</p>
                                            <p className="text-sm text-gray-900">
                                                {selectedRequest.ValidatedByName || "—"}
                                                {selectedRequest.DateValidated && <span className="text-xs text-gray-500"> · {new Date(selectedRequest.DateValidated).toLocaleDateString("en-PH")}</span>}
                                            </p>
                                        </div>
                                    </>
                                )}
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Unit Head</p>
                                    <p className="text-sm text-gray-900">{selectedRequest.UnitHeadName || "—"}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Budget Officer</p>
                                    <p className="text-sm text-gray-900">{selectedRequest.BudgetOfficerName || "—"}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Approval (Department Head)</p>
                                    <p className="text-sm text-gray-900">{selectedRequest.ApproverName || "—"}</p>
                                </div>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-medium">Used For</p>
                                <p className="text-sm text-gray-700">{selectedRequest.Remarks || "—"}</p>
                            </div>

                            <div className="rounded-lg border border-gray-200 overflow-hidden">
                                <p className="px-3 py-2 bg-gray-50 border-b border-gray-200 text-sm font-bold text-gray-800">Items</p>
                                <table className="w-full text-sm">
                                    <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                                        <tr>
                                            <th className="px-3 py-2 text-center">Qty.</th>
                                            <th className="px-3 py-2 text-left">Unit</th>
                                            <th className="px-3 py-2 text-left">Description</th>
                                            <th className="px-3 py-2 text-right">Unit Cost</th>
                                            <th className="px-3 py-2 text-right">Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(selectedRequest.Items || []).length === 0 ? (
                                            <tr><td colSpan={5} className="px-3 py-3 text-center text-gray-500">No items.</td></tr>
                                        ) : (selectedRequest.Items || []).map((item, idx) => (
                                            <tr key={idx} className="border-t border-gray-100">
                                                <td className="px-3 py-2 text-center">{item.Quantity}</td>
                                                <td className="px-3 py-2">{item.Unit || "—"}</td>
                                                <td className="px-3 py-2">
                                                    {item.Description || "—"}
                                                    {item.RequestedText && <p className="text-xs text-gray-500">{item.RequestedText}</p>}
                                                </td>
                                                <td className="px-3 py-2 text-right">{priced(item.UnitCost)}</td>
                                                <td className="px-3 py-2 text-right font-semibold">{priced(item.Amount)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr className="border-t border-gray-200 bg-gray-50">
                                            <td colSpan={4} className="px-3 py-2 text-right font-bold">Total</td>
                                            <td className="px-3 py-2 text-right font-bold">{priced(selectedRequest.TotalAmount)}</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>

                            <div className="rounded-lg border border-gray-200 overflow-hidden">
                                <p className="px-3 py-2 bg-gray-50 border-b border-gray-200 text-sm font-bold text-gray-800">Approval History</p>
                                {rfHistoryState?.loading ? (
                                    <p className="px-3 py-3 text-sm text-gray-500">Loading...</p>
                                ) : (rfHistoryState?.data || []).length === 0 ? (
                                    <p className="px-3 py-3 text-sm text-gray-500">No actions yet.</p>
                                ) : (
                                    <ol className="divide-y divide-gray-100 text-sm">
                                        {rfHistoryState.data.map((h, idx) => (
                                            <li key={idx} className="px-3 py-2">
                                                <p>
                                                    <span className="font-semibold">{h.ActionByName || "—"}</span>
                                                    <span className="text-gray-500"> ({h.ActionRole}) · {h.ActionDate ? new Date(h.ActionDate).toLocaleString("en-PH") : "—"}</span>
                                                </p>
                                                <p className="text-xs text-gray-600">{h.PreviousStatus} → {h.NewStatus}</p>
                                                {h.Remarks && <p className="text-xs text-gray-700 mt-0.5">“{h.Remarks}”</p>}
                                            </li>
                                        ))}
                                    </ol>
                                )}
                            </div>

                            <div className="rounded-lg border border-gray-200 overflow-hidden">
                                <p className="px-3 py-2 bg-gray-50 border-b border-gray-200 text-sm font-bold text-gray-800">Suggested Suppliers</p>
                                {(selectedRequest.Suppliers || []).length === 0 ? (
                                    <p className="px-3 py-3 text-sm text-gray-500">No suggested suppliers.</p>
                                ) : (
                                    <ul className="divide-y divide-gray-100 text-sm">
                                        {selectedRequest.Suppliers.map((sup, idx) => (
                                            <li key={sup.SupplierId ?? idx} className="px-3 py-2">
                                                <p className="font-semibold text-gray-900">{sup.CompanyName || `Supplier ${sup.SupplierId}`}</p>
                                                <p className="text-xs text-gray-500">{[sup.BillingAddress, sup.ContactPhone].filter(Boolean).join(" · ") || "—"}</p>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    )
                }
                buttons={[
                    {
                        label: "Close",
                        type: "blue",
                        onClick: () => setIsViewModal(false),
                    },
                ]}
            />
        </div>
    );
};

export default RequestFormDataTable;
