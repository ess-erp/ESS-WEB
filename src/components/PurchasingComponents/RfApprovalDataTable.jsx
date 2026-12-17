import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import { Eye, Search, X, ClipboardCheck } from "lucide-react";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import {
    fetchRfApprovalQueueData,
    rfApprovalActionData,
    fetchRfApprovalHistoryData,
    fetchSupplierListData,
    fetchSupplierItems,
    fetchMyRfSeries,
} from "../../states/PurchasingState/Action";

/**
 * Requisition (RF) approval queue, shared by every approver:
 *   SAC, Principal (faculty RFs), Purchasing Staff (validate), Purchasing Head / Finance Head (final approval).
 * The backend returns only the RFs at the step the logged-in user's role acts on
 * (GET purchasing/get-rf-approval-queue) and checks the role again on POST purchasing/rf-approval-action.
 *
 * props: title, description, approveLabel ("Approve" or "Validate"), step (SAC | PRINCIPAL | PURCHASING_STAFF | FINAL).
 * At step PURCHASING_STAFF, approving is the validation: the user picks one supplier and a supplier item for every line,
 * and the RF No. is taken from their RF series.
 */
const money = (v) => Number(v || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const priced = (v) => (Number(v) > 0 ? `₱${money(v)}` : "—");   // 0 means "not validated yet"
const rfNoText = (r) => (r?.RfNo ? <span className="font-mono font-bold text-gray-900">{r.RfNo}</span> : <span className="text-gray-400 italic">Pending validation</span>);
const formatDate = (v) => (v ? new Date(v).toLocaleDateString("en-PH") : "—");
const formatDateTime = (v) => (v ? new Date(v).toLocaleString("en-PH") : "—");

const tableStyles = {
    headRow: { style: { backgroundColor: "#f9fafb", borderBottom: "2px solid #e5e7eb", minHeight: "48px" } },
    headCells: { style: { fontSize: "11px", fontWeight: "700", textTransform: "uppercase", color: "#6b7280" } },
    rows: { style: { minHeight: "56px" } },
};

const RfApprovalDataTable = ({ title = "Requisitions for Approval", description = "", approveLabel = "Approve", step = "" }) => {
    const dispatch = useDispatch();
    const queueState = useSelector((s) => s.purchasing.rfApprovalQueueState);
    const actionState = useSelector((s) => s.purchasing.rfApprovalActionState);
    const historyState = useSelector((s) => s.purchasing.rfApprovalHistoryState);

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [search, setSearch] = useState("");
    const [selected, setSelected] = useState(null);
    const [remarks, setRemarks] = useState("");
    const [decision, setDecision] = useState(null);   // "Approve" | "Reject" waiting for confirmation
    const [result, setResult] = useState({ open: false, success: true, message: "" });
    const isSubmitting = useRef(false);

    // Validation (step PURCHASING_STAFF): one supplier for the RF, one supplier item for every line
    const isValidation = step === "PURCHASING_STAFF";
    const [supplier, setSupplier] = useState(null);
    const [supplierOptions, setSupplierOptions] = useState([]);
    const [suppliersLoading, setSuppliersLoading] = useState(false);
    const [supplierItems, setSupplierItems] = useState([]);
    const [supplierItemsLoading, setSupplierItemsLoading] = useState(false);
    const [supplierItemsError, setSupplierItemsError] = useState("");
    const [picks, setPicks] = useState({});   // { [ReqChildId]: option of supplierItemOptions }
    // Edited by the Purchasing Officer: { [ReqChildId]: "text typed" }; quantity starts from the request,
    // unit price from the picked supplier item
    const [qtys, setQtys] = useState({});
    const [prices, setPrices] = useState({});
    const [priceTyped, setPriceTyped] = useState({});   // lines whose price the validator typed (kept when an item is picked)
    const [series, setSeries] = useState({ loading: false, error: "", data: null });
    const supplierRequest = useRef(0);        // ignores a slow response of a previously chosen supplier

    const supplierItemOptions = useMemo(() => supplierItems.map((i) => ({
        value: i.SupplierItemId,
        // searchable by stock code and stock name (the dropdown searches this label)
        label: [i.ItemCode, i.ItemName].filter(Boolean).join(" - ") || `Item ${i.SupplierItemId}`,
        item: i,
    })), [supplierItems]);

    const loadQueue = () => dispatch(fetchRfApprovalQueueData(page, pageSize, search, step));
    useEffect(() => {
        loadQueue();
    }, [page, pageSize, search, step]); // eslint-disable-line react-hooks/exhaustive-deps

    const openDetails = async (row) => {
        setSelected(row);
        setRemarks("");
        dispatch(fetchRfApprovalHistoryData(row.RequisitionMasterId));
        if (!isValidation) return;
        supplierRequest.current++;
        setSupplier(null);
        setSupplierItems([]);
        setSupplierItemsError("");
        setPicks({});
        setPrices({});
        setPriceTyped({});
        setQtys(Object.fromEntries((row.Items || []).map((it) => [it.ReqChildId, String(it.Quantity ?? "")])));
        setSuppliersLoading(true);
        setSeries({ loading: true, error: "", data: null });
        const [sup, ser] = await Promise.all([dispatch(fetchSupplierListData("")), fetchMyRfSeries()]);
        setSupplierOptions(sup.ok ? (sup.data || []).map((x) => ({ value: x.SupplierId, label: x.CompanyName || x.TradeName || `Supplier ${x.SupplierId}`, code: x.SupplierCode })) : []);
        setSuppliersLoading(false);
        setSeries({ loading: false, error: ser.ok ? "" : ser.error || "Could not load your RF series.", data: ser.ok ? ser.data : null });
    };

    const handleSupplierChange = async (option) => {
        const requestId = ++supplierRequest.current;
        setSupplier(option);
        setPicks({});
        // prices the validator typed stay; prices filled in from the old supplier's items are cleared
        setPrices((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => priceTyped[id])));
        setSupplierItems([]);
        setSupplierItemsError("");
        if (!option) return;
        setSupplierItemsLoading(true);
        const res = await fetchSupplierItems(option.value, "");
        if (requestId !== supplierRequest.current) return;
        setSupplierItemsLoading(false);
        if (res.ok) setSupplierItems(res.data || []);
        else setSupplierItemsError(res.error || "Could not load the items of this supplier.");
    };

    // The unit price is always editable. Picking a supplier item fills in the item's price,
    // unless the validator already typed a price for that line.
    const handlePick = (reqChildId, option) => {
        setPicks((prev) => ({ ...prev, [reqChildId]: option }));
        if (!priceTyped[reqChildId]) {
            setPrices((prev) => ({ ...prev, [reqChildId]: option ? String(option.item?.UnitPrice ?? "") : "" }));
        }
    };
    const handlePriceChange = (reqChildId, value) => {
        setPrices((prev) => ({ ...prev, [reqChildId]: value }));
        setPriceTyped((prev) => ({ ...prev, [reqChildId]: value.trim() !== "" }));
    };

    const lineItems = selected?.Items || [];
    const qtyOf = (it) => qtys[it.ReqChildId] ?? String(it.Quantity ?? "");
    const isValidQty = (v) => /^\d+$/.test(String(v).trim()) && Number(v) >= 1 && Number(v) <= 1000000;
    const isValidPrice = (v) => String(v).trim() !== "" && !Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100000000;
    const lineAmount = (it) => (Number(qtyOf(it)) || 0) * (Number(prices[it.ReqChildId]) || 0);
    const grandTotal = lineItems.reduce((sum, it) => sum + lineAmount(it), 0);
    // The supplier is optional. With a supplier, every line needs one of its items; every line always needs
    // a valid quantity and unit price.
    const validationReady = lineItems.length > 0 && lineItems.every((it) =>
        (!supplier || picks[it.ReqChildId]) && isValidQty(qtyOf(it)) && isValidPrice(prices[it.ReqChildId] ?? ""));
    const seriesOk = Boolean(series.data?.HasSeries);
    const approveDisabled = Boolean(actionState?.loading) || (isValidation && (!validationReady || !seriesOk));
    const closeDetails = () => {
        if (actionState?.loading) return;
        setSelected(null);
        setDecision(null);
    };

    // What still blocks the validation, in plain words (the shared buttons ignore `disabled`,
    // so a click must explain why nothing happens)
    const validationProblems = () => {
        const problems = [];
        if (series.loading) problems.push("Your RF series is still loading. Please wait a moment.");
        else if (!seriesOk) problems.push(series.error || series.data?.Message || "You have no RF series assigned. Ask the Purchasing Head to create one in RF No. Series.");
        lineItems.forEach((it, i) => {
            const name = `Item ${i + 1}${it.Description ? ` (${it.Description})` : ""}`;
            if (supplier && !picks[it.ReqChildId]) problems.push(`${name}: select the supplier item (or clear the supplier).`);
            if (!isValidQty(qtyOf(it))) problems.push(`${name}: quantity must be a whole number from 1 to 1,000,000.`);
            if (!isValidPrice(prices[it.ReqChildId] ?? "")) problems.push(`${name}: enter a unit price of 0 or more.`);
        });
        if (lineItems.length === 0) problems.push("This requisition has no items.");
        return problems;
    };

    const askDecision = (value) => {
        if (actionState?.loading) return;
        if (value === "Approve" && isValidation && (!validationReady || !seriesOk)) {
            const problems = validationProblems();
            setResult({
                open: true,
                success: false,
                message: (
                    <div className="text-left">
                        <p className="mb-2">This requisition can't be validated yet:</p>
                        <ul className="list-disc pl-5 space-y-1">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
                    </div>
                ),
            });
            return;
        }
        if (value === "Reject" && !remarks.trim()) {
            setResult({ open: true, success: false, message: "Please give the reason for rejecting in Remarks." });
            return;
        }
        setDecision(value);
    };

    const confirmDecision = async () => {
        if (isSubmitting.current || !selected || !decision) return;
        isSubmitting.current = true;
        const payload = {
            RequisitionMasterId: selected.RequisitionMasterId,
            Action: decision,
            Remarks: remarks.trim(),
        };
        if (isValidation && decision === "Approve") {
            payload.SupplierId = supplier?.value ?? null;
            payload.Items = lineItems.map((it) => ({
                ReqChildId: it.ReqChildId,
                ItemChildId: supplier ? picks[it.ReqChildId].value : 0,
                Quantity: Number(qtyOf(it)),
                UnitPrice: Math.round(Number(prices[it.ReqChildId]) * 100) / 100,
            }));
        }
        const res = await dispatch(rfApprovalActionData(payload));
        isSubmitting.current = false;
        setDecision(null);
        if (res.ok) {
            setSelected(null);
            loadQueue();
        }
        setResult({
            open: true,
            success: res.ok,
            message: res.ok ? res.message || "Saved." : res.error || "Could not save the approval. Please try again.",
        });
    };

    const rows = queueState?.data || [];
    const columns = [
        {
            name: "RF No.",
            selector: (r) => r.RfNo || "",
            sortable: true,
            minWidth: "140px",
            cell: (r) => (
                <div className="flex flex-col py-1">
                    <span className="text-xs">{rfNoText(r)}</span>
                    <span className="text-[10px] text-gray-400">Ref. #{r.RequisitionMasterId}</span>
                </div>
            ),
        },
        { name: "Date", selector: (r) => r.DateRequest, sortable: true, minWidth: "110px", cell: (r) => <span className="text-xs">{formatDate(r.DateRequest)}</span> },
        { name: "Requested By", selector: (r) => r.RequestorName || "—", sortable: true, grow: 1, minWidth: "160px" },
        { name: "Campus", selector: (r) => r.CampusName || "—", minWidth: "120px", omit: window.innerWidth < 768 },
        { name: "Transaction", selector: (r) => r.TransactionType || "—", minWidth: "140px" },
        { name: "Flow", selector: (r) => (r.ApprovalFlow === "Faculty" ? "Faculty" : "NTF / Staff"), minWidth: "110px", omit: window.innerWidth < 1024 },
        ...(step === "FINAL" ? [{ name: "Supplier", selector: (r) => r.SupplierName || "—", minWidth: "160px", omit: window.innerWidth < 1024 }] : []),
        { name: "Total", selector: (r) => r.TotalAmount || 0, sortable: true, right: true, minWidth: "120px", cell: (r) => <span className="text-sm font-bold">{priced(r.TotalAmount)}</span> },
        {
            name: "Status",
            minWidth: "190px",
            cell: (r) => <span className="px-2 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">{r.CurrentStepLabel || "Pending"}</span>,
        },
        {
            name: "Actions",
            center: true,
            minWidth: "90px",
            cell: (r) => (
                <button type="button" onClick={() => openDetails(r)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg" title="View and decide">
                    <Eye size={18} />
                </button>
            ),
        },
    ];

    const history = historyState?.data || [];

    return (
        <div className="w-full pt-2">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="bg-gradient-to-r from-green-600 to-green-500 px-4 sm:px-6 py-4">
                    <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                        <ClipboardCheck size={22} /> {title}
                    </h2>
                    {description && <p className="text-green-100 text-xs sm:text-sm mt-1">{description}</p>}
                </div>

                <div className="border-b border-gray-200 bg-gray-50 px-4 sm:px-6 py-3 flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                            placeholder="Search by requestor, transaction type, used for..."
                            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                        />
                    </div>
                    {search && (
                        <button type="button" onClick={() => { setSearch(""); setPage(1); }}
                            className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm font-medium hover:bg-red-100">
                            <X size={16} /> Clear
                        </button>
                    )}
                </div>

                {queueState?.error && <p className="px-6 pt-3 text-sm text-red-600">{queueState.error}</p>}
                <DataTable
                    columns={columns}
                    data={rows}
                    progressPending={queueState?.loading}
                    pagination
                    paginationServer
                    paginationTotalRows={queueState?.totalRecords || 0}
                    paginationDefaultPage={page}
                    onChangePage={setPage}
                    onChangeRowsPerPage={(size, newPage) => { setPageSize(size); setPage(newPage); }}
                    highlightOnHover
                    responsive
                    customStyles={tableStyles}
                    noDataComponent={<div className="py-12 text-sm text-gray-500">No requisitions are waiting for you.</div>}
                />
            </div>

            {/* Details + decision */}
            <ModalComponent
                isOpen={Boolean(selected)}
                onClose={closeDetails}
                title={<span className="font-bold text-lg text-gray-900">Requisition {selected?.RfNo ? `RF No. ${selected.RfNo}` : "(pending validation)"}</span>}
                size="w-[95vw] max-w-4xl"
                maxHeight="90vh"
                body={selected && (
                    <div className="overflow-y-auto max-h-[calc(90vh-180px)] space-y-4 text-left px-1">
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                            <div><p className="text-xs text-gray-500">RF No.</p><p className="text-sm">{rfNoText(selected)}</p><p className="text-[10px] text-gray-400">Ref. #{selected.RequisitionMasterId}</p></div>
                            {selected.RfNo && (
                                <>
                                    <div><p className="text-xs text-gray-500">Supplier</p><p className="font-semibold">{selected.SupplierName || "—"}</p></div>
                                    <div><p className="text-xs text-gray-500">Validated By</p><p className="font-semibold">{selected.ValidatedByName || "—"}{selected.DateValidated && <span className="text-xs font-normal text-gray-500"> · {formatDate(selected.DateValidated)}</span>}</p></div>
                                </>
                            )}
                            <div><p className="text-xs text-gray-500">Status</p><p className="font-semibold">{selected.CurrentStepLabel}</p></div>
                            <div><p className="text-xs text-gray-500">Request Date</p><p className="font-semibold">{formatDate(selected.DateRequest)}</p></div>
                            <div><p className="text-xs text-gray-500">Requested By</p><p className="font-semibold">{selected.RequestorName || "—"}</p></div>
                            <div><p className="text-xs text-gray-500">Campus</p><p className="font-semibold">{selected.CampusName || "—"}</p></div>
                            <div><p className="text-xs text-gray-500">Transaction Type</p><p className="font-semibold">{selected.TransactionType || "—"}</p></div>
                            <div><p className="text-xs text-gray-500">Flow</p><p className="font-semibold">{selected.ApprovalFlow === "Faculty" ? "Faculty" : "NTF / Staff"}</p></div>
                            <div><p className="text-xs text-gray-500">Unit Head</p><p>{selected.UnitHeadName || "—"}</p></div>
                            <div><p className="text-xs text-gray-500">Budget Officer</p><p>{selected.BudgetOfficerName || "—"}</p></div>
                            <div><p className="text-xs text-gray-500">Approval (Department Head)</p><p>{selected.ApproverName || "—"}</p></div>
                        </div>
                        <div className="text-sm"><p className="text-xs text-gray-500">Used For</p><p>{selected.Remarks || "—"}</p></div>

                        {isValidation && (
                            <div className="rounded-lg border border-gray-200 p-3 space-y-3">
                                <p className="text-sm font-bold">Validation</p>
                                {series.loading ? (
                                    <p className="text-sm text-gray-500">Checking your RF series...</p>
                                ) : seriesOk ? (
                                    <p className="text-sm text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
                                        This RF will get RF No. {series.data.NextNumber} (series for {series.data.SchoolYear}, {series.data.Remaining} left)
                                    </p>
                                ) : (
                                    <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                                        {series.error || series.data?.Message || "You have no RF series assigned. You cannot validate."}
                                    </p>
                                )}
                                <SearchableSelect
                                    label="Supplier (optional)"
                                    options={supplierOptions}
                                    value={supplier}
                                    onChange={handleSupplierChange}
                                    isClearable
                                    placeholder="Search supplier..."
                                    isLoading={suppliersLoading}
                                    isDisabled={suppliersLoading || Boolean(actionState?.loading)}
                                    noOptionsMessage="No suppliers found"
                                    showSearchIcon={false}
                                />
                                <p className="text-xs text-gray-500">
                                    {supplier
                                        ? "Match every line to one of this supplier's items. Clear the supplier to validate the lines as requested."
                                        : "No supplier: the lines are validated as requested. Enter the quantity and unit price of every line."}
                                </p>
                                {supplierItemsError && <p className="text-sm text-red-600">{supplierItemsError}</p>}
                            </div>
                        )}

                        <div className="rounded-lg border border-gray-200 overflow-hidden">
                            <p className="px-3 py-2 bg-gray-50 border-b text-sm font-bold">Items</p>
                            {isValidation ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                                            <tr>
                                                <th className="px-3 py-2 text-center min-w-[90px]">Qty.</th>
                                                <th className="px-3 py-2 text-left">Unit</th>
                                                <th className="px-3 py-2 text-left">Requested Description</th>
                                                <th className="px-3 py-2 text-left min-w-[280px]">Supplier Item</th>
                                                <th className="px-3 py-2 text-left">UoM</th>
                                                <th className="px-3 py-2 text-right min-w-[130px]">Unit Price</th>
                                                <th className="px-3 py-2 text-right">Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {lineItems.map((item) => {
                                                const pick = picks[item.ReqChildId];
                                                const qty = qtyOf(item);
                                                const price = prices[item.ReqChildId] ?? "";
                                                const editBusy = Boolean(actionState?.loading);
                                                return (
                                                    <tr key={item.ReqChildId} className="border-t border-gray-100 align-top">
                                                        <td className="px-3 py-2 text-center">
                                                            <input
                                                                type="number"
                                                                min={1}
                                                                step={1}
                                                                value={qty}
                                                                onChange={(e) => setQtys((p) => ({ ...p, [item.ReqChildId]: e.target.value }))}
                                                                disabled={editBusy}
                                                                className={`w-20 px-2 py-1.5 border rounded-lg text-sm text-center focus:outline-none focus:ring-2 focus:ring-green-400 ${isValidQty(qty) ? "border-gray-300" : "border-red-400"}`}
                                                            />
                                                            {String(item.Quantity) !== String(qty).trim() && (
                                                                <p className="text-[10px] text-gray-400 mt-1">Requested: {item.Quantity}</p>
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-2">{item.Unit || "—"}</td>
                                                        <td className="px-3 py-2">{item.Description || "—"}</td>
                                                        <td className="px-3 py-2">
                                                            <SearchableSelect
                                                                options={supplierItemOptions}
                                                                value={pick || null}
                                                                onChange={(opt) => handlePick(item.ReqChildId, opt)}
                                                                placeholder={supplier ? "Search stock code or name..." : "No supplier selected"}
                                                                isLoading={supplierItemsLoading}
                                                                isDisabled={!supplier || supplierItemsLoading || Boolean(actionState?.loading)}
                                                                noOptionsMessage="No items found for this supplier"
                                                                showSearchIcon={false}
                                                            />
                                                        </td>
                                                        <td className="px-3 py-2">{pick?.item?.UnitOfMeasure || "—"}</td>
                                                        <td className="px-3 py-2 text-right">
                                                            <input
                                                                type="number"
                                                                min={0}
                                                                step="0.01"
                                                                value={price}
                                                                placeholder="0.00"
                                                                onChange={(e) => handlePriceChange(item.ReqChildId, e.target.value)}
                                                                disabled={editBusy}
                                                                className={`w-28 px-2 py-1.5 border rounded-lg text-sm text-right focus:outline-none focus:ring-2 focus:ring-green-400 ${price === "" || isValidPrice(price) ? "border-gray-300" : "border-red-400"}`}
                                                            />
                                                            {pick && price !== "" && Number(price) !== Number(pick.item.UnitPrice) && (
                                                                <p className="text-[10px] text-gray-400 mt-1">Supplier price: ₱{money(pick.item.UnitPrice)}</p>
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-2 text-right font-semibold">{isValidPrice(price) ? `₱${money(lineAmount(item))}` : "—"}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                        <tfoot>
                                            <tr className="border-t bg-gray-50">
                                                <td colSpan={6} className="px-3 py-2 text-right font-bold">Total</td>
                                                <td className="px-3 py-2 text-right font-bold">₱{money(grandTotal)}</td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            ) : (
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
                                    {(selected.Items || []).map((item, idx) => (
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
                                    <tr className="border-t bg-gray-50">
                                        <td colSpan={4} className="px-3 py-2 text-right font-bold">Total</td>
                                        <td className="px-3 py-2 text-right font-bold">{priced(selected.TotalAmount)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                            )}
                        </div>

                        {(selected.Suppliers || []).length > 0 && (
                            <div className="rounded-lg border border-gray-200">
                                <p className="px-3 py-2 bg-gray-50 border-b text-sm font-bold">Suggested Suppliers</p>
                                <ul className="divide-y divide-gray-100 text-sm">
                                    {selected.Suppliers.map((sup, idx) => (
                                        <li key={sup.SupplierId ?? idx} className="px-3 py-2">
                                            <span className="font-semibold">{sup.CompanyName || `Supplier ${sup.SupplierId}`}</span>
                                            <span className="text-xs text-gray-500 ml-2">{[sup.BillingAddress, sup.ContactPhone].filter(Boolean).join(" · ")}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <div className="rounded-lg border border-gray-200">
                            <p className="px-3 py-2 bg-gray-50 border-b text-sm font-bold">Approval History</p>
                            {historyState?.loading ? (
                                <p className="px-3 py-3 text-sm text-gray-500">Loading...</p>
                            ) : history.length === 0 ? (
                                <p className="px-3 py-3 text-sm text-gray-500">No actions yet.</p>
                            ) : (
                                <ol className="divide-y divide-gray-100 text-sm">
                                    {history.map((h, idx) => (
                                        <li key={idx} className="px-3 py-2">
                                            <p>
                                                <span className="font-semibold">{h.ActionByName || "—"}</span>
                                                <span className="text-gray-500"> ({h.ActionRole})</span>
                                                <span className="text-gray-500"> · {formatDateTime(h.ActionDate)}</span>
                                            </p>
                                            <p className="text-xs text-gray-600">{h.PreviousStatus} → {h.NewStatus}</p>
                                            {h.Remarks && <p className="text-xs text-gray-700 mt-0.5">“{h.Remarks}”</p>}
                                        </li>
                                    ))}
                                </ol>
                            )}
                        </div>

                        <div>
                            <label className="block mb-2 text-sm font-medium text-gray-900">
                                Remarks <span className="text-xs text-gray-500">(required when rejecting)</span>
                            </label>
                            <textarea
                                value={remarks}
                                onChange={(e) => setRemarks(e.target.value)}
                                rows={3}
                                maxLength={500}
                                placeholder="Add remarks for the requester and the next approver"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                            />
                        </div>
                    </div>
                )}
                buttons={[
                    { label: approveLabel, type: "green", onClick: () => askDecision("Approve"), disabled: approveDisabled, closeOnClick: false },
                    { label: "Reject", type: "red", onClick: () => askDecision("Reject"), disabled: Boolean(actionState?.loading), closeOnClick: false },
                    { label: "Close", type: "blue", onClick: closeDetails, closeOnClick: false },
                ]}
            />

            {/* Confirmation */}
            <ModalComponent
                isOpen={Boolean(decision)}
                onClose={() => { if (!actionState?.loading) setDecision(null); }}
                title={<span className="font-bold text-lg text-red-700">Warning</span>}
                body={
                    <div className="text-left space-y-2">
                        <p className="text-center">
                            {decision === "Reject"
                                ? `Reject requisition ${selected?.RfNo ? `RF No. ${selected.RfNo}` : `Ref. #${selected?.RequisitionMasterId}`}? This ends the request.`
                                : `${approveLabel} requisition ${selected?.RfNo ? `RF No. ${selected.RfNo}` : `Ref. #${selected?.RequisitionMasterId}`}?`}
                        </p>
                        {remarks.trim() && <p className="text-sm text-gray-600 border rounded p-2 bg-gray-50">“{remarks.trim()}”</p>}
                    </div>
                }
                size="w-[95vw] max-w-md"
                buttons={[
                    { label: actionState?.loading ? "Saving..." : "Yes", type: decision === "Reject" ? "red" : "green", onClick: confirmDecision, disabled: Boolean(actionState?.loading), closeOnClick: false },
                    { label: "Cancel", type: "blue", onClick: () => { if (!actionState?.loading) setDecision(null); }, closeOnClick: false },
                ]}
            />

            {/* Success / error */}
            <ModalComponent
                isOpen={result.open}
                onClose={() => setResult((r) => ({ ...r, open: false }))}
                title={<span className={`font-bold text-lg ${result.success ? "text-green-700" : "text-red-700"}`}>{result.success ? "Success" : "Error"}</span>}
                body={result.message}
                buttons={[{ label: "OK", type: result.success ? "green" : "red", onClick: () => setResult((r) => ({ ...r, open: false })), closeOnClick: false }]}
            />
        </div>
    );
};

export default RfApprovalDataTable;
