import { useState, useEffect, useCallback, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Eye, Search, X, ClipboardCheck, Printer, Loader2, AlertTriangle, Hash, CheckCircle, Clock, Paperclip, Download, Trash2, FileText, Undo2 } from "lucide-react";
import DataTable from "react-data-table-component";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import {
    fetchGetMmrData,
    fetchMmrPdf,
    fetchMyMmrSeries,
    validateMmrData,
    mmrApprovalActionData,
    fetchMmrAttachmentBlob,
} from "../../states/PurchasingState/Action";

// MMR (Material Receipt Report). The API creates it when a Purchase Order is approved. A Purchasing user
// validates it (invoice / DR details; the first validation also gives it its MMR No. from the validator's
// MMR series), then the Finance Head approves (Closed) or returns it (Open again with the reason).
// Props: defaultStatus = tab selected first ("Open" | "ForApproval" | "Closed" | ""), title, description.

const STATUS_TABS = [
    { value: "Open", label: "Open" },
    { value: "ForApproval", label: "For Approval" },
    { value: "Closed", label: "Closed" },
    { value: "", label: "All" },
];

const STATUS_BADGE = {
    Open: { cls: "bg-blue-100 text-blue-700", Icon: Clock, label: "Open" },
    ForApproval: { cls: "bg-yellow-100 text-yellow-700", Icon: Clock, label: "For Approval" },
    Closed: { cls: "bg-green-100 text-green-700", Icon: CheckCircle, label: "Closed" },
};

const MAX_INVOICE = 50;
const MAX_DR = 50;
const MAX_REMARKS = 500;
// SI (sales invoice) files: required to validate, same limits as the API (MmrAttachmentStorage)
const SI_MAX_FILES = 5;
const SI_MAX_BYTES = 10 * 1024 * 1024;
const SI_ACCEPT = ".pdf,.jpg,.jpeg,.png";
const SI_TYPES = /\.(pdf|jpe?g|png)$/i;
const fileSize = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

const currency = (val = 0) =>
    `\u20B1${Number(val || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDate = (d) => (d ? new Date(d).toLocaleDateString("en-PH") : "\u2014");
const formatDateTime = (d) => (d ? new Date(d).toLocaleString("en-PH") : "\u2014");

// Today as YYYY-MM-DD in the browser's local time (the max of the Date Received input)
const todayString = () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

// An MMR that the Finance Head sent back: Open again with the reason kept in ApprovalRemarks
const isReturned = (r) => r?.Status === "Open" && Boolean(r?.ApprovalRemarks);

const saveBlob = (blob, fileName) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const StatusBadge = ({ row }) => {
    const cfg = STATUS_BADGE[row.Status] || { cls: "bg-gray-100 text-gray-600", Icon: Clock, label: row.Status };
    return (
        <div className="py-2">
            <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit ${cfg.cls}`}>
                <cfg.Icon className="w-3 h-3" />
                {row.StatusLabel || cfg.label}
            </span>
            {isReturned(row) && <p className="text-xs text-red-600 font-semibold mt-1">Returned</p>}
        </div>
    );
};

const Detail = ({ label, value, mono }) => (
    <div>
        <p className="text-xs text-gray-500 font-medium">{label}</p>
        <p className={`text-sm font-semibold text-gray-900 break-words ${mono ? "font-mono" : ""}`}>{value || "\u2014"}</p>
    </div>
);

const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400";

const customStyles = {
    headRow: { style: { backgroundColor: "#f9fafb", borderBottom: "2px solid #e5e7eb", minHeight: "48px" } },
    headCells: {
        style: {
            fontSize: "11px", fontWeight: "700", textTransform: "uppercase", color: "#6b7280",
            paddingLeft: "16px", paddingRight: "16px",
        },
    },
    rows: { style: { minHeight: "60px", "&:hover": { backgroundColor: "#f0fdf4", cursor: "pointer" } } },
    cells: { style: { paddingLeft: "16px", paddingRight: "16px" } },
};

const EMPTY_FORM = { invoiceNo: "", invoiceDate: "", drNo: "", dateReceived: "", remarks: "" };

