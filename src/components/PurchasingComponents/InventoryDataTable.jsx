import { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import { Eye, Plus, Package, Search, X, Upload } from "lucide-react";
import DataTable from "react-data-table-component";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import {
    fetchGetInventoryData,
    createInventoryStockData,
    fetchSupplierListData,
    fetchInventoryImageBlobUrl,
} from "../../states/PurchasingState/Action";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const EMPTY_FORM = {
    supplier: null,
    itemCode: "",
    stockName: "",
    quantity: "",
    datePurchased: "",
    remarks: "",
    imageFile: null,
    imagePreview: null,
};

// ─── Main Component ───────────────────────────────────────────────────────────
const InventoryDataTable = () => {
    const dispatch = useDispatch();

    // Redux State
    const inventoryState = useSelector((s) => s.purchasing.inventoryState);
    const createStockState = useSelector((s) => s.purchasing.createInventoryStockState);
    const supplierListState = useSelector((s) => s.purchasing.supplierListState);
    const supplierRows = Array.isArray(supplierListState?.data)
        ? supplierListState.data
        : supplierListState?.data?.data || supplierListState?.data?.Data || [];
    const supplierOptions = supplierRows.map((x) => {
        const code = x.SupplierCode ?? x.supplierCode;
        const company = x.CompanyName ?? x.companyName;
        const trade = x.TradeName ?? x.tradeName;
        const name = trade && trade !== company ? `${company} (${trade})` : company;
        // The label is what react-select searches, so it carries the code, company and trade name.
        return { value: x.SupplierId ?? x.supplierId, label: code ? `${code} - ${name}` : name };
    });
    
    // Extract data
    const responseData = inventoryState.data || {};
    const inventory = Array.isArray(responseData) ? responseData : (responseData.Data || responseData.data || []);
    const totalRecords = responseData.TotalRecords || responseData.totalRecords || 0;
    const loading = inventoryState.loading || false;

    // Table State
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [search, setSearch] = useState("");

    // Modal State
    const [isAddModal, setIsAddModal] = useState(false);
    const [isConfirmModal, setIsConfirmModal] = useState(false);
    const [isViewModal, setIsViewModal] = useState(false);
    const [selectedStock, setSelectedStock] = useState(null);
    const [resultModal, setResultModal] = useState({ open: false, success: true, message: "" });
    const isSubmitting = useRef(false); // blocks double clicks: the shared buttons ignore `disabled`

    // Form State
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [formErrors, setFormErrors] = useState({});

    // ── Fetch Data ────────────────────────────────────────────────────────────
    const fetchData = () => {
        dispatch(fetchGetInventoryData(page, pageSize, search));
    };

    useEffect(() => {
        fetchData();
    }, [page, pageSize, search]);

    // Load the stock image through the authenticated endpoint (an <img src> can't send the Bearer header).
    const [imageState, setImageState] = useState({ loading: false, url: null, error: false });
    useEffect(() => {
        if (!selectedStock?.HasImage) {
            setImageState({ loading: false, url: null, error: false });
            return undefined;
        }
        let cancelled = false;
        let objectUrl = null;
        setImageState({ loading: true, url: null, error: false });
        fetchInventoryImageBlobUrl(selectedStock.StockId)
            .then((url) => {
                if (cancelled) {
                    URL.revokeObjectURL(url);
                    return;
                }
                objectUrl = url;
                setImageState({ loading: false, url, error: false });
            })
            .catch(() => {
                if (!cancelled) setImageState({ loading: false, url: null, error: true });
            });
        return () => {
            cancelled = true;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [selectedStock]);

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleView = (stock) => {
        setSelectedStock(stock);
        setIsViewModal(true);
    };

    const handleOpenAddModal = () => {
        setFormData(EMPTY_FORM);
        setFormErrors({});
        setIsAddModal(true);
        // Always reload so the supplier list is fresh.
        dispatch(fetchSupplierListData());
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        e.target.value = ""; // allow re-selecting the same file after an error
        if (!file) return;

        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
            setFormErrors((prev) => ({ ...prev, imageFile: "Only JPG, PNG or GIF images are allowed" }));
            return;
        }
        if (file.size > MAX_IMAGE_BYTES) {
            setFormErrors((prev) => ({ ...prev, imageFile: "Image size must be 5MB or less" }));
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            setFormData((prev) => ({ ...prev, imageFile: file, imagePreview: reader.result }));
            setFormErrors((prev) => ({ ...prev, imageFile: null }));
        };
        reader.readAsDataURL(file);
    };

    const handleInputChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        setFormErrors((prev) => (prev[field] ? { ...prev, [field]: null } : prev));
    };

    const validateForm = () => {
        const errors = {};
        if (!formData.supplier) errors.supplier = "Supplier is required";
        if (!formData.itemCode.trim()) errors.itemCode = "Item code is required";
        if (!formData.stockName.trim()) errors.stockName = "Stock name is required";
        if (!formData.quantity || Number(formData.quantity) <= 0) errors.quantity = "Quantity must be greater than 0";
        if (!formData.datePurchased) errors.datePurchased = "Date purchased is required";
        setFormErrors((prev) => ({ ...errors, imageFile: prev.imageFile }));
        return Object.keys(errors).length === 0;
    };

    // Save Stock -> validate -> ask for confirmation
    const handleSaveClick = () => {
        if (validateForm()) setIsConfirmModal(true);
    };

    // Confirmed -> send to the API
    const handleConfirmSave = async () => {
        if (isSubmitting.current) return;
        isSubmitting.current = true;

        const payload = new FormData();
        payload.append("SupplierId", formData.supplier.value);
        payload.append("ItemCode", formData.itemCode.trim());
        payload.append("StockName", formData.stockName.trim());
        payload.append("Quantity", formData.quantity);
        payload.append("DatePurchased", formData.datePurchased);
        payload.append("Remarks", formData.remarks || "");
        if (formData.imageFile) payload.append("ImageFile", formData.imageFile);

        const result = await dispatch(createInventoryStockData(payload));
        isSubmitting.current = false;
        setIsConfirmModal(false);

        if (result.ok) {
            setIsAddModal(false);
            setFormData(EMPTY_FORM);
            setFormErrors({});
            setResultModal({ open: true, success: true, message: result.message || "The stock was created successfully." });
            fetchData();
        } else {
            // Keep the form open so nothing the user typed is lost.
            setResultModal({ open: true, success: false, message: result.error || "Failed to create the stock." });
        }
    };
    const handleClearFilters = () => {
        setSearch("");
        setPage(1);
    };

    // ── DataTable Columns ─────────────────────────────────────────────────────
    const columns = [
        {
            name: "Item Code",
            selector: (r) => r.ItemCode || "—",
            sortable: true,
            minWidth: "130px",
            cell: (r) => <span className="text-xs font-mono font-bold text-gray-900">{r.ItemCode || "—"}</span>,
        },
        {
            name: "Supplier",
            selector: (r) => r.SupplierName || r.CompanyName || "—",
            sortable: true,
            minWidth: "180px",
            grow: 1,
            omit: window.innerWidth < 768,
            cell: (r) => <span className="text-xs text-gray-700">{r.SupplierName || r.CompanyName || "—"}</span>,
        },
        {
            name: "Stock Name",
            selector: (r) => r.StockName || "—",
            sortable: true,
            minWidth: "200px",
            grow: 2,
            cell: (r) => (
                <div className="py-2">
                    <p className="text-sm font-semibold text-gray-900 truncate">{r.StockName || "—"}</p>
                </div>
            ),
        },
        {
            name: "Quantity",
            selector: (r) => r.Quantity || 0,
            sortable: true,
            minWidth: "120px",
            cell: (r) => (
                <div className="flex items-center gap-2">
                    <Package size={16} className="text-green-600" />
                    <span className="text-sm font-bold text-gray-900">{r.Quantity || 0}</span>
                </div>
            ),
        },
        {
            name: "Date Purchased",
            selector: (r) => r.DatePurchased,
            sortable: true,
            minWidth: "150px",
            cell: (r) => (
                <div className="py-2">
                    <p className="text-xs font-semibold text-gray-900">
                        {r.DatePurchased ? new Date(r.DatePurchased).toLocaleDateString("en-PH") : "—"}
                    </p>
                </div>
            ),
        },
        {
            name: "Remarks",
            selector: (r) => r.Remarks || "—",
            sortable: true,
            minWidth: "200px",
            grow: 1,
            omit: window.innerWidth < 768,
            cell: (r) => (
                <span className="text-xs text-gray-700 line-clamp-2">{r.Remarks || "—"}</span>
            ),
        },
        {
            name: "Created By",
            selector: (r) => r.CreatedByFullName || "—",
            sortable: true,
            minWidth: "150px",
            omit: window.innerWidth < 1024,
            cell: (r) => (
                <span className="text-xs text-gray-600">{r.CreatedByFullName || "—"}</span>
            ),
        },
        {
            name: "Date Created",
            selector: (r) => r.DateCreated,
            sortable: true,
            minWidth: "140px",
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
                                <Package size={20} className="sm:w-6 sm:h-6" />
                                Stock Inventory
                            </h2>
                            <p className="text-green-100 text-xs sm:text-sm mt-1">
                                Manage and track all inventory stock items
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
                                placeholder="Search by stock name, remarks..."
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent"
                            />
                        </div>

                        <div className="flex gap-2">
                            {/* Add New Stock Button */}
                            <button
                                onClick={handleOpenAddModal}
                                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
                            >
                                <Plus size={16} />
                                <span>Add New Stock</span>
                            </button>

                            {/* Clear Filters */}
                            {search && (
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
                </div>

                {/* DataTable */}
                <div className="overflow-x-auto">
                    <div className="min-w-full inline-block align-middle">
                        <DataTable
                            columns={columns}
                            data={inventory}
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
                                        <Package className="mx-auto text-gray-300 mb-4" size={48} />
                                    </motion.div>
                                    <p className="text-gray-500 font-medium text-base sm:text-lg">No inventory items found</p>
                                    <p className="text-gray-400 text-xs sm:text-sm mt-2 max-w-md mx-auto">
                                        Start adding stock items to track your inventory.
                                    </p>
                                </motion.div>
                            }
                        />
                    </div>
                </div>
            </div>

            {/* Add New Stock Modal */}
            <ModalComponent
                isOpen={isAddModal}
                onClose={() => { if (!createStockState.loading) setIsAddModal(false); }}
                title={
                    <div className="flex items-center gap-2">
                        <div className="bg-green-600 text-white rounded-lg p-2">
                            <Plus size={20} />
                        </div>
                        <span className="font-bold text-base sm:text-lg text-gray-900">Add New Stock</span>
                    </div>
                }
                size="w-[95vw] max-w-2xl"
                maxHeight="90vh"
                body={
                    <div className="overflow-y-auto max-h-[calc(90vh-180px)] px-2 py-2 space-y-4">
                        {/* Supplier */}
                        <div>
                            <SearchableSelect
                                label="Supplier"
                                required
                                options={supplierOptions}
                                value={formData.supplier}
                                onChange={(opt) => handleInputChange("supplier", opt)}
                                placeholder={supplierListState?.loading ? "Loading suppliers..." : "Search supplier..."}
                                isLoading={Boolean(supplierListState?.loading)}
                                noOptionsMessage={supplierListState?.error ? "Could not load suppliers" : "No suppliers found"}
                                showSearchIcon={false}
                            />
                            {formErrors.supplier && (
                                <p className="text-red-500 text-xs mt-1">{formErrors.supplier}</p>
                            )}
                            {supplierListState?.error && !supplierListState?.loading && (
                                <p className="text-red-500 text-xs mt-1">
                                    {supplierListState.error}{" "}
                                    <button type="button" className="underline" onClick={() => dispatch(fetchSupplierListData())}>Retry</button>
                                </p>
                            )}
                        </div>

                        {/* Item Code */}
                        <div>
                            <label className="block mb-2 text-sm font-medium text-gray-900">
                                Item Code <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={formData.itemCode}
                                onChange={(e) => handleInputChange("itemCode", e.target.value)}
                                placeholder="Enter item code"
                                className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400 ${
                                    formErrors.itemCode ? "border-red-500" : "border-gray-300"
                                }`}
                            />
                            {formErrors.itemCode && (
                                <p className="text-red-500 text-xs mt-1">{formErrors.itemCode}</p>
                            )}
                        </div>

                        {/* Stock Name */}
                        <div>
                            <label className="block mb-2 text-sm font-medium text-gray-900">
                                Stock Name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={formData.stockName}
                                onChange={(e) => handleInputChange("stockName", e.target.value)}
                                placeholder="Enter stock name"
                                className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400 ${
                                    formErrors.stockName ? "border-red-500" : "border-gray-300"
                                }`}
                            />
                            {formErrors.stockName && (
                                <p className="text-red-500 text-xs mt-1">{formErrors.stockName}</p>
                            )}
                        </div>

                        {/* Quantity */}
                        <div>
                            <label className="block mb-2 text-sm font-medium text-gray-900">
                                Quantity <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                min="1"
                                value={formData.quantity}
                                onChange={(e) => handleInputChange("quantity", e.target.value)}
                                placeholder="Enter quantity"
                                className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400 ${
                                    formErrors.quantity ? "border-red-500" : "border-gray-300"
                                }`}
                            />
                            {formErrors.quantity && (
                                <p className="text-red-500 text-xs mt-1">{formErrors.quantity}</p>
                            )}
                        </div>

                        {/* Date Purchased */}
                        <div>
                            <label className="block mb-2 text-sm font-medium text-gray-900">
                                Date Purchased <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="date"
                                value={formData.datePurchased}
                                onChange={(e) => handleInputChange("datePurchased", e.target.value)}
                                className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400 ${
                                    formErrors.datePurchased ? "border-red-500" : "border-gray-300"
                                }`}
                            />
                            {formErrors.datePurchased && (
                                <p className="text-red-500 text-xs mt-1">{formErrors.datePurchased}</p>
                            )}
                        </div>

                        {/* Remarks */}
                        <div>
                            <label className="block mb-2 text-sm font-medium text-gray-900">
                                Remarks
                            </label>
                            <textarea
                                value={formData.remarks}
                                onChange={(e) => handleInputChange("remarks", e.target.value)}
                                placeholder="Enter any additional remarks or notes"
                                rows={3}
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                            />
                        </div>

                        {/* Upload Image */}
                        <div>
                            <label className="block mb-2 text-sm font-medium text-gray-900">
                                Upload Image
                            </label>
                            <div className="flex flex-col gap-3">
                                <div className="relative">
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/gif"
                                        onChange={handleImageChange}
                                        className="hidden"
                                        id="image-upload"
                                    />
                                    <label
                                        htmlFor="image-upload"
                                        className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-green-500 hover:bg-green-50 transition-colors"
                                    >
                                        <Upload size={20} className="text-gray-500" />
                                        <span className="text-sm text-gray-600">
                                            {formData.imageFile ? formData.imageFile.name : "Click to upload image"}
                                        </span>
                                    </label>
                                </div>
                                
                                {formErrors.imageFile && (
                                    <p className="text-red-500 text-xs">{formErrors.imageFile}</p>
                                )}

                                {/* Image Preview */}
                                {formData.imagePreview && (
                                    <div className="relative">
                                        <img
                                            src={formData.imagePreview}
                                            alt="Preview"
                                            className="w-full h-48 object-cover rounded-lg border border-gray-300"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, imageFile: null, imagePreview: null })}
                                            className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>
                                )}
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                                Max file size: 5MB. Supported formats: JPG, PNG, GIF
                            </p>
                        </div>
                    </div>
                }
                buttons={[
                    { label: "Save Stock", type: "green", onClick: handleSaveClick, closeOnClick: false },
                    { label: "Cancel", type: "red", onClick: () => { if (!createStockState.loading) setIsAddModal(false); }, closeOnClick: false },
                ]}
            />

            {/* Confirmation (warning) modal */}
            <ModalComponent
                isOpen={isConfirmModal}
                onClose={() => { if (!createStockState.loading) setIsConfirmModal(false); }}
                title={<span className="font-bold text-lg text-red-700">Warning</span>}
                body={
                    <div className="text-left space-y-3">
                        <p className="text-center">Are you sure you want to create this stock entry?</p>
                        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm space-y-1">
                            <p><span className="text-gray-500">Supplier:</span> <strong>{formData.supplier?.label}</strong></p>
                            <p><span className="text-gray-500">Item Code:</span> <strong>{formData.itemCode.trim()}</strong></p>
                            <p><span className="text-gray-500">Stock Name:</span> <strong>{formData.stockName.trim()}</strong></p>
                            <p><span className="text-gray-500">Quantity:</span> <strong>{formData.quantity}</strong></p>
                            <p><span className="text-gray-500">Date Purchased:</span> <strong>{formData.datePurchased}</strong></p>
                            {formData.remarks.trim() && (
                                <p><span className="text-gray-500">Remarks:</span> <strong>{formData.remarks.trim()}</strong></p>
                            )}
                            {formData.imageFile && (
                                <p><span className="text-gray-500">Image:</span> <strong>{formData.imageFile.name}</strong></p>
                            )}
                        </div>
                    </div>
                }
                size="w-[95vw] max-w-md"
                buttons={[
                    {
                        label: createStockState.loading ? "Saving..." : "Yes, Save",
                        type: "green",
                        onClick: handleConfirmSave,
                        closeOnClick: false,
                    },
                    {
                        label: "Cancel",
                        type: "red",
                        onClick: () => { if (!createStockState.loading) setIsConfirmModal(false); },
                        closeOnClick: false,
                    },
                ]}
            />

            {/* Result modal (success / error) */}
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
                        closeOnClick: false,
                    },
                ]}
            />

            {/* View Stock Modal */}
            <ModalComponent
                isOpen={isViewModal}
                onClose={() => setIsViewModal(false)}
                title={
                    <div className="flex items-center gap-2">
                        <div className="bg-blue-600 text-white rounded-lg p-2">
                            <Package size={20} />
                        </div>
                        <span className="font-bold text-base sm:text-lg text-gray-900">Stock Details</span>
                    </div>
                }
                size="w-[95vw] max-w-2xl"
                body={
                    selectedStock && (
                        <div className="space-y-4 p-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Item Code</p>
                                    <p className="text-sm font-semibold text-gray-900">{selectedStock.ItemCode || "—"}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Supplier</p>
                                    <p className="text-sm font-semibold text-gray-900">{selectedStock.SupplierName || selectedStock.CompanyName || "—"}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Stock Name</p>
                                    <p className="text-sm font-semibold text-gray-900">{selectedStock.StockName}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Quantity</p>
                                    <p className="text-sm font-semibold text-gray-900">{selectedStock.Quantity}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Date Purchased</p>
                                    <p className="text-sm font-semibold text-gray-900">
                                        {selectedStock.DatePurchased ? new Date(selectedStock.DatePurchased).toLocaleDateString("en-PH") : "—"}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Created By</p>
                                    <p className="text-sm font-semibold text-gray-900">{selectedStock.CreatedByFullName}</p>
                                </div>
                            </div>
                            {selectedStock.Remarks && (
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Remarks</p>
                                    <p className="text-sm text-gray-700">{selectedStock.Remarks}</p>
                                </div>
                            )}
                            {selectedStock.HasImage && (
                                <div>
                                    <p className="text-xs text-gray-500 font-medium mb-2">Image</p>
                                    {imageState.loading && <p className="text-xs text-gray-500">Loading image...</p>}
                                    {imageState.error && <p className="text-xs text-red-500">Image unavailable</p>}
                                    {imageState.url && (
                                        <img
                                            src={imageState.url}
                                            alt={selectedStock.StockName}
                                            className="w-full h-64 object-cover rounded-lg border border-gray-300"
                                        />
                                    )}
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

export default InventoryDataTable;
