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
import { fetchGetRequestFormData, createRequestFormData, fetchSupplierListData } from "../../states/PurchasingState/Action";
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
const RequestFormDataTable = () => {
    const dispatch = useDispatch();
    const [user] = useState(() => {
        const saved = localStorage.getItem("userData");
        return saved ? JSON.parse(saved) : null;
    });

    // Redux State
    const requestFormState = useSelector((s) => s.purchasing.requestFormState);
    const createRequestState = useSelector((s) => s.purchasing.createRequestFormState);
    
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
    const TRANSACTION_TYPES = [
        { value: "JobOrder", label: "Job Order" },
        { value: "CashAdvance", label: "Cash Advance" },
        { value: "OutsideTransaction", label: "Outside Transaction" },
        { value: "Services", label: "Services" },
        { value: "Billing", label: "Billing" },
        { value: "Others", label: "Others" },
    ];

    const rowId = useRef(1);
    const newItem = () => ({ id: rowId.current++, qty: "", unit: "", description: "", unitCost: "", amount: "" });
    const newSupplierRow = () => ({ id: rowId.current++, supplier: null });
    const [requestDate, setRequestDate] = useState(new Date().toISOString().split("T")[0]);
    const [requestedBy, setRequestedBy] = useState(null);
    const [campus, setCampus] = useState(null);
    const [transactionType, setTransactionType] = useState("");
    const [transactionOther, setTransactionOther] = useState("");
    const [items, setItems] = useState(() => [newItem()]);
    const [usedFor, setUsedFor] = useState("");
    const [unitHead, setUnitHead] = useState(null);
    const [budgetOfficer, setBudgetOfficer] = useState(null);
    const [approver, setApprover] = useState(null);
    const [supplierRows, setSupplierRows] = useState(() => [newSupplierRow()]);
    const [formErrors, setFormErrors] = useState({});
    const [resultModal, setResultModal] = useState({ open: false, success: true, message: "" });

    // ── Dropdown data (reused from existing Redux slices) ────────────────────
    const toArray = (v) => (Array.isArray(v) ? v : v?.data || v?.Data || []);
    const campusList = useSelector((s) => toArray(s.online.campusState?.data));
    const employeeList = useSelector((s) => toArray(s.hr.allEmployeesState?.data));
    const supplierList = useSelector((s) => toArray(s.purchasing.supplierListState?.data));

    const campusOptions = campusList.map((c) => ({ value: c.CampusId, label: c.CampusName }));
    const employeeOptions = employeeList.map((e) => ({ value: e.EmployeeId ?? e.Id, label: e.Fullname }));
    const supplierOptions = supplierList.map((x) => ({
        value: x.SupplierId,
        label: x.CompanyName || x.TradeName,
        address: x.BillingAddress || x.ShippingAddress || "",
        contact: x.ContactPhone || x.CorporatePhone || "",
    }));

    const totalAmount = items.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);
    const money = (v) => Number(v || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // ── Fetch Data ────────────────────────────────────────────────────────────
    const fetchData = () => {
        dispatch(fetchGetRequestFormData(
            page, 
            pageSize, 
            search,
            statusFilter?.value || null
        ));
    };

    useEffect(() => {
        fetchData();
    }, [page, pageSize, search, statusFilter]);

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleView = (request) => {
        setSelectedRequest(request);
        setIsViewModal(true);
    };

    const handleOpenAddModal = () => {
        dispatch(fetchCampusData());
        dispatch(fetchAllEmployees());
        dispatch(fetchSupplierListData());
        setRequestDate(new Date().toISOString().split("T")[0]);
        setRequestedBy(null);
        setCampus(null);
        setTransactionType("");
        setTransactionOther("");
        setItems([newItem()]);
        setUsedFor("");
        setUnitHead(null);
        setBudgetOfficer(null);
        setApprover(null);
        setSupplierRows([newSupplierRow()]);
        setFormErrors({});
        setIsAddModal(true);
    };

    // Items rows
    const handleAddItem = () => setItems((prev) => [...prev, newItem()]);
    const handleRemoveItem = (id) => setItems((prev) => (prev.length > 1 ? prev.filter((i) => i.id !== id) : prev));
    const handleItemChange = (id, field, value) =>
        setItems((prev) =>
            prev.map((i) => {
                if (i.id !== id) return i;
                const next = { ...i, [field]: value };
                if (field === "qty" || field === "unitCost") {
                    next.amount = ((parseFloat(next.qty) || 0) * (parseFloat(next.unitCost) || 0)).toFixed(2);
                }
                return next;
            })
        );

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
        if (transactionType === "Others" && !transactionOther.trim()) errors.transactionType = "Please specify the other transaction";

        const filled = items.filter((i) => i.description.trim() !== "");
        if (filled.length === 0) errors.items = "Please add at least one item with a description";
        else if (filled.some((i) => !(parseFloat(i.qty) > 0))) errors.items = "Every item needs a quantity greater than 0";

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        const payload = {
            RequestDate: requestDate,
            CampusId: campus.value,
            RequestedByEmployeeId: requestedBy.value,
            TransactionType: transactionType,
            TransactionTypeOther: transactionType === "Others" ? transactionOther.trim() : null,
            UsedFor: usedFor,
            UnitHeadEmployeeId: unitHead?.value ?? null,
            BudgetOfficerEmployeeId: budgetOfficer?.value ?? null,
            ApproverEmployeeId: approver?.value ?? null,
            CreatedByUserId: user?.UserId,
            Items: items
                .filter((i) => i.description.trim() !== "")
                .map((i) => ({
                    Qty: parseFloat(i.qty) || 0,
                    Unit: i.unit,
                    Description: i.description.trim(),
                    UnitCost: parseFloat(i.unitCost) || 0,
                    Amount: parseFloat(i.amount) || 0,
                })),
            Suppliers: supplierRows.filter((r) => r.supplier).map((r) => ({ SupplierId: r.supplier.value })),
        };

        const result = await dispatch(createRequestFormData(payload));
        if (result.ok && result.data?.success !== false) {
            setIsAddModal(false);
            setResultModal({ open: true, success: true, message: result.data?.message || "Requisition form submitted successfully!" });
            fetchData();
        } else {
            setResultModal({
                open: true,
                success: false,
                message: result.data?.message || result.err?.message || "Failed to submit requisition form",
            });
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
                        onChange={(e) => handleItemChange(r.id, "description", e.target.value)}
                        className={cellInput} />
                ),
            },
            {
                name: "UNIT COST",
                width: "150px",
                cell: (r) => (
                    <input type="number" min="0" step="0.01" value={r.unitCost} placeholder="0.00"
                        onChange={(e) => handleItemChange(r.id, "unitCost", e.target.value)}
                        className={`${cellInput} text-right`} />
                ),
            },
            {
                name: "AMOUNT",
                width: "150px",
                right: true,
                cell: (r) => <span className="text-sm font-semibold text-gray-800">₱{money(r.amount)}</span>,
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
            name: "Request ID",
            selector: (r) => r.RequestId || "—",
            sortable: true,
            minWidth: "120px",
            cell: (r) => (
                <span className="text-xs font-mono font-bold text-gray-900">#{r.RequestId}</span>
            ),
        },
        {
            name: "Item Name",
            selector: (r) => r.ItemName || "—",
            sortable: true,
            minWidth: "200px",
            grow: 2,
            cell: (r) => (
                <div className="py-2">
                    <p className="text-sm font-semibold text-gray-900 truncate">{r.ItemName || "—"}</p>
                </div>
            ),
        },
        {
            name: "Quantity",
            selector: (r) => r.Quantity || 0,
            sortable: true,
            minWidth: "100px",
            cell: (r) => (
                <span className="text-sm font-bold text-gray-900">{r.Quantity || 0}</span>
            ),
        },
        {
            name: "Purpose",
            selector: (r) => r.Purpose || "—",
            sortable: true,
            minWidth: "200px",
            grow: 1,
            omit: window.innerWidth < 768,
            cell: (r) => (
                <span className="text-xs text-gray-700 line-clamp-2">{r.Purpose || "—"}</span>
            ),
        },
        {
            name: "Requested Date",
            selector: (r) => r.RequestedDate,
            sortable: true,
            minWidth: "150px",
            cell: (r) => (
                <div className="py-2">
                    <p className="text-xs font-semibold text-gray-900">
                        {r.RequestedDate ? new Date(r.RequestedDate).toLocaleDateString("en-PH") : "—"}
                    </p>
                </div>
            ),
        },
        {
            name: "Status",
            selector: (r) => r.Status,
            sortable: true,
            minWidth: "130px",
            cell: (r) => getStatusBadge(r.Status || "Pending"),
        },
        {
            name: "Requested By",
            selector: (r) => r.RequestedByFullName || "—",
            sortable: true,
            minWidth: "150px",
            omit: window.innerWidth < 1024,
            cell: (r) => (
                <span className="text-xs text-gray-600">{r.RequestedByFullName || "—"}</span>
            ),
        },
        {
            name: "Date Created",
            selector: (r) => r.DateCreated,
            sortable: true,
            minWidth: "140px",
            omit: window.innerWidth < 1280,
            cell: (r) => (
                <div className="py-2">
                    <p className="text-xs font-semibold text-gray-900">
                        {r.DateCreated ? new Date(r.DateCreated).toLocaleDateString("en-PH") : "—"}
                    </p>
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
                onClose={() => setIsAddModal(false)}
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

                            <div>
                                <label className={fieldLabel}>Transaction Type <span className="text-red-500">*</span></label>
                                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                                    {TRANSACTION_TYPES.map((t) => (
                                        <label key={t.value} className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="radio"
                                                name="transactionType"
                                                value={t.value}
                                                checked={transactionType === t.value}
                                                onChange={() => setTransactionType(t.value)}
                                                className="w-4 h-4 text-green-600 border-gray-300 focus:ring-green-500"
                                            />
                                            <span className="text-sm text-gray-700">{t.label}</span>
                                        </label>
                                    ))}
                                    {transactionType === "Others" && (
                                        <input
                                            type="text"
                                            value={transactionOther}
                                            onChange={(e) => setTransactionOther(e.target.value)}
                                            placeholder="Specify..."
                                            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                                        />
                                    )}
                                </div>
                                {formErrors.transactionType && <p className="text-red-500 text-xs mt-1">{formErrors.transactionType}</p>}
                            </div>
                        </div>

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
                            <div className="flex justify-end items-center gap-3 px-4 py-2.5 border-t border-gray-200 bg-gray-50">
                                <span className="text-xs font-bold text-gray-600 uppercase">Total</span>
                                <span className="text-base font-bold text-gray-900">₱{money(totalAmount)}</span>
                            </div>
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
                                    <label className={fieldLabel}>Approval (Service Administration Head)</label>
                                    <SearchableSelect options={employeeOptions} value={approver} onChange={setApprover}
                                        placeholder="Search employee..." showSearchIcon={false} />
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
                    },
                    {
                        label: "Cancel",
                        type: "red",
                        onClick: () => setIsAddModal(false),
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
                size="w-[95vw] max-w-2xl"
                body={
                    selectedRequest && (
                        <div className="space-y-4 p-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Request ID</p>
                                    <p className="text-sm font-semibold text-gray-900">#{selectedRequest.RequestId}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Status</p>
                                    {getStatusBadge(selectedRequest.Status)}
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Item Name</p>
                                    <p className="text-sm font-semibold text-gray-900">{selectedRequest.ItemName}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Quantity</p>
                                    <p className="text-sm font-semibold text-gray-900">{selectedRequest.Quantity}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Requested Date</p>
                                    <p className="text-sm font-semibold text-gray-900">
                                        {selectedRequest.RequestedDate ? new Date(selectedRequest.RequestedDate).toLocaleDateString("en-PH") : "—"}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Requested By</p>
                                    <p className="text-sm font-semibold text-gray-900">{selectedRequest.RequestedByFullName}</p>
                                </div>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-medium">Purpose</p>
                                <p className="text-sm text-gray-700">{selectedRequest.Purpose}</p>
                            </div>
                            {selectedRequest.Remarks && (
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Remarks</p>
                                    <p className="text-sm text-gray-700">{selectedRequest.Remarks}</p>
                                </div>
                            )}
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