const MmrDataTable = ({
    defaultStatus = "Open",
    title = "Material Receipt Reports",
    description = "Validate the delivery of each approved Purchase Order",
}) => {
    const dispatch = useDispatch();
    const { loading = false, data = [], error = "", totalRecords = 0 } = useSelector((s) => s.purchasing?.mmrState || {});
    const validateState = useSelector((s) => s.purchasing?.validateMmrState);
    const approvalState = useSelector((s) => s.purchasing?.mmrApprovalActionState);
    const rows = Array.isArray(data) ? data : [];

    // -- Table state -----------------------------------------------------------
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState(defaultStatus);

    // -- Details modal, validation form and approval ---------------------------
    const [selected, setSelected] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [approvalRemarks, setApprovalRemarks] = useState("");
    const [confirmValidate, setConfirmValidate] = useState(false);
    const [decision, setDecision] = useState(null); // "Approve" | "Reject"
    const [series, setSeries] = useState({ loading: false, data: null, error: "" });
    const [result, setResult] = useState({ open: false, success: false, message: "" });
    const isSubmitting = useRef(false);

    // -- SI attachments (new files picked, earlier files marked for removal, viewer) ---
    const [siFiles, setSiFiles] = useState([]);
    const [siRemoveIds, setSiRemoveIds] = useState([]);
    const [siError, setSiError] = useState("");
    const [siView, setSiView] = useState(null);   // { att, url }
    const [siBusyId, setSiBusyId] = useState(null);
    const siInputRef = useRef(null);

    // -- PDF viewer / download -------------------------------------------------
    const [pdfMmr, setPdfMmr] = useState(null);
    const [pdfUrl, setPdfUrl] = useState("");
    const [pdfLoading, setPdfLoading] = useState(false);
    const [downloadingId, setDownloadingId] = useState(null);

    const fetchData = useCallback(() => {
        dispatch(fetchGetMmrData(page, pageSize, search, statusFilter));
    }, [dispatch, page, pageSize, search, statusFilter]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Release the PDF object URL when the viewer closes or shows another MMR
    useEffect(() => () => { if (pdfUrl) URL.revokeObjectURL(pdfUrl); }, [pdfUrl]);

    // The MMR No. banner of the validation form (only needed while the MMR has no number yet)
    const needsSeries = Boolean(selected?.CanValidate && !selected?.MmrNo);
    const selectedId = selected?.MmrId;
    useEffect(() => {
        if (!needsSeries) return undefined;
        let cancelled = false;
        setSeries({ loading: true, data: null, error: "" });
        (async () => {
            const res = await fetchMyMmrSeries();
            if (cancelled) return;
            setSeries(res.ok ? { loading: false, data: res.data, error: "" } : { loading: false, data: null, error: res.error });
        })();
        return () => { cancelled = true; };
    }, [needsSeries, selectedId]);

    const showResult = (success, message) => setResult({ open: true, success, message });

    // -- Details ---------------------------------------------------------------
    const openDetails = (row) => {
        setSelected(row);
        setForm({
            invoiceNo: row.InvoiceNo || "",
            invoiceDate: row.InvoiceDate ? String(row.InvoiceDate).slice(0, 10) : "",
            drNo: row.DrNo || "",
            dateReceived: row.DateReceived ? String(row.DateReceived).slice(0, 10) : "",
            remarks: row.Remarks || "",
        });
        setApprovalRemarks("");
        setConfirmValidate(false);
        setDecision(null);
        setSiFiles([]);
        setSiRemoveIds([]);
        setSiError("");
    };

    // -- SI attachments --------------------------------------------------------
    const keptAttachments = (selected?.Attachments || []).filter((a) => !siRemoveIds.includes(a.AttachmentId));
    const siCount = keptAttachments.length + siFiles.length;

    const pickSiFiles = (list) => {
        setSiError("");
        const picked = Array.from(list || []);
        const bad = picked.find((f) => !SI_TYPES.test(f.name) || f.size === 0 || f.size > SI_MAX_BYTES);
        if (bad) {
            setSiError(!SI_TYPES.test(bad.name) ? `"${bad.name}" is not a PDF, JPG or PNG file.` : bad.size === 0 ? `"${bad.name}" is empty.` : `"${bad.name}" is larger than 10 MB.`);
        }
        const ok = picked.filter((f) => SI_TYPES.test(f.name) && f.size > 0 && f.size <= SI_MAX_BYTES);
        setSiFiles((prev) => {
            const merged = [...prev, ...ok.filter((f) => !prev.some((p) => p.name === f.name && p.size === f.size))];
            const room = SI_MAX_FILES - keptAttachments.length;
            if (merged.length > room) setSiError(`An MMR can have at most ${SI_MAX_FILES} SI files.`);
            return merged.slice(0, Math.max(0, room));
        });
        if (siInputRef.current) siInputRef.current.value = "";
    };

    const openAttachment = async (att) => {
        if (siBusyId) return;
        setSiBusyId(att.AttachmentId);
        const res = await fetchMmrAttachmentBlob(att.AttachmentId);
        setSiBusyId(null);
        if (!res.ok) { showResult(false, res.error); return; }
        setSiView({ att, url: URL.createObjectURL(res.blob) });
    };
    const closeAttachment = () => { if (siView) URL.revokeObjectURL(siView.url); setSiView(null); };
    const downloadAttachment = async (att) => {
        if (siBusyId) return;
        setSiBusyId(att.AttachmentId);
        const res = await fetchMmrAttachmentBlob(att.AttachmentId, true);
        setSiBusyId(null);
        if (!res.ok) { showResult(false, res.error); return; }
        saveBlob(res.blob, att.FileName);
    };

    // Read-only list of the SI files (shown to everyone who can open the MMR)
    const attachmentList = (list, { removable = false } = {}) => (
        <ul className="divide-y divide-gray-100 border border-gray-200 rounded-lg">
            {list.map((a) => {
                const removed = siRemoveIds.includes(a.AttachmentId);
                return (
                    <li key={a.AttachmentId} className={`flex items-center gap-3 px-3 py-2 text-sm ${removed ? "bg-red-50" : ""}`}>
                        <FileText size={16} className="text-gray-400 shrink-0" />
                        <div className="flex-1 min-w-0">
                            <p className={`truncate font-medium ${removed ? "line-through text-gray-400" : "text-gray-900"}`}>{a.FileName}</p>
                            <p className="text-xs text-gray-500">{fileSize(a.FileSize)} · {a.UploadedByName || "—"} · {formatDateTime(a.DateUploaded)}</p>
                        </div>
                        {!removed && (
                            <>
                                <button type="button" title="View" disabled={!!siBusyId} onClick={() => openAttachment(a)} className="text-green-700 hover:text-green-900 disabled:opacity-40">
                                    {siBusyId === a.AttachmentId ? <Loader2 size={16} className="animate-spin" /> : <Eye size={16} />}
                                </button>
                                <button type="button" title="Download" disabled={!!siBusyId} onClick={() => downloadAttachment(a)} className="text-blue-600 hover:text-blue-800 disabled:opacity-40"><Download size={16} /></button>
                            </>
                        )}
                        {removable && (
                            removed
                                ? <button type="button" title="Keep this file" onClick={() => setSiRemoveIds((ids) => ids.filter((x) => x !== a.AttachmentId))} className="text-gray-600 hover:text-gray-900"><Undo2 size={16} /></button>
                                : <button type="button" title="Remove this file" onClick={() => setSiRemoveIds((ids) => [...ids, a.AttachmentId])} className="text-red-500 hover:text-red-700"><Trash2 size={16} /></button>
                        )}
                    </li>
                );
            })}
        </ul>
    );

    const busy = Boolean(validateState?.loading || approvalState?.loading);

    const closeDetails = () => {
        if (busy) return;
        setSelected(null);
        setDecision(null);
        setConfirmValidate(false);
    };

    const setField = (field, value) => setForm((f) => ({ ...f, [field]: value }));

    // -- Validation ------------------------------------------------------------
    // What still blocks the validation, in plain words (the shared buttons ignore `disabled`,
    // so a click must explain why nothing happens)
    const validationProblems = () => {
        const problems = [];
        const invoice = form.invoiceNo.trim();
        if (!invoice) problems.push("Enter the Invoice No.");
        else if (invoice.length > MAX_INVOICE) problems.push(`Invoice No. can be at most ${MAX_INVOICE} characters.`);
        if (!form.invoiceDate) problems.push("Enter the Invoice Date (Accounts Payable uses it for the due date).");
        else if (form.invoiceDate > todayString()) problems.push("Invoice Date cannot be in the future.");
        if (form.drNo.trim().length > MAX_DR) problems.push(`DR No. can be at most ${MAX_DR} characters.`);
        if (form.dateReceived && form.dateReceived > todayString()) problems.push("Date Received cannot be in the future.");
        if (form.remarks.trim().length > MAX_REMARKS) problems.push(`Remarks can be at most ${MAX_REMARKS} characters.`);
        if (siCount < 1) problems.push("Attach the SI (sales invoice) as a PDF or image.");
        else if (siCount > SI_MAX_FILES) problems.push(`An MMR can have at most ${SI_MAX_FILES} SI files.`);
        if (!selected?.MmrNo) {
            if (series.loading) problems.push("Your MMR series is still loading. Please wait a moment.");
            else if (!series.data?.HasSeries) {
                problems.push(series.error || series.data?.Message || "You have no MMR series assigned. Ask the Purchasing Head to create one in MMR No. Series.");
            }
        }
        return problems;
    };

    const askValidate = () => {
        if (busy) return;
        const problems = validationProblems();
        if (problems.length > 0) {
            showResult(false, (
                <div className="text-left">
                    <p className="mb-2">This MMR can't be validated yet:</p>
                    <ul className="list-disc pl-5 space-y-1">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
                </div>
            ));
            return;
        }
        setConfirmValidate(true);
    };

    const doValidate = async () => {
        if (isSubmitting.current || !selected) return;
        isSubmitting.current = true;
        const res = await dispatch(validateMmrData({
            MmrId: selected.MmrId,
            InvoiceNo: form.invoiceNo.trim(),
            InvoiceDate: form.invoiceDate,
            DrNo: form.drNo.trim() || null,
            DateReceived: form.dateReceived || null,
            Remarks: form.remarks.trim() || null,
            Files: siFiles,
            RemoveAttachmentIds: siRemoveIds,
        }));
        isSubmitting.current = false;
        setConfirmValidate(false);
        if (res.ok) {
            setSelected(null);
            fetchData();
        }
        showResult(res.ok, res.ok ? res.message || "The MMR was validated." : res.error || "Could not validate the MMR. Please try again.");
    };

    // -- Approval (Finance Head) ----------------------------------------------
    const askDecision = (value) => {
        if (busy) return;
        if (value === "Reject" && !approvalRemarks.trim()) {
            showResult(false, "Please give the reason for rejecting this MMR in Remarks.");
            return;
        }
        setDecision(value);
    };

    const doDecision = async () => {
        if (isSubmitting.current || !selected || !decision) return;
        isSubmitting.current = true;
        const res = await dispatch(mmrApprovalActionData({
            MmrId: selected.MmrId,
            Action: decision,
            Remarks: approvalRemarks.trim(),
        }));
        isSubmitting.current = false;
        setDecision(null);
        if (res.ok) {
            setSelected(null);
            fetchData();
        }
        showResult(res.ok, res.ok ? res.message || "Saved." : res.error || "Could not save the decision. Please try again.");
    };

    // -- PDF -------------------------------------------------------------------
    const handlePrint = async (row) => {
        if (pdfLoading) return;
        setPdfMmr(row);
        setPdfUrl("");
        setPdfLoading(true);
        const res = await fetchMmrPdf(row.MmrId, false);
        setPdfLoading(false);
        if (!res.ok) {
            setPdfMmr(null);
            showResult(false, res.error);
            return;
        }
        setPdfUrl(URL.createObjectURL(res.blob));
    };

    const closePdf = () => {
        setPdfMmr(null);
        setPdfUrl("");
    };

    const handleDownload = async (row) => {
        if (downloadingId) return;
        setDownloadingId(row.MmrId);
        const res = await fetchMmrPdf(row.MmrId, true);
        setDownloadingId(null);
        if (!res.ok) {
            showResult(false, res.error);
            return;
        }
        saveBlob(res.blob, res.fileName || `MMR-${row.MmrNo || row.MmrId}.pdf`);
    };

    // -- Columns ---------------------------------------------------------------
    const columns = [
        {
            name: "MMR No.",
            selector: (r) => r.MmrNo || "",
            sortable: true,
            minWidth: "110px",
            cell: (r) => <span className="text-xs font-mono font-bold text-gray-900">{r.MmrNo || "\u2014"}</span>,
        },
        {
            name: "Date",
            selector: (r) => r.MmrDate,
            sortable: true,
            minWidth: "100px",
            cell: (r) => <span className="text-xs font-semibold text-gray-900">{formatDate(r.MmrDate)}</span>,
        },
        {
            name: "PO No.",
            selector: (r) => r.PoNumber || "",
            sortable: true,
            minWidth: "150px",
            cell: (r) => <span className="text-xs font-mono text-gray-900">{r.PoNumber || "\u2014"}</span>,
        },
        {
            name: "RF No.",
            selector: (r) => r.RfNo || "",
            minWidth: "90px",
            omit: window.innerWidth < 1024,
            cell: (r) => <span className="text-xs font-mono text-gray-700">{r.RfNo || "\u2014"}</span>,
        },
        {
            name: "Supplier",
            selector: (r) => r.SupplierName || "",
            sortable: true,
            minWidth: "160px",
            grow: 2,
            cell: (r) => <span className="text-sm text-gray-900 truncate">{r.SupplierName || "\u2014"}</span>,
        },
        {
            name: "Invoice No.",
            selector: (r) => r.InvoiceNo || "",
            minWidth: "110px",
            omit: window.innerWidth < 1280,
            cell: (r) => <span className="text-xs font-mono text-gray-700">{r.InvoiceNo || "\u2014"}</span>,
        },
        {
            name: "Total",
            selector: (r) => r.TotalAmount || 0,
            sortable: true,
            minWidth: "120px",
            cell: (r) => <span className="text-sm font-bold text-green-700">{currency(r.TotalAmount)}</span>,
        },
        {
            name: "Status",
            selector: (r) => r.Status || "",
            sortable: true,
            minWidth: "130px",
            cell: (r) => <StatusBadge row={r} />,
        },
        {
            name: "Actions",
            minWidth: "110px",
            maxWidth: "120px",
            center: true,
            cell: (r) => (
                <div className="flex items-center gap-1">
                    <button
                        onClick={(e) => { e.stopPropagation(); openDetails(r); }}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        title="View MMR"
                    >
                        <Eye size={18} />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); handlePrint(r); }}
                        disabled={pdfLoading}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Print MMR (PDF)"
                    >
                        <Printer size={18} />
                    </button>
                </div>
            ),
        },
    ];

    // -- Series banner of the validation form ---------------------------------
    const seriesBanner = () => {
        if (!selected?.CanValidate) return null;
        if (selected.MmrNo) {
            return (
                <div className="bg-blue-50 border border-blue-300 text-blue-800 text-sm px-3 py-2 rounded-lg flex items-center gap-2">
                    <Hash size={16} /> MMR No. {selected.MmrNo} will be kept.
                </div>
            );
        }
        if (series.loading) {
            return (
                <div className="bg-gray-50 border border-gray-200 text-gray-600 text-sm px-3 py-2 rounded-lg flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin" /> Checking your MMR series...
                </div>
            );
        }
        if (series.data?.HasSeries) {
            return (
                <div className="bg-green-50 border border-green-300 text-green-800 text-sm px-3 py-2 rounded-lg flex items-center gap-2">
                    <Hash size={16} />
                    This MMR will get MMR No. {series.data.NextNumber} (series for SY {series.data.SchoolYear}, {series.data.Remaining} left).
                </div>
            );
        }
        return (
            <div className="bg-red-50 border border-red-300 text-red-700 text-sm px-3 py-2 rounded-lg flex items-center gap-2">
                <AlertTriangle size={16} />
                {series.error || series.data?.Message || "You have no MMR series assigned. Ask the Purchasing Head to create one in MMR No. Series."}
            </div>
        );
    };

    const items = Array.isArray(selected?.Items) ? selected.Items : [];

    const detailButtons = () => {
        if (selected?.CanValidate) {
            return [
                { label: validateState?.loading ? "Saving..." : "Validate", type: "green", onClick: askValidate, closeOnClick: false },
                { label: "Close", type: "blue", onClick: closeDetails, closeOnClick: false },
            ];
        }
        if (selected?.CanApprove) {
            return [
                { label: "Approve", type: "green", onClick: () => askDecision("Approve"), closeOnClick: false },
                { label: "Reject", type: "red", onClick: () => askDecision("Reject"), closeOnClick: false },
                { label: "Close", type: "blue", onClick: closeDetails, closeOnClick: false },
            ];
        }
        return [{ label: "Close", type: "blue", onClick: closeDetails, closeOnClick: false }];
    };

    const mmrLabel = selected?.MmrNo ? `MMR No. ${selected.MmrNo}` : `PO ${selected?.PoNumber || ""}`;

    return (
        <div className="w-full pt-2">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                {/* Header */}
                <div className="bg-gradient-to-r from-green-600 to-green-500 px-4 sm:px-6 py-4 sm:py-5">
                    <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                        <ClipboardCheck size={20} className="sm:w-6 sm:h-6" />
                        {title}
                    </h2>
                    <p className="text-green-100 text-xs sm:text-sm mt-1">{description}</p>
                </div>

                {/* Status tabs */}
                <div className="border-b border-gray-200 bg-white px-4 sm:px-6 pt-3 flex flex-wrap gap-2">
                    {STATUS_TABS.map((tab) => (
                        <button
                            key={tab.label}
                            onClick={() => { setStatusFilter(tab.value); setPage(1); }}
                            className={`px-4 py-2 text-sm font-semibold rounded-t-lg border-b-2 transition-colors ${
                                statusFilter === tab.value
                                    ? "border-green-600 text-green-700 bg-green-50"
                                    : "border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Search */}
                <div className="border-b border-gray-200 bg-gray-50 px-4 sm:px-6 py-3 sm:py-4">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                            <input
                                type="text"
                                placeholder="Search by MMR No., PO No., RF No., supplier, invoice..."
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent"
                            />
                        </div>
                        {search && (
                            <button
                                onClick={() => { setSearch(""); setPage(1); }}
                                className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
                            >
                                <X size={16} />
                                <span>Clear</span>
                            </button>
                        )}
                    </div>
                </div>

                {error && (
                    <div className="mx-4 sm:mx-6 mt-4 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg flex items-center justify-between">
                        <span>Could not load the MMRs: {error}</span>
                        <button onClick={fetchData} className="font-semibold hover:underline">Retry</button>
                    </div>
                )}

                <div className="overflow-x-auto">
                    <div className="min-w-full inline-block align-middle">
                        <DataTable
                            columns={columns}
                            data={rows}
                            progressPending={loading}
                            pagination
                            paginationServer
                            paginationTotalRows={totalRecords ?? 0}
                            paginationDefaultPage={page}
                            onChangePage={(p) => setPage(p)}
                            onChangeRowsPerPage={(size, p) => { setPageSize(size); setPage(p); }}
                            highlightOnHover
                            pointerOnHover
                            responsive
                            customStyles={customStyles}
                            onRowClicked={openDetails}
                            noDataComponent={
                                <div className="py-12 sm:py-16 text-center px-4">
                                    <ClipboardCheck className="mx-auto text-gray-300 mb-4" size={48} />
                                    <p className="text-gray-500 font-medium text-base sm:text-lg">No MMRs found</p>
                                    <p className="text-gray-400 text-sm mt-1">An MMR appears here once its Purchase Order is approved.</p>
                                </div>
                            }
                        />
                    </div>
                </div>
            </div>

            {/* Details (view, validate, approve) */}
            <ModalComponent
                isOpen={!!selected}
                onClose={closeDetails}
                title={
                    <div className="flex items-center gap-2 justify-center">
                        <div className="bg-green-600 text-white rounded-lg p-2"><ClipboardCheck size={20} /></div>
                        <span className="font-bold text-base sm:text-lg text-gray-900">Material Receipt Report {selected?.MmrNo || ""}</span>
                    </div>
                }
                size="w-[95vw] max-w-4xl"
                body={selected && (
                    <div className="text-left space-y-4 pb-2">
                        {isReturned(selected) && (
                            <div className="bg-red-50 border-2 border-red-400 rounded-lg px-4 py-3">
                                <p className="text-sm font-bold text-red-700 flex items-center gap-2">
                                    <AlertTriangle size={16} /> Returned by the Finance Head
                                </p>
                                <p className="text-sm text-red-800 mt-1 whitespace-pre-wrap">{selected.ApprovalRemarks}</p>
                                <p className="text-xs text-red-600 mt-1">Fix what was asked and validate this MMR again.</p>
                            </div>
                        )}

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                            <Detail label="MMR No." value={selected.MmrNo} mono />
                            <Detail label="MMR Date" value={formatDate(selected.MmrDate)} />
                            <div>
                                <p className="text-xs text-gray-500 font-medium">Status</p>
                                <StatusBadge row={selected} />
                            </div>
                            <Detail label="PO No." value={selected.PoNumber} mono />
                            <Detail label="RF No." value={selected.RfNo} mono />
                            <Detail label="Requested By" value={selected.RequestorName} />
                            <Detail label="Campus" value={selected.CampusName} />
                            <Detail label="Supplier" value={selected.SupplierName} />
                            <Detail label="Total Amount" value={currency(selected.TotalAmount)} />
                        </div>

                        {/* Items */}
                        <div className="overflow-x-auto border border-gray-200 rounded-lg">
                            <table className="w-full text-sm">
                                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                    <tr>
                                        <th className="px-3 py-2 text-right">Qty</th>
                                        <th className="px-3 py-2 text-left">Unit</th>
                                        <th className="px-3 py-2 text-left">Description</th>
                                        <th className="px-3 py-2 text-right">Unit Cost</th>
                                        <th className="px-3 py-2 text-right">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.length === 0 && (
                                        <tr><td colSpan={5} className="px-3 py-4 text-center text-gray-400">No items</td></tr>
                                    )}
                                    {items.map((it, i) => (
                                        <tr key={it.MmrChildId ?? i} className="border-t border-gray-100">
                                            <td className="px-3 py-2 text-right">{it.Quantity}</td>
                                            <td className="px-3 py-2">{it.UnitOfMeasure || "\u2014"}</td>
                                            <td className="px-3 py-2">{it.ItemDescription || "\u2014"}</td>
                                            <td className="px-3 py-2 text-right">{currency(it.UnitCost)}</td>
                                            <td className="px-3 py-2 text-right">{currency(it.Amount)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className="border-t-2 border-gray-200 bg-gray-50 font-bold">
                                        <td colSpan={4} className="px-3 py-2 text-right">Total</td>
                                        <td className="px-3 py-2 text-right text-green-700">{currency(selected.TotalAmount)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>

                        {/* Validation form (Purchasing) */}
                        {selected.CanValidate ? (
                            <div className="space-y-3 border border-gray-200 rounded-lg p-4">
                                <p className="text-sm font-bold text-gray-900">Validation</p>
                                {seriesBanner()}
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                    <div>
                                        <label className="block mb-1 text-sm font-medium text-gray-700">
                                            Invoice No. <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            maxLength={MAX_INVOICE}
                                            value={form.invoiceNo}
                                            onChange={(e) => setField("invoiceNo", e.target.value)}
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className="block mb-1 text-sm font-medium text-gray-700">
                                            Invoice Date <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="date"
                                            max={todayString()}
                                            value={form.invoiceDate}
                                            onChange={(e) => setField("invoiceDate", e.target.value)}
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className="block mb-1 text-sm font-medium text-gray-700">DR No.</label>
                                        <input
                                            type="text"
                                            maxLength={MAX_DR}
                                            value={form.drNo}
                                            onChange={(e) => setField("drNo", e.target.value)}
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className="block mb-1 text-sm font-medium text-gray-700">Date Received</label>
                                        <input
                                            type="date"
                                            max={todayString()}
                                            value={form.dateReceived}
                                            onChange={(e) => setField("dateReceived", e.target.value)}
                                            className={inputClass}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block mb-1 text-sm font-medium text-gray-700">Remarks</label>
                                    <textarea
                                        rows={2}
                                        maxLength={MAX_REMARKS}
                                        value={form.remarks}
                                        onChange={(e) => setField("remarks", e.target.value)}
                                        placeholder="Optional"
                                        className={inputClass}
                                    />
                                </div>
                                <div>
                                    <label className="block mb-1 text-sm font-medium text-gray-700">
                                        SI (Sales Invoice) <span className="text-red-500">*</span>
                                        <span className="text-xs text-gray-500 font-normal"> PDF, JPG or PNG, up to 10 MB each, {SI_MAX_FILES} files at most</span>
                                    </label>
                                    {(selected.Attachments || []).length > 0 && <div className="mb-2">{attachmentList(selected.Attachments, { removable: true })}</div>}
                                    {siFiles.length > 0 && (
                                        <ul className="mb-2 divide-y divide-gray-100 border border-green-200 bg-green-50 rounded-lg">
                                            {siFiles.map((f, i) => (
                                                <li key={`${f.name}-${f.size}-${i}`} className="flex items-center gap-3 px-3 py-2 text-sm">
                                                    <Paperclip size={16} className="text-green-700 shrink-0" />
                                                    <span className="flex-1 truncate">{f.name} <span className="text-xs text-gray-500">({fileSize(f.size)}, new)</span></span>
                                                    <button type="button" title="Remove" onClick={() => setSiFiles((list) => list.filter((_, k) => k !== i))} className="text-red-500 hover:text-red-700"><X size={16} /></button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                    {siCount < SI_MAX_FILES && (
                                        <label className="flex items-center justify-center gap-2 border-2 border-dashed border-gray-300 rounded-lg px-4 py-3 text-sm text-gray-600 cursor-pointer hover:border-green-400 hover:bg-green-50">
                                            <Paperclip size={16} /> {siCount === 0 ? "Attach the SI (required)" : "Attach another file"}
                                            <input ref={siInputRef} type="file" accept={SI_ACCEPT} multiple className="hidden" onChange={(e) => pickSiFiles(e.target.files)} />
                                        </label>
                                    )}
                                    {siError && <p className="text-xs text-red-600 mt-1">{siError}</p>}
                                    {siCount === 0 && !siError && <p className="text-xs text-red-600 mt-1">The MMR can't be validated without the SI.</p>}
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border border-gray-200 rounded-lg p-4">
                                <Detail label="Invoice No." value={selected.InvoiceNo} mono />
                                <Detail label="Invoice Date" value={selected.InvoiceDate ? formatDate(selected.InvoiceDate) : ""} />
                                <Detail label="DR No." value={selected.DrNo} mono />
                                <Detail label="Date Received" value={selected.DateReceived ? formatDate(selected.DateReceived) : ""} />
                                <Detail label="Validated By" value={selected.ValidatedByName} />
                                <Detail label="Date Validated" value={selected.DateValidated ? formatDateTime(selected.DateValidated) : ""} />
                                <Detail label="Closed By" value={selected.ClosedByName} />
                                <Detail label="Date Closed" value={selected.DateClosed ? formatDateTime(selected.DateClosed) : ""} />
                                <div className="col-span-2 sm:col-span-3">
                                    <Detail label="Remarks" value={selected.Remarks} />
                                </div>
                                <div className="col-span-2 sm:col-span-3">
                                    <p className="text-xs text-gray-500 font-medium mb-1 flex items-center gap-1"><Paperclip size={12} /> SI (Sales Invoice)</p>
                                    {(selected.Attachments || []).length > 0
                                        ? attachmentList(selected.Attachments)
                                        : <p className="text-sm text-red-600 font-semibold">No SI attached{selected.CanApprove ? ". Reject this MMR so the Purchasing office can upload the SI." : "."}</p>}
                                </div>
                            </div>
                        )}

                        {/* Approval info when it is not the returned banner */}
                        {!isReturned(selected) && selected.ApprovalRemarks && (
                            <div className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3">
                                <p className="text-xs text-gray-500 font-medium">Finance Head remarks</p>
                                <p className="text-sm text-gray-900 whitespace-pre-wrap">{selected.ApprovalRemarks}</p>
                            </div>
                        )}

                        {/* Finance Head decision */}
                        {selected.CanApprove && (
                            <div>
                                <label className="block mb-1 text-sm font-medium text-gray-900">
                                    Remarks <span className="text-xs text-gray-500">(required when rejecting)</span>
                                </label>
                                <textarea
                                    rows={3}
                                    maxLength={MAX_REMARKS}
                                    value={approvalRemarks}
                                    onChange={(e) => setApprovalRemarks(e.target.value)}
                                    placeholder="Tell the Purchasing office what to fix"
                                    className={inputClass}
                                />
                            </div>
                        )}
                    </div>
                )}
                buttons={detailButtons()}
            />

            {/* Validate confirmation */}
            <ModalComponent
                isOpen={confirmValidate}
                onClose={() => { if (!validateState?.loading) setConfirmValidate(false); }}
                title={<span className="font-bold text-lg text-yellow-600">Warning</span>}
                size="w-[95vw] max-w-md"
                body={
                    <div className="text-left space-y-1 text-sm text-gray-700">
                        <p className="text-center font-semibold text-gray-900 mb-2">Validate this MMR?</p>
                        <p><span className="font-semibold">PO:</span> {selected?.PoNumber}</p>
                        <p><span className="font-semibold">Invoice No.:</span> {form.invoiceNo.trim()}</p>
                        <p><span className="font-semibold">Invoice Date:</span> {form.invoiceDate}</p>
                        {form.drNo.trim() && <p><span className="font-semibold">DR No.:</span> {form.drNo.trim()}</p>}
                        <p><span className="font-semibold">SI files:</span> {siCount}{siFiles.length > 0 ? ` (${siFiles.length} new)` : ""}</p>
                        <p className="text-xs text-gray-500 pt-2">It goes to the Finance Head for approval.</p>
                    </div>
                }
                buttons={[
                    { label: validateState?.loading ? "Saving..." : "Yes", type: "green", onClick: doValidate, closeOnClick: false },
                    { label: "Cancel", type: "blue", onClick: () => { if (!validateState?.loading) setConfirmValidate(false); }, closeOnClick: false },
                ]}
            />

            {/* Approve / reject confirmation */}
            <ModalComponent
                isOpen={!!decision}
                onClose={() => { if (!approvalState?.loading) setDecision(null); }}
                title={<span className={`font-bold text-lg ${decision === "Reject" ? "text-red-700" : "text-green-700"}`}>{decision} MMR</span>}
                size="w-[95vw] max-w-md"
                body={
                    <div className="text-left space-y-2">
                        <p className="text-sm text-center">
                            {decision === "Reject"
                                ? `Reject ${mmrLabel}? It goes back to Purchasing as Open.`
                                : `Approve ${mmrLabel}? It will be closed.`}
                        </p>
                        {approvalRemarks.trim() && (
                            <p className="text-sm text-gray-600 border rounded p-2 bg-gray-50">{approvalRemarks.trim()}</p>
                        )}
                    </div>
                }
                buttons={[
                    { label: approvalState?.loading ? "Saving..." : "Yes", type: decision === "Reject" ? "red" : "green", onClick: doDecision, closeOnClick: false },
                    { label: "Cancel", type: "blue", onClick: () => { if (!approvalState?.loading) setDecision(null); }, closeOnClick: false },
                ]}
            />

            {/* PDF viewer */}
            <ModalComponent
                isOpen={!!pdfMmr}
                onClose={closePdf}
                title={
                    <div className="flex items-center gap-2 justify-center">
                        <div className="bg-green-600 text-white rounded-lg p-2"><Printer size={20} /></div>
                        <span className="font-bold text-base sm:text-lg text-gray-900">
                            MMR {pdfMmr?.MmrNo || pdfMmr?.PoNumber || ""}
                        </span>
                    </div>
                }
                size="w-[95vw] max-w-5xl"
                body={
                    <div className="p-2 h-[75vh]">
                        {pdfLoading || !pdfUrl ? (
                            <div className="h-full flex flex-col items-center justify-center text-gray-500 gap-2">
                                <Loader2 size={32} className="animate-spin text-green-600" />
                                <span className="text-sm">Generating the MMR...</span>
                            </div>
                        ) : (
                            <iframe title={`MMR ${pdfMmr?.MmrNo || ""}`} src={pdfUrl} className="w-full h-full rounded-lg border border-gray-200" />
                        )}
                    </div>
                }
                buttons={[
                    {
                        label: downloadingId ? "Downloading..." : "Download PDF",
                        type: "green",
                        closeOnClick: false,
                        onClick: () => { if (pdfMmr && !downloadingId) handleDownload(pdfMmr); },
                    },
                    { label: "Close", type: "blue", onClick: closePdf },
                ]}
            />

            {/* SI attachment viewer */}
            <ModalComponent
                isOpen={!!siView}
                onClose={closeAttachment}
                title={<span className="font-bold text-base sm:text-lg text-gray-900 break-all">{siView?.att.FileName}</span>}
                size="w-[95vw] max-w-5xl"
                body={siView && (
                    <div className="p-2 h-[75vh] flex items-center justify-center">
                        {siView.att.ContentType === "application/pdf"
                            ? <iframe title={siView.att.FileName} src={siView.url} className="w-full h-full rounded-lg border border-gray-200" />
                            : <img src={siView.url} alt={siView.att.FileName} className="max-w-full max-h-full object-contain rounded-lg" />}
                    </div>
                )}
                buttons={[
                    { label: "Download", type: "green", closeOnClick: false, onClick: () => { if (siView) downloadAttachment(siView.att); } },
                    { label: "Close", type: "blue", onClick: closeAttachment },
                ]}
            />

            {/* Result */}
            <ModalComponent
                isOpen={result.open}
                onClose={() => setResult((r) => ({ ...r, open: false }))}
                title={<span className={`font-bold text-lg ${result.success ? "text-green-700" : "text-red-700"}`}>{result.success ? "Success" : "Warning"}</span>}
                body={typeof result.message === "string" ? <p className="p-4 text-sm text-gray-700">{result.message}</p> : <div className="p-4 text-sm text-gray-700">{result.message}</div>}
                buttons={[{ label: "OK", type: result.success ? "green" : "red", onClick: () => setResult((r) => ({ ...r, open: false })), closeOnClick: false }]}
            />
        </div>
    );
};

export default MmrDataTable;
