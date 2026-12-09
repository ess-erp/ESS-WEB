import { useState, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import {
    Eye,
    Search,
    Filter,
    X,
    ChevronDown,
    ChevronUp,
    CheckCircle,
    Clock,
    XCircle,
    ShoppingCart
} from "lucide-react";
import DataTable from "react-data-table-component";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import { fetchGetPurchaseOrderData } from "../../states/PurchasingState/Action";

// ─── Status Options ───────────────────────────────────────────────────────────
const STATUS_OPTIONS = [
    { value: "", label: "All Status" },
    { value: "Pending", label: "Pending" },
    { value: "Approved", label: "Approved" },
    { value: "Rejected", label: "Rejected" },
];

const currency = (val = 0) =>
    `₱${Number(val).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDate = (d) => (d ? new Date(d).toLocaleDateString("en-PH") : "—");

// ─── Main Component ───────────────────────────────────────────────────────────
const PurchaseOrderDataTable = () => {
    const dispatch = useDispatch();

    // ── Redux state ──────────────────────────────────────────────────────────
    const {
        loading = false,
        data = [],
        error = "",
        totalRecords = 0,
    } = useSelector((s) => s.purchasing?.purchaseOrderState || {});
    const orders = Array.isArray(data) ? data : [];

    // ── Table state ──────────────────────────────────────────────────────────
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState(null);
    const [showFilters, setShowFilters] = useState(false);

    // ── View modal state ─────────────────────────────────────────────────────
    const [isViewModal, setIsViewModal] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);

    // ── Fetch on pagination / search / filter change ─────────────────────────
    const fetchData = useCallback(() => {
        dispatch(fetchGetPurchaseOrderData(page, pageSize, search, statusFilter?.value || ""));
    }, [page, pageSize, search, statusFilter, dispatch]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleView = (order) => {
        setSelectedOrder(order);
        setIsViewModal(true);
    };

    const handleClearFilters = () => {
        setSearch("");
        setStatusFilter(null);
        setPage(1);
    };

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
                <span className="text-xs font-bold">{status || "Pending"}</span>
            </div>
        );
    };

    // ── DataTable Columns (fields from PurchasingDto) ─────────────────────────
    const columns = [
        {
            name: "PO Number",
            selector: (r) => r.PurchaseNumber || "—",
            sortable: true,
            minWidth: "120px",
            cell: (r) => (
                <span className="text-xs font-mono font-bold text-gray-900">
                    {r.PurchaseNumber ? `#${r.PurchaseNumber}` : "—"}
                </span>
            ),
        },
        {
            name: "Supplier",
            selector: (r) => r.SupplierName || "—",
            sortable: true,
            minWidth: "200px",
            grow: 2,
            cell: (r) => (
                <div className="py-2">
                    <p className="text-sm font-semibold text-gray-900 truncate">{r.SupplierName || "—"}</p>
                </div>
            ),
        },
        {
            name: "Order Date",
            selector: (r) => r.PurchaseDate,
            sortable: true,
            minWidth: "130px",
            cell: (r) => <p className="text-xs font-semibold text-gray-900">{formatDate(r.PurchaseDate)}</p>,
        },
        {
            name: "Total Amount",
            selector: (r) => r.TotalAmount || 0,
            sortable: true,
            minWidth: "130px",
            cell: (r) => <span className="text-sm font-bold text-green-700">{currency(r.TotalAmount)}</span>,
        },
        {
            name: "Status",
            selector: (r) => r.Status,
            sortable: true,
            minWidth: "130px",
            cell: (r) => getStatusBadge(r.Status),
        },
        {
            name: "Date Created",
            selector: (r) => r.DateCreated,
            sortable: true,
            minWidth: "140px",
            omit: window.innerWidth < 1280,
            cell: (r) => <p className="text-xs font-semibold text-gray-900">{formatDate(r.DateCreated)}</p>,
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
                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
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
                    "0%": { opacity: 0, transform: "translateY(20px)" },
                    "100%": { opacity: 1, transform: "translateY(0)" },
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
                    <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                        <ShoppingCart size={20} className="sm:w-6 sm:h-6" />
                        Purchase Orders
                    </h2>
                    <p className="text-green-100 text-xs sm:text-sm mt-1">
                        View and track purchase orders
                    </p>
                </div>

                {/* Filters Section */}
                <div className="border-b border-gray-200 bg-gray-50 px-4 sm:px-6 py-3 sm:py-4">
                    <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
                        {/* Search */}
                        <div className="relative flex-1 min-w-full sm:min-w-[200px]">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                            <input
                                type="text"
                                placeholder="Search by supplier, PO number..."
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
                                    <SearchableSelect
                                        label="Status"
                                        options={STATUS_OPTIONS}
                                        value={statusFilter}
                                        onChange={(opt) => { setStatusFilter(opt?.value ? opt : null); setPage(1); }}
                                        placeholder="Select status..."
                                        showSearchIcon={false}
                                    />
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Error */}
                {error && (
                    <div className="mx-4 sm:mx-6 mt-4 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg flex items-center justify-between">
                        <span>Could not load purchase orders: {error}</span>
                        <button onClick={fetchData} className="font-semibold hover:underline">Retry</button>
                    </div>
                )}

                {/* DataTable */}
                <div className="overflow-x-auto">
                    <div className="min-w-full inline-block align-middle">
                        <DataTable
                            columns={columns}
                            data={orders}
                            progressPending={loading}
                            pagination
                            paginationServer
                            paginationTotalRows={totalRecords ?? 0}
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
                            onRowClicked={handleView}
                            noDataComponent={
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.5 }}
                                    className="py-12 sm:py-16 text-center px-4"
                                >
                                    <ShoppingCart className="mx-auto text-gray-300 mb-4" size={48} />
                                    <p className="text-gray-500 font-medium text-base sm:text-lg">No purchase orders found</p>
                                </motion.div>
                            }
                        />
                    </div>
                </div>
            </div>

            {/* View Purchase Order Modal */}
            <ModalComponent
                isOpen={isViewModal}
                onClose={() => setIsViewModal(false)}
                title={
                    <div className="flex items-center gap-2">
                        <div className="bg-green-600 text-white rounded-lg p-2">
                            <ShoppingCart size={20} />
                        </div>
                        <span className="font-bold text-base sm:text-lg text-gray-900">Purchase Order Details</span>
                    </div>
                }
                size="w-[95vw] max-w-4xl"
                body={
                    selectedOrder && (
                        <div className="grid grid-cols-2 gap-4 p-4">
                            <div>
                                <p className="text-xs text-gray-500 font-medium">PO Number</p>
                                <p className="text-sm font-semibold text-gray-900">
                                    {selectedOrder.PurchaseNumber ? `#${selectedOrder.PurchaseNumber}` : "—"}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-medium">Status</p>
                                {getStatusBadge(selectedOrder.Status)}
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-medium">Supplier</p>
                                <p className="text-sm font-semibold text-gray-900">{selectedOrder.SupplierName || "—"}</p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-medium">Order Date</p>
                                <p className="text-sm font-semibold text-gray-900">{formatDate(selectedOrder.PurchaseDate)}</p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-medium">Total Amount</p>
                                <p className="text-sm font-bold text-green-700">{currency(selectedOrder.TotalAmount)}</p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-medium">Date Created</p>
                                <p className="text-sm font-semibold text-gray-900">{formatDate(selectedOrder.DateCreated)}</p>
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

export default PurchaseOrderDataTable;
