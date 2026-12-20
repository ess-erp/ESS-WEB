import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    Receipt, Plus, Printer, Send, CheckCircle2, AlertTriangle, Ban, Undo2, XCircle, HandCoins, Pencil, RefreshCw, CalendarClock, FileCheck2,
} from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import SearchableSelect from "../../components/ButtonsComponents/SearchableSelect";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import { extractUserRoles } from "../../utils/roleUtils";
import {
    fetchGetCoaFlatData, fetchBankAccounts,
    fetchApSuppliers, fetchApBills, fetchSaveDirectApBill, fetchApBillPaidOutside, fetchVoidApBill, fetchApBillDueDate,
    fetchCheckVouchers, fetchCheckVoucher, fetchSaveCheckVoucher, fetchCheckVoucherAction,
} from "../../states/AccountingState/Action";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) => Number(n || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (d) => (d ? new Date(d).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : "—");
const iso = (d) => (d ? String(d).slice(0, 10) : "");
const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
// EWT on the amount before VAT for VAT-registered suppliers (Gross / 1.12 x rate), same rule as the server
const ewtOf = (gross, rate, isVat) => {
    const g = Number(gross || 0), r = Number(rate || 0);
    if (g <= 0 || r <= 0) return 0;
    return round2(((isVat ? g / 1.12 : g) * r) / 100);
};

const BILL_STATUS = {
    Unpaid: { label: "Unpaid", cls: "bg-red-100 text-red-700" },
    PartiallyPaid: { label: "Partially Paid", cls: "bg-yellow-100 text-yellow-700" },
    Paid: { label: "Paid", cls: "bg-green-100 text-green-700" },
    Voided: { label: "Voided", cls: "bg-gray-200 text-gray-600" },
};
const CV_STATUS = {
    Draft: { label: "Draft", cls: "bg-gray-100 text-gray-700" },
    ForApproval: { label: "For Approval", cls: "bg-yellow-100 text-yellow-700" },
    Approved: { label: "Approved", cls: "bg-blue-100 text-blue-700" },
    Released: { label: "Released / Issued", cls: "bg-green-100 text-green-700" },
    Cancelled: { label: "Cancelled", cls: "bg-gray-200 text-gray-600" },
    Voided: { label: "Voided", cls: "bg-red-100 text-red-700" },
};

const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent";
const labelCls = "block text-xs font-semibold text-gray-700 mb-1";
const btnCls = "flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg transition-colors disabled:bg-gray-300 disabled:text-white disabled:cursor-not-allowed";
const btnGreen = `${btnCls} bg-green-600 text-white hover:bg-green-700`;
const btnGray = `${btnCls} bg-gray-100 text-gray-700 hover:bg-gray-200`;
const btnBlue = `${btnCls} bg-blue-600 text-white hover:bg-blue-700`;
const btnRed = `${btnCls} bg-red-600 text-white hover:bg-red-700`;
const btnYellow = `${btnCls} bg-yellow-500 text-white hover:bg-yellow-600`;
const thCls = "px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase";
const tdCls = "px-3 py-2 text-sm text-gray-800";

const Badge = ({ cls, children }) => <span className={`px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${cls}`}>{children}</span>;

// ─── Check voucher print (browser print; RDLC PDF is not used because it fails on the Linux server) ──────────
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const below1000 = (n) => {
    const h = Math.floor(n / 100), r = n % 100;
    const rest = r < 20 ? ONES[r] : `${TENS[Math.floor(r / 10)]}${r % 10 ? "-" + ONES[r % 10] : ""}`;
    return [h ? `${ONES[h]} Hundred` : "", rest].filter(Boolean).join(" ");
};
const amountInWords = (amount) => {
    const total = round2(amount);
    let pesos = Math.floor(total);
    const centavos = Math.round((total - pesos) * 100);
    if (pesos === 0 && centavos === 0) return "Zero Pesos Only";
    const scales = ["", "Thousand", "Million", "Billion"];
    const parts = [];
    for (let i = 0; pesos > 0; i++, pesos = Math.floor(pesos / 1000)) {
        const chunk = pesos % 1000;
        if (chunk) parts.unshift(`${below1000(chunk)}${scales[i] ? " " + scales[i] : ""}`);
    }
    const words = parts.length ? `${parts.join(" ")} Pesos` : "";
    return `${words}${centavos ? `${words ? " and " : ""}${String(centavos).padStart(2, "0")}/100` : ""} Only`;
};

const printCheckVoucher = (cv) => {
    const lines = (cv.Lines || []).map((l) => `
        <tr><td>${esc(l.InvoiceNo || "—")}</td><td>${esc(l.MmrNo || "")}</td><td>${esc(l.Description)}</td>
        <td class="r">${fmt(l.GrossAmount)}</td><td class="r">${fmt(l.EwtAmount)}</td><td class="r">${fmt(l.NetAmount)}</td></tr>`).join("");
    const entries = (cv.Entries || []).map((e) => `
        <tr><td>${esc(e.AccountCode || "")}</td><td>${esc(e.AccountName || "")}</td>
        <td class="r">${e.Debit ? fmt(e.Debit) : ""}</td><td class="r">${e.Credit ? fmt(e.Credit) : ""}</td></tr>`).join("");
    const totalDr = (cv.Entries || []).reduce((s, e) => s + Number(e.Debit || 0), 0);
    const totalCr = (cv.Entries || []).reduce((s, e) => s + Number(e.Credit || 0), 0);
    const stamp = cv.Status === "Voided" ? `<div class="stamp">VOIDED</div>` : cv.Status === "Cancelled" ? `<div class="stamp">CANCELLED</div>`
        : ["Draft", "ForApproval"].includes(cv.Status) ? `<div class="stamp light">NOT YET APPROVED</div>` : "";
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(cv.CvNo)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 11px; color: #111; position: relative; }
  h1 { font-size: 18px; margin: 0; letter-spacing: 1px; } h2 { font-size: 12px; margin: 14px 0 4px; text-transform: uppercase; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111; padding-bottom: 6px; }
  table { width: 100%; border-collapse: collapse; } td, th { border: 1px solid #555; padding: 4px 6px; vertical-align: top; }
  th { background: #eee; text-align: left; } .r { text-align: right; } .meta td { border: none; padding: 2px 4px; }
  .sign { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; margin-top: 36px; }
  .sign div { text-align: center; } .sign .line { border-top: 1px solid #111; margin-top: 34px; padding-top: 3px; font-weight: bold; min-height: 14px; }
  .stamp { position: absolute; top: 260px; left: 0; right: 0; text-align: center; font-size: 72px; color: rgba(200,0,0,.22); transform: rotate(-18deg); font-weight: bold; }
  .stamp.light { font-size: 48px; color: rgba(120,120,120,.22); }
</style></head><body>
${stamp}
<div class="head"><div><h1>CHECK VOUCHER</h1><div>${esc(cv.CvType === "AP" ? "Accounts Payable" : "Direct Disbursement")}</div></div>
<table class="meta" style="width:auto"><tr><td>CV No.:</td><td><b>${esc(cv.CvNo)}</b></td></tr><tr><td>CV Date:</td><td>${esc(day(cv.CvDate))}</td></tr>
<tr><td>Status:</td><td>${esc(CV_STATUS[cv.Status]?.label || cv.Status)}</td></tr>${cv.JournalId ? `<tr><td>JE Ref.:</td><td>JE #${esc(cv.JournalId)}</td></tr>` : ""}</table></div>
<table class="meta" style="margin-top:8px">
<tr><td style="width:110px">Payee:</td><td><b>${esc(cv.PayeeName)}</b></td><td style="width:90px">TIN:</td><td>${esc(cv.SupplierTin || "—")}</td></tr>
<tr><td>Address:</td><td colspan="3">${esc(cv.SupplierAddress || "—")}</td></tr>
<tr><td>Bank:</td><td>${esc(cv.BankName || "")} ${esc(cv.BankAccountNumber || "")}</td><td>Check No.:</td><td><b>${esc(cv.CheckNo || "—")}</b></td></tr>
<tr><td>Amount:</td><td><b>PHP ${fmt(cv.NetAmount)}</b></td><td>Check Date:</td><td>${esc(day(cv.CheckDate))}</td></tr>
<tr><td>In words:</td><td colspan="3"><i>${esc(amountInWords(cv.NetAmount))}</i></td></tr>
</table>
<h2>Particulars</h2><div style="border:1px solid #555;padding:6px;min-height:28px">${esc(cv.Particulars || "")}</div>
<h2>Details</h2>
<table><thead><tr><th>Invoice No.</th><th>MMR No.</th><th>Description</th><th class="r">Gross</th><th class="r">EWT</th><th class="r">Net</th></tr></thead>
<tbody>${lines}<tr><th colspan="3" class="r">Total</th><th class="r">${fmt(cv.GrossAmount)}</th><th class="r">${fmt(cv.EwtAmount)}</th><th class="r">${fmt(cv.NetAmount)}</th></tr></tbody></table>
<h2>Accounting Entry</h2>
<table><thead><tr><th style="width:90px">Code</th><th>Account</th><th class="r" style="width:110px">Debit</th><th class="r" style="width:110px">Credit</th></tr></thead>
<tbody>${entries}<tr><th colspan="2" class="r">Total</th><th class="r">${fmt(totalDr)}</th><th class="r">${fmt(totalCr)}</th></tr></tbody></table>
<div class="sign">
  <div>Prepared By<div class="line">${esc(cv.PreparedBy || "")}</div></div>
  <div>Checked By<div class="line"></div></div>
  <div>Approved By<div class="line">${esc(cv.ApprovedBy || "")}</div></div>
  <div>Received By<div class="line">${esc(cv.ReceivedByName || "")}</div>${cv.ReceivedDate ? `<div>Date: ${esc(day(cv.ReceivedDate))}</div>` : "<div>Date: __________</div>"}</div>
</div>
<script>window.onload = function () { window.print(); };</script>
</body></html>`;
    const w = window.open("", "_blank", "width=900,height=1000");
    if (!w) return false;
    w.document.open();
    w.document.write(html);
    w.document.close();
    return true;
};

// ─── Page ─────────────────────────────────────────────────────────────────────
const AccountsPayable = ({ mode = "accounting" }) => {
    const dispatch = useDispatch();
    const coaFlatState = useSelector((s) => s.accounting.coaFlatState);
    const isFinance = mode === "finance";
    const breadcrumbItems = isFinance
        ? [{ label: "Dashboard", href: "/finance-head/dashboard" }, { label: "Check Voucher Approval", href: "/finance-head/check-vouchers" }]
        : [{ label: "Dashboard", href: "/accounting/dashboard" }, { label: "Accounts Payable & Check Vouchers", href: "/accounting/accounts-payable" }];

    const userData = useMemo(() => { try { return JSON.parse(localStorage.getItem("userData") || "null"); } catch { return null; } }, []);
    const roleIds = useMemo(() => extractUserRoles(userData), [userData]);
    const canPrepare = roleIds.some((r) => [18, 21, 20].includes(r));

    const [tab, setTab] = useState(isFinance ? "vouchers" : "bills");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState(null); // { type: 'success' | 'warning', title, message }
    const [suppliers, setSuppliers] = useState([]);
    const [banks, setBanks] = useState([]);
    const [cvForm, setCvForm] = useState(null);     // { type, supplierId, bills, existing }
    const [openCvId, setOpenCvId] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    const run = useCallback(async (thunk, okTitle) => {
        setBusy(true);
        const res = await dispatch(thunk);
        setBusy(false);
        if (okTitle !== null) setNotice(res.ok ? { type: "success", title: okTitle || "Done", message: res.message || "Saved." } : { type: "warning", title: "Unable to continue", message: res.message });
        return res;
    }, [dispatch]);

    useEffect(() => {
        (async () => {
            const [s, b] = await Promise.all([dispatch(fetchApSuppliers()), dispatch(fetchBankAccounts(true))]);
            if (s.ok) setSuppliers(s.data || []);
            if (b.ok) setBanks(b.data || []);
        })();
        if (canPrepare) dispatch(fetchGetCoaFlatData());
    }, [dispatch, canPrepare]);

    const coaOptions = (Array.isArray(coaFlatState?.data) ? coaFlatState.data : []).map((a) => ({
        value: a.coaChildId ?? a.CoaChildId,
        label: `${a.accountCode ?? a.AccountCode} - ${a.accountName ?? a.AccountName}`,
    }));
    const supplierOptions = suppliers.map((s) => ({ value: s.SupplierId, label: s.CompanyName }));
    const bankOptions = banks.filter((b) => b.ActiveStatus === "Y").map((b) => ({ value: b.BankAccountId, label: `${b.BankName} - ${b.AccountNumber}` }));
    const reload = () => setReloadKey((k) => k + 1);

    const openCv = async (cvId) => setOpenCvId(cvId);
    const editCv = async (cvId) => {
        const res = await run(fetchCheckVoucher(cvId), null);
        if (!res.ok) { setNotice({ type: "warning", title: "Unable to open", message: res.message }); return; }
        setOpenCvId(null);
        setCvForm({ type: res.data.CvType, supplierId: res.data.SupplierId, existing: res.data, bills: [] });
    };

    const tabs = isFinance
        ? [{ id: "vouchers", label: "Check Vouchers" }, { id: "bills", label: "AP Bills (view)" }]
        : [{ id: "bills", label: "Accounts Payable" }, { id: "vouchers", label: "Check Vouchers" }];

    return (
        <div className="w-full space-y-4">
            <Breadcrumb items={breadcrumbItems} />

            <div className="bg-green-600 text-white rounded-2xl p-5">
                <h2 className="text-lg font-bold flex items-center gap-2"><Receipt size={20} /> {isFinance ? "Check Voucher Approval" : "Accounts Payable & Check Vouchers"}</h2>
                <p className="text-green-100 text-sm mt-1">
                    {isFinance
                        ? "Approve, return or void check vouchers. Approval posts the journal entry on the check date."
                        : "Unpaid supplier bills from approved MMRs and direct bills, check voucher preparation and release"}
                </p>
            </div>

            <div className="flex gap-2 border-b border-gray-200">
                {tabs.map((t) => (
                    <button
                        key={t.id}
                        onClick={() => setTab(t.id)}
                        className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px ${tab === t.id ? "border-green-600 text-green-700" : "border-transparent text-gray-500 hover:text-gray-700"}`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {tab === "bills" && (
                <BillsTab
                    dispatch={dispatch} run={run} busy={busy} canPrepare={canPrepare} supplierOptions={supplierOptions}
                    suppliers={suppliers} coaOptions={coaOptions} reloadKey={reloadKey} reload={reload}
                    onPay={(supplierId, bills) => setCvForm({ type: "AP", supplierId, bills, existing: null })}
                />
            )}
            {tab === "vouchers" && (
                <VouchersTab
                    dispatch={dispatch} canPrepare={canPrepare} isFinance={isFinance} reloadKey={reloadKey} onOpen={openCv}
                    onNewDirect={() => setCvForm({ type: "DIRECT", supplierId: null, bills: [], existing: null })}
                />
            )}

            {cvForm && (
                <CvFormModal
                    ctx={cvForm} busy={busy} suppliers={suppliers} supplierOptions={supplierOptions} bankOptions={bankOptions} coaOptions={coaOptions}
                    onClose={() => setCvForm(null)}
                    onSave={async (body) => {
                        const res = await run(fetchSaveCheckVoucher(body), "Check voucher saved");
                        if (res.ok) { setCvForm(null); reload(); if (res.data?.Id) setOpenCvId(res.data.Id); }
                    }}
                />
            )}
            {openCvId && (
                <CvDetailModal
                    cvId={openCvId} dispatch={dispatch} run={run} busy={busy}
                    onClose={() => setOpenCvId(null)} onEdit={editCv} onChanged={reload} setNotice={setNotice}
                />
            )}

            <ModalComponent
                isOpen={!!notice}
                onClose={() => setNotice(null)}
                title={notice?.title || ""}
                body={
                    <div className="flex flex-col items-center gap-3">
                        {notice?.type === "success" ? <CheckCircle2 size={44} className="text-green-600" /> : <AlertTriangle size={44} className="text-yellow-500" />}
                        <p className="text-sm text-gray-700 text-center">{notice?.message}</p>
                    </div>
                }
                buttons={[{ label: "OK", type: notice?.type === "success" ? "green" : "yellow", onClick: () => setNotice(null) }]}
            />
        </div>
    );
};

// ─── AP bills tab ─────────────────────────────────────────────────────────────
const BillsTab = ({ dispatch, run, busy, canPrepare, supplierOptions, suppliers, coaOptions, reloadKey, reload, onPay }) => {
    const [status, setStatus] = useState("Open");
    const [supplier, setSupplier] = useState(null);
    const [search, setSearch] = useState("");
    const [data, setData] = useState({ Items: [], TotalBalance: 0, TotalOverdue: 0 });
    const [loading, setLoading] = useState(false);
    const [picked, setPicked] = useState({});        // ApBillId -> bill
    const [action, setAction] = useState(null);      // { kind: 'outside' | 'void' | 'due', bill }
    const [actionText, setActionText] = useState("");
    const [directOpen, setDirectOpen] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        const res = await dispatch(fetchApBills({ status, supplierId: supplier?.value, search }));
        setLoading(false);
        if (res.ok) setData(res.data || { Items: [] });
    }, [dispatch, status, supplier, search]);

    useEffect(() => { load(); }, [load, reloadKey]);
    useEffect(() => { setPicked({}); }, [status, supplier, reloadKey]);

    const pickedList = Object.values(picked);
    const pickedSupplier = pickedList[0]?.SupplierId ?? null;
    const togglePick = (b) => {
        setPicked((p) => {
            const next = { ...p };
            if (next[b.ApBillId]) delete next[b.ApBillId];
            else next[b.ApBillId] = b;
            return next;
        });
    };
    const canPick = (b) => canPrepare && ["Unpaid", "PartiallyPaid"].includes(b.Status) && b.Available > 0 && (pickedSupplier == null || pickedSupplier === b.SupplierId);

    const doAction = async () => {
        if (!action) return;
        const body = { ApBillId: action.bill.ApBillId };
        let res;
        if (action.kind === "due") res = await run(fetchApBillDueDate({ ...body, DueDate: actionText }), "Due date updated");
        else if (action.kind === "outside") res = await run(fetchApBillPaidOutside({ ...body, Reason: actionText }), "Bill updated");
        else res = await run(fetchVoidApBill({ ...body, Reason: actionText }), "Bill voided");
        if (res.ok) { setAction(null); setActionText(""); reload(); }
    };

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                    <p className="text-xs text-gray-500 font-semibold">Unpaid balance (open bills shown)</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">₱{fmt(data.TotalBalance)}</p>
                </div>
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                    <p className="text-xs text-gray-500 font-semibold">Overdue</p>
                    <p className="text-2xl font-bold text-red-600 mt-1">₱{fmt(data.TotalOverdue)}</p>
                </div>
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col justify-between gap-2">
                    <p className="text-xs text-gray-500 font-semibold">Selected for payment</p>
                    <p className="text-lg font-bold text-green-700">{pickedList.length} bill(s) · ₱{fmt(pickedList.reduce((s, b) => s + Number(b.Available || 0), 0))}</p>
                    {canPrepare && (
                        <button className={btnGreen} disabled={busy || pickedList.length === 0} onClick={() => onPay(pickedSupplier, pickedList)}>
                            <FileCheck2 size={16} /> Create Check Voucher
                        </button>
                    )}
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
                <div>
                    <label className={labelCls}>Status</label>
                    <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>
                        <option value="Open">Unpaid + Partially Paid</option>
                        <option value="Unpaid">Unpaid</option>
                        <option value="PartiallyPaid">Partially Paid</option>
                        <option value="Paid">Paid</option>
                        <option value="Voided">Voided</option>
                        <option value="">All</option>
                    </select>
                </div>
                <div className="md:col-span-2">
                    <label className={labelCls}>Supplier</label>
                    <SearchableSelect options={supplierOptions} value={supplier} onChange={setSupplier} placeholder="All suppliers" isClearable />
                </div>
                <div>
                    <label className={labelCls}>Search</label>
                    <input className={inputCls} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Invoice, MMR, supplier" />
                </div>
                <div className="flex gap-2">
                    <button className={btnGray} onClick={load} disabled={loading}><RefreshCw size={16} /> Refresh</button>
                    {canPrepare && <button className={btnBlue} onClick={() => setDirectOpen(true)}><Plus size={16} /> Direct Bill</button>}
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className={thCls}></th>
                            <th className={thCls}>Invoice</th>
                            <th className={thCls}>Supplier</th>
                            <th className={thCls}>Source</th>
                            <th className={thCls}>Due</th>
                            <th className={`${thCls} text-right`}>Amount</th>
                            <th className={`${thCls} text-right`}>Paid</th>
                            <th className={`${thCls} text-right`}>Balance</th>
                            <th className={thCls}>Status</th>
                            <th className={thCls}>Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {loading && <tr><td colSpan={10} className="px-3 py-8 text-center text-sm text-gray-500">Loading bills...</td></tr>}
                        {!loading && data.Items.length === 0 && <tr><td colSpan={10} className="px-3 py-8 text-center text-sm text-gray-500">No bills found.</td></tr>}
                        {!loading && data.Items.map((b) => {
                            const open = ["Unpaid", "PartiallyPaid"].includes(b.Status);
                            return (
                                <tr key={b.ApBillId} className={picked[b.ApBillId] ? "bg-green-50" : ""}>
                                    <td className={tdCls}>
                                        <input
                                            type="checkbox" checked={!!picked[b.ApBillId]} disabled={!picked[b.ApBillId] && !canPick(b)}
                                            onChange={() => togglePick(b)}
                                            title={pickedSupplier != null && pickedSupplier !== b.SupplierId ? "A check voucher pays one supplier" : ""}
                                        />
                                    </td>
                                    <td className={tdCls}>
                                        <p className="font-semibold font-mono">{b.InvoiceNo}</p>
                                        <p className="text-xs text-gray-500">{day(b.InvoiceDate)}</p>
                                    </td>
                                    <td className={tdCls}>{b.SupplierName}</td>
                                    <td className={tdCls}>
                                        {b.SourceType === "MMR" ? <span>MMR No. {b.MmrNo}</span> : <span>Direct · {b.ExpenseAccount}</span>}
                                        {b.Particulars && <p className="text-xs text-gray-500">{b.Particulars}</p>}
                                        {open && !b.ApJournalPosted && b.ApJournalId && <p className="text-xs text-orange-600">AP journal entry #{b.ApJournalId} not posted yet</p>}
                                        {open && !b.ApJournalId && <p className="text-xs text-orange-600">No AP journal entry (historical)</p>}
                                        {b.CvNos?.length > 0 && <p className="text-xs text-blue-600">{b.CvNos.join(", ")}</p>}
                                        {b.PaidOutsideRemarks && <p className="text-xs text-gray-500">{b.PaidOutsideRemarks}</p>}
                                        {b.VoidReason && <p className="text-xs text-red-600">Voided: {b.VoidReason}</p>}
                                    </td>
                                    <td className={tdCls}>
                                        {day(b.DueDate)}
                                        {b.DaysOverdue > 0 && <p className="text-xs text-red-600 font-semibold">{b.DaysOverdue} day(s) overdue</p>}
                                    </td>
                                    <td className={`${tdCls} text-right`}>₱{fmt(b.GrossAmount)}</td>
                                    <td className={`${tdCls} text-right`}>₱{fmt(b.AmountSettled)}</td>
                                    <td className={`${tdCls} text-right font-semibold`}>
                                        ₱{fmt(b.Balance)}
                                        {b.Reserved > 0 && <p className="text-xs text-blue-600 font-normal">₱{fmt(b.Reserved)} on draft vouchers</p>}
                                    </td>
                                    <td className={tdCls}><Badge cls={BILL_STATUS[b.Status]?.cls}>{BILL_STATUS[b.Status]?.label || b.Status}</Badge></td>
                                    <td className={tdCls}>
                                        {canPrepare && open && (
                                            <div className="flex flex-wrap gap-1">
                                                <button className="text-xs text-blue-700 hover:underline flex items-center gap-1" onClick={() => { setAction({ kind: "due", bill: b }); setActionText(iso(b.DueDate) || today()); }}>
                                                    <CalendarClock size={12} /> Due date
                                                </button>
                                                <button className="text-xs text-gray-700 hover:underline flex items-center gap-1" onClick={() => { setAction({ kind: "outside", bill: b }); setActionText(""); }}>
                                                    <HandCoins size={12} /> Paid outside
                                                </button>
                                                {b.SourceType === "DIRECT" && b.AmountSettled === 0 && (
                                                    <button className="text-xs text-red-600 hover:underline flex items-center gap-1" onClick={() => { setAction({ kind: "void", bill: b }); setActionText(""); }}>
                                                        <Ban size={12} /> Void
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <ModalComponent
                isOpen={!!action}
                onClose={() => setAction(null)}
                title={action?.kind === "due" ? "Change Due Date" : action?.kind === "outside" ? "Mark as Paid Outside the System" : "Void Direct Bill"}
                size="w-full max-w-lg"
                body={action && (
                    <div className="space-y-3 text-left">
                        <p className="text-sm text-gray-700">Invoice <b>{action.bill.InvoiceNo}</b> · {action.bill.SupplierName} · balance ₱{fmt(action.bill.Balance)}</p>
                        {action.kind === "due" ? (
                            <input type="date" className={inputCls} value={actionText} min={iso(action.bill.InvoiceDate) || undefined} onChange={(e) => setActionText(e.target.value)} />
                        ) : (
                            <>
                                {action.kind === "outside" && (
                                    <p className="text-xs text-gray-500">Use this for bills paid before the AP module (no journal entry is made). Give the old check, CV or OR number used.</p>
                                )}
                                {action.kind === "void" && <p className="text-xs text-gray-500">A reversing journal entry dated today is posted.</p>}
                                <textarea className={inputCls} rows={3} maxLength={action.kind === "outside" ? 350 : 500} placeholder="Reason (required)" value={actionText} onChange={(e) => setActionText(e.target.value)} />
                            </>
                        )}
                    </div>
                )}
                buttons={[
                    { label: "Cancel", type: "red", onClick: () => setAction(null) },
                    { label: busy ? "Please wait..." : "Confirm", type: "green", disabled: busy || !actionText.trim(), onClick: () => { if (!busy) doAction(); } },
                ]}
            />

            {directOpen && (
                <DirectBillModal
                    busy={busy} suppliers={suppliers} supplierOptions={supplierOptions} coaOptions={coaOptions}
                    onClose={() => setDirectOpen(false)}
                    onSave={async (body) => {
                        const res = await run(fetchSaveDirectApBill(body), "Bill recorded");
                        if (res.ok) { setDirectOpen(false); reload(); }
                    }}
                />
            )}
        </div>
    );
};

// ─── Direct (non-PO) bill ─────────────────────────────────────────────────────
const DirectBillModal = ({ busy, suppliers, supplierOptions, coaOptions, onClose, onSave }) => {
    const [supplier, setSupplier] = useState(null);
    const [account, setAccount] = useState(null);
    const [f, setF] = useState({ InvoiceNo: "", InvoiceDate: today(), DueDate: "", Particulars: "", GrossAmount: "" });
    const terms = suppliers.find((s) => s.SupplierId === supplier?.value)?.PaymentTermDays;
    const valid = supplier && account && f.InvoiceNo.trim() && f.InvoiceDate && f.Particulars.trim() && Number(f.GrossAmount) > 0;
    return (
        <ModalComponent
            isOpen
            onClose={onClose}
            title="Record Direct Bill (no PO / MMR)"
            size="w-full max-w-2xl"
            body={
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left">
                    <div className="md:col-span-2"><label className={labelCls}>Supplier / payee</label><SearchableSelect options={supplierOptions} value={supplier} onChange={setSupplier} placeholder="Select from the Supplier Master File" /></div>
                    <div><label className={labelCls}>Invoice No.</label><input className={inputCls} maxLength={50} value={f.InvoiceNo} onChange={(e) => setF({ ...f, InvoiceNo: e.target.value })} /></div>
                    <div><label className={labelCls}>Amount (₱)</label><input type="number" min="0" step="0.01" className={inputCls} value={f.GrossAmount} onChange={(e) => setF({ ...f, GrossAmount: e.target.value })} /></div>
                    <div><label className={labelCls}>Invoice date</label><input type="date" max={today()} className={inputCls} value={f.InvoiceDate} onChange={(e) => setF({ ...f, InvoiceDate: e.target.value })} /></div>
                    <div>
                        <label className={labelCls}>Due date {terms != null ? `(default: +${terms} day(s))` : "(default: invoice date)"}</label>
                        <input type="date" className={inputCls} value={f.DueDate} min={f.InvoiceDate} onChange={(e) => setF({ ...f, DueDate: e.target.value })} />
                    </div>
                    <div className="md:col-span-2"><label className={labelCls}>Expense account (debit)</label><SearchableSelect options={coaOptions} value={account} onChange={setAccount} placeholder="e.g. Utilities Expense" /></div>
                    <div className="md:col-span-2"><label className={labelCls}>Particulars</label><textarea rows={2} maxLength={500} className={inputCls} value={f.Particulars} onChange={(e) => setF({ ...f, Particulars: e.target.value })} placeholder="e.g. Internet service, December 2026" /></div>
                    <p className="md:col-span-2 text-xs text-gray-500">Posts Dr expense / Cr AP_TRADE_PAYABLE on the invoice date.</p>
                </div>
            }
            buttons={[
                { label: "Cancel", type: "red", onClick: onClose },
                {
                    label: busy ? "Saving..." : "Record Bill", type: "green", disabled: busy || !valid,
                    onClick: () => !busy && valid && onSave({
                        SupplierId: supplier.value, ExpenseCoaChildId: account.value, InvoiceNo: f.InvoiceNo.trim(), InvoiceDate: f.InvoiceDate,
                        DueDate: f.DueDate || null, Particulars: f.Particulars.trim(), GrossAmount: Number(f.GrossAmount),
                    }),
                },
            ]}
        />
    );
};

// ─── Check vouchers tab ───────────────────────────────────────────────────────
const VouchersTab = ({ dispatch, canPrepare, isFinance, reloadKey, onOpen, onNewDirect }) => {
    const [status, setStatus] = useState(isFinance ? "ForApproval" : "");
    const [search, setSearch] = useState("");
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        const res = await dispatch(fetchCheckVouchers({ status, search }));
        setLoading(false);
        if (res.ok) setRows(res.data || []);
    }, [dispatch, status, search]);
    useEffect(() => { load(); }, [load, reloadKey]);

    return (
        <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                <div>
                    <label className={labelCls}>Status</label>
                    <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>
                        <option value="">All</option>
                        {Object.entries(CV_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                </div>
                <div className="md:col-span-2">
                    <label className={labelCls}>Search</label>
                    <input className={inputCls} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="CV No., payee, check no., invoice no." />
                </div>
                <div className="flex gap-2">
                    <button className={btnGray} onClick={load} disabled={loading}><RefreshCw size={16} /> Refresh</button>
                    {canPrepare && <button className={btnBlue} onClick={onNewDirect}><Plus size={16} /> Direct CV</button>}
                </div>
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className={thCls}>CV No.</th>
                            <th className={thCls}>CV Date</th>
                            <th className={thCls}>Payee</th>
                            <th className={thCls}>Bank / Check</th>
                            <th className={thCls}>Invoices</th>
                            <th className={`${thCls} text-right`}>Net</th>
                            <th className={thCls}>Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {loading && <tr><td colSpan={7} className="px-3 py-8 text-center text-sm text-gray-500">Loading vouchers...</td></tr>}
                        {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-3 py-8 text-center text-sm text-gray-500">No check vouchers found.</td></tr>}
                        {!loading && rows.map((cv) => (
                            <tr key={cv.CvId} className="hover:bg-gray-50 cursor-pointer" onClick={() => onOpen(cv.CvId)}>
                                <td className={`${tdCls} font-mono font-semibold text-green-700`}>{cv.CvNo}<p className="text-xs text-gray-500 font-sans font-normal">{cv.CvType === "AP" ? "AP" : "Direct"}</p></td>
                                <td className={tdCls}>{day(cv.CvDate)}</td>
                                <td className={tdCls}>{cv.PayeeName}</td>
                                <td className={tdCls}>{cv.BankName} {cv.BankAccountNumber}<p className="text-xs text-gray-500">Check {cv.CheckNo || "—"} · {day(cv.CheckDate)}</p></td>
                                <td className={`${tdCls} text-xs`}>{cv.InvoiceNos || "—"}</td>
                                <td className={`${tdCls} text-right font-semibold`}>₱{fmt(cv.NetAmount)}</td>
                                <td className={tdCls}><Badge cls={CV_STATUS[cv.Status]?.cls}>{CV_STATUS[cv.Status]?.label || cv.Status}</Badge></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// ─── Create / edit check voucher ──────────────────────────────────────────────
const CvFormModal = ({ ctx, busy, suppliers, supplierOptions, bankOptions, coaOptions, onClose, onSave }) => {
    const ex = ctx.existing;
    const isAp = ctx.type === "AP";
    const [supplier, setSupplier] = useState(() => supplierOptions.find((o) => o.value === (ex?.SupplierId ?? ctx.supplierId))
        || (ex ? { value: ex.SupplierId, label: ex.PayeeName } : null));
    const supInfo = suppliers.find((s) => s.SupplierId === supplier?.value);
    const isVat = !!supInfo?.IsVatRegistered;
    const defaultRate = supInfo?.EwtRate ?? 0;
    const [bank, setBank] = useState(() => (ex ? bankOptions.find((b) => b.value === ex.BankAccountId) || { value: ex.BankAccountId, label: `${ex.BankName} - ${ex.BankAccountNumber}` } : null));
    const [h, setH] = useState({
        CvDate: iso(ex?.CvDate) || today(), CheckNo: ex?.CheckNo || "", CheckDate: iso(ex?.CheckDate) || "", Particulars: ex?.Particulars || "",
    });
    // Existing lines: the EWT rate is worked back from the saved amount
    const rateFromLine = (l) => {
        const base = isVat ? l.GrossAmount / 1.12 : l.GrossAmount;
        return base > 0 && l.EwtAmount > 0 ? String(round2((l.EwtAmount / base) * 100)) : "0";
    };
    const [lines, setLines] = useState(() => {
        if (ex) return ex.Lines.map((l) => ({
            key: l.CvLineId, ApBillId: l.ApBillId, InvoiceNo: l.InvoiceNo, MmrNo: l.MmrNo, Max: l.BillBalance,
            account: l.DebitCoaChildId ? { value: l.DebitCoaChildId, label: l.DebitAccount } : null,
            Description: l.Description || "", GrossAmount: String(l.GrossAmount), EwtRate: null,
            _ewtAmount: l.EwtAmount,
        }));
        if (isAp) return ctx.bills.map((b) => ({
            key: b.ApBillId, ApBillId: b.ApBillId, InvoiceNo: b.InvoiceNo, MmrNo: b.MmrNo, Max: b.Available, account: null,
            Description: "", GrossAmount: String(b.Available), EwtRate: b.EwtRate != null ? String(b.EwtRate) : "",
        }));
        return [{ key: 1, account: null, Description: "", GrossAmount: "", EwtRate: "" }];
    });
    // Fill the EWT rate of loaded lines once the supplier's VAT status is known
    useEffect(() => {
        setLines((ls) => ls.map((l) => (l.EwtRate == null ? { ...l, EwtRate: l._ewtAmount != null ? rateFromLine({ GrossAmount: Number(l.GrossAmount), EwtAmount: l._ewtAmount }) : String(defaultRate) } : l)));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isVat, defaultRate]);

    const setLine = (key, patch) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
    const computed = lines.map((l) => {
        const gross = round2(l.GrossAmount || 0);
        const rate = l.EwtRate === "" || l.EwtRate == null ? defaultRate : Number(l.EwtRate);
        const ewt = ewtOf(gross, rate, isVat);
        return { ...l, gross, rate, ewt, net: round2(gross - ewt) };
    });
    const totals = computed.reduce((s, l) => ({ gross: s.gross + l.gross, ewt: s.ewt + l.ewt }), { gross: 0, ewt: 0 });
    const net = round2(totals.gross - totals.ewt);
    const lineErrors = computed.some((l) => l.gross <= 0 || (isAp && l.Max != null && l.gross > Number(l.Max) + 0.001) || (!isAp && (!l.account || !l.Description.trim())));
    const valid = supplier && bank && h.CvDate && computed.length > 0 && !lineErrors && net > 0;

    const save = () => {
        if (!valid || busy) return;
        onSave({
            CvId: ex?.CvId || 0, CvType: ctx.type, SupplierId: supplier.value, BankAccountId: bank.value,
            CvDate: h.CvDate, CheckNo: h.CheckNo.trim() || null, CheckDate: h.CheckDate || null, Particulars: h.Particulars.trim() || null,
            Lines: computed.map((l) => ({
                ApBillId: isAp ? l.ApBillId : null, DebitCoaChildId: isAp ? null : l.account?.value,
                Description: l.Description.trim() || null, GrossAmount: l.gross, EwtRate: l.rate,
            })),
        });
    };

    return (
        <ModalComponent
            isOpen
            onClose={onClose}
            title={ex ? `Edit ${ex.CvNo}` : isAp ? "New Check Voucher (AP bills)" : "New Direct Check Voucher"}
            size="w-full max-w-5xl"
            body={
                <div className="space-y-4 text-left">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="md:col-span-2">
                            <label className={labelCls}>Payee / supplier</label>
                            <SearchableSelect options={supplierOptions} value={supplier} onChange={setSupplier} placeholder="Select from the Supplier Master File" isDisabled={isAp || !!ex} />
                            {supInfo && (
                                <p className="text-xs text-gray-500 mt-1">
                                    TIN {supInfo.Tin || "—"} · {supInfo.IsVatRegistered ? "VAT-registered (EWT on amount ÷ 1.12)" : "Non-VAT"} · EWT {supInfo.EwtAtc || "no ATC"} {supInfo.EwtRate ?? 0}%
                                </p>
                            )}
                        </div>
                        <div><label className={labelCls}>Bank account</label><SearchableSelect options={bankOptions} value={bank} onChange={setBank} placeholder="Select a bank account" /></div>
                        <div><label className={labelCls}>CV date</label><input type="date" className={inputCls} value={h.CvDate} onChange={(e) => setH({ ...h, CvDate: e.target.value })} /></div>
                        <div><label className={labelCls}>Check No.</label><input className={inputCls} maxLength={30} value={h.CheckNo} onChange={(e) => setH({ ...h, CheckNo: e.target.value })} placeholder="Required before submitting" /></div>
                        <div><label className={labelCls}>Check date</label><input type="date" className={inputCls} value={h.CheckDate} onChange={(e) => setH({ ...h, CheckDate: e.target.value })} /></div>
                        <div className="md:col-span-3"><label className={labelCls}>Particulars / remarks</label><textarea rows={2} maxLength={1000} className={inputCls} value={h.Particulars} onChange={(e) => setH({ ...h, Particulars: e.target.value })} /></div>
                    </div>

                    <div className="overflow-x-auto border border-gray-200 rounded-lg">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className={thCls}>{isAp ? "Invoice / MMR" : "Debit account"}</th>
                                    <th className={thCls}>Description</th>
                                    <th className={`${thCls} text-right`}>Amount</th>
                                    <th className={`${thCls} text-right`}>EWT %</th>
                                    <th className={`${thCls} text-right`}>EWT</th>
                                    <th className={`${thCls} text-right`}>Net</th>
                                    {!isAp && <th className={thCls}></th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {computed.map((l) => (
                                    <tr key={l.key}>
                                        <td className={`${tdCls} min-w-[220px]`}>
                                            {isAp ? (
                                                <>
                                                    <p className="font-mono font-semibold">{l.InvoiceNo}</p>
                                                    <p className="text-xs text-gray-500">{l.MmrNo ? `MMR No. ${l.MmrNo} · ` : ""}{l.Max != null ? `up to ₱${fmt(l.Max)}` : ""}</p>
                                                </>
                                            ) : (
                                                <SearchableSelect options={coaOptions} value={l.account} onChange={(o) => setLine(l.key, { account: o })} placeholder="Select account" />
                                            )}
                                        </td>
                                        <td className={tdCls}><input className={inputCls} maxLength={500} value={l.Description} onChange={(e) => setLine(l.key, { Description: e.target.value })} placeholder={isAp ? "Default: Invoice / MMR No." : "Required"} /></td>
                                        <td className={`${tdCls} w-36`}>
                                            <input type="number" min="0" step="0.01" className={`${inputCls} text-right ${isAp && l.Max != null && l.gross > Number(l.Max) + 0.001 ? "border-red-500" : ""}`} value={l.GrossAmount} onChange={(e) => setLine(l.key, { GrossAmount: e.target.value })} />
                                        </td>
                                        <td className={`${tdCls} w-24`}><input type="number" min="0" max="15" step="0.01" className={`${inputCls} text-right`} value={l.EwtRate ?? ""} onChange={(e) => setLine(l.key, { EwtRate: e.target.value })} /></td>
                                        <td className={`${tdCls} text-right`}>₱{fmt(l.ewt)}</td>
                                        <td className={`${tdCls} text-right font-semibold`}>₱{fmt(l.net)}</td>
                                        {!isAp && (
                                            <td className={tdCls}>
                                                {lines.length > 1 && <button className="text-red-600" title="Remove line" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}><XCircle size={16} /></button>}
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot className="bg-gray-50">
                                <tr>
                                    <td className={tdCls} colSpan={2}>
                                        {!isAp && <button className="text-sm text-blue-700 hover:underline flex items-center gap-1" onClick={() => setLines((ls) => [...ls, { key: Date.now(), account: null, Description: "", GrossAmount: "", EwtRate: "" }])}><Plus size={14} /> Add line</button>}
                                    </td>
                                    <td className={`${tdCls} text-right font-bold`}>₱{fmt(totals.gross)}</td>
                                    <td className={tdCls}></td>
                                    <td className={`${tdCls} text-right font-bold`}>₱{fmt(totals.ewt)}</td>
                                    <td className={`${tdCls} text-right font-bold text-green-700`}>₱{fmt(net)}</td>
                                    {!isAp && <td className={tdCls}></td>}
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                    <p className="text-xs text-gray-500">Saved as a draft with the next CV number. On Finance Head approval the journal entry is posted on the check date: Dr {isAp ? "Accounts Payable" : "the line accounts"}, Cr EWT Payable, Cr the bank's Cash in Bank.</p>
                </div>
            }
            buttons={[
                { label: "Cancel", type: "red", onClick: onClose },
                { label: busy ? "Saving..." : "Save Draft", type: "green", disabled: busy || !valid, onClick: save },
            ]}
        />
    );
};

// ─── Voucher detail and workflow actions ──────────────────────────────────────
const CvDetailModal = ({ cvId, dispatch, run, busy, onClose, onEdit, onChanged, setNotice }) => {
    const [cv, setCv] = useState(null);
    const [act, setAct] = useState(null);    // { kind, title }
    const [text, setText] = useState("");
    const [receivedDate, setReceivedDate] = useState(today());

    const load = useCallback(async () => {
        const res = await dispatch(fetchCheckVoucher(cvId));
        if (res.ok) setCv(res.data);
        else { setNotice({ type: "warning", title: "Unable to open", message: res.message }); onClose(); }
    }, [dispatch, cvId, onClose, setNotice]);
    useEffect(() => { load(); }, [load]);

    const ACTIONS = {
        submit: { title: "Submit for approval", needs: false, okTitle: "Submitted" },
        cancel: { title: "Cancel voucher", needs: true, placeholder: "Reason (required)", okTitle: "Voucher cancelled" },
        approve: { title: "Approve and post", needs: false, placeholder: "Remarks (optional)", okTitle: "Voucher approved" },
        return: { title: "Return to preparer", needs: true, placeholder: "What should be corrected (required)", okTitle: "Voucher returned" },
        release: { title: "Release check", needs: true, placeholder: "Received by (name)", okTitle: "Check released" },
        void: { title: "Void voucher", needs: true, placeholder: "Reason (required)", okTitle: "Voucher voided" },
    };
    const doAct = async () => {
        if (!act || busy) return;
        const body = act.kind === "release" ? { ReceivedByName: text.trim(), ReceivedDate: receivedDate } : { Remarks: text.trim() || null };
        const res = await run(fetchCheckVoucherAction(act.kind, cvId, body), ACTIONS[act.kind].okTitle);
        if (res.ok) { setAct(null); setText(""); onChanged(); load(); }
    };
    const startAct = (kind) => { setAct({ kind }); setText(""); setReceivedDate(today()); };

    if (!cv) return null;
    const btns = [];
    if (cv.CanEdit) btns.push(<button key="e" className={btnGray} disabled={busy} onClick={() => onEdit(cv.CvId)}><Pencil size={16} /> Edit</button>);
    if (cv.CanSubmit) btns.push(<button key="s" className={btnBlue} disabled={busy || !cv.CheckNo || !cv.CheckDate} title={!cv.CheckNo || !cv.CheckDate ? "Enter the check number and date first" : ""} onClick={() => startAct("submit")}><Send size={16} /> Submit</button>);
    if (cv.CanApprove) btns.push(<button key="a" className={btnGreen} disabled={busy} onClick={() => startAct("approve")}><CheckCircle2 size={16} /> Approve</button>);
    if (cv.CanReturn) btns.push(<button key="r" className={btnYellow} disabled={busy} onClick={() => startAct("return")}><Undo2 size={16} /> Return</button>);
    if (cv.CanRelease) btns.push(<button key="rl" className={btnGreen} disabled={busy} onClick={() => startAct("release")}><HandCoins size={16} /> Release</button>);
    if (cv.CanCancel) btns.push(<button key="c" className={btnGray} disabled={busy} onClick={() => startAct("cancel")}><XCircle size={16} /> Cancel CV</button>);
    if (cv.CanVoid) btns.push(<button key="v" className={btnRed} disabled={busy} onClick={() => startAct("void")}><Ban size={16} /> Void</button>);
    btns.push(<button key="p" className={btnGray} onClick={() => { if (!printCheckVoucher(cv)) setNotice({ type: "warning", title: "Pop-up blocked", message: "Allow pop-ups for this site to print the check voucher." }); }}><Printer size={16} /> Print</button>);

    return (
        <>
            <ModalComponent
                isOpen
                onClose={onClose}
                title={`${cv.CvNo} · ${CV_STATUS[cv.Status]?.label || cv.Status}`}
                size="w-full max-w-5xl"
                body={
                    <div className="space-y-4 text-left text-sm">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            <div><p className="text-xs text-gray-500">Payee</p><p className="font-semibold">{cv.PayeeName}</p><p className="text-xs text-gray-500">TIN {cv.SupplierTin || "—"}</p></div>
                            <div><p className="text-xs text-gray-500">Bank</p><p className="font-semibold">{cv.BankName}</p><p className="text-xs text-gray-500">{cv.BankAccountNumber}</p></div>
                            <div><p className="text-xs text-gray-500">Check</p><p className="font-semibold font-mono">{cv.CheckNo || "—"}</p><p className="text-xs text-gray-500">{day(cv.CheckDate)}</p></div>
                            <div><p className="text-xs text-gray-500">Net payable</p><p className="text-lg font-bold text-green-700">₱{fmt(cv.NetAmount)}</p><p className="text-xs text-gray-500">Gross ₱{fmt(cv.GrossAmount)} · EWT ₱{fmt(cv.EwtAmount)}</p></div>
                        </div>
                        {cv.Particulars && <p className="text-gray-700"><span className="text-xs text-gray-500">Particulars: </span>{cv.Particulars}</p>}
                        {cv.ApproveBlockedReason && <div className="bg-orange-50 border border-orange-200 text-orange-800 rounded-lg p-3 text-sm flex gap-2"><AlertTriangle size={16} className="mt-0.5 shrink-0" />{cv.ApproveBlockedReason}</div>}
                        {cv.Status === "Draft" && cv.ApprovalRemarks && <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg p-3 text-sm">Returned: {cv.ApprovalRemarks}</div>}
                        {cv.VoidReason && <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 text-sm">Voided by {cv.VoidedBy} on {day(cv.DateVoided)}: {cv.VoidReason} (reversing JE #{cv.VoidJournalId})</div>}

                        <div className="overflow-x-auto border border-gray-200 rounded-lg">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50"><tr>
                                    <th className={thCls}>Invoice / account</th><th className={thCls}>Description</th>
                                    <th className={`${thCls} text-right`}>Gross</th><th className={`${thCls} text-right`}>EWT</th><th className={`${thCls} text-right`}>Net</th>
                                </tr></thead>
                                <tbody className="divide-y divide-gray-100">
                                    {cv.Lines.map((l) => (
                                        <tr key={l.CvLineId}>
                                            <td className={tdCls}>{l.InvoiceNo ? <><p className="font-mono font-semibold">{l.InvoiceNo}</p><p className="text-xs text-gray-500">{l.MmrNo ? `MMR No. ${l.MmrNo}` : "Direct bill"}</p></> : l.DebitAccount}</td>
                                            <td className={tdCls}>{l.Description}</td>
                                            <td className={`${tdCls} text-right`}>₱{fmt(l.GrossAmount)}</td>
                                            <td className={`${tdCls} text-right`}>₱{fmt(l.EwtAmount)}</td>
                                            <td className={`${tdCls} text-right font-semibold`}>₱{fmt(l.NetAmount)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div>
                            <p className="text-xs font-semibold text-gray-600 uppercase mb-1">Accounting entry {cv.JournalId ? `(JE #${cv.JournalId}, posted)` : "(posted on approval)"}</p>
                            <table className="min-w-full border border-gray-200 rounded-lg">
                                <tbody className="divide-y divide-gray-100">
                                    {cv.Entries.map((e, i) => (
                                        <tr key={i}>
                                            <td className={`${tdCls} ${e.Credit ? "pl-8" : ""}`}>{e.AccountCode ? `${e.AccountCode} - ` : ""}{e.AccountName}</td>
                                            <td className={`${tdCls} text-right w-36`}>{e.Debit ? `₱${fmt(e.Debit)}` : ""}</td>
                                            <td className={`${tdCls} text-right w-36`}>{e.Credit ? `₱${fmt(e.Credit)}` : ""}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-gray-600">
                            <div>Prepared: <b>{cv.PreparedBy || "—"}</b><br />{day(cv.DatePrepared)}</div>
                            <div>Submitted: <b>{cv.SubmittedBy || "—"}</b><br />{day(cv.DateSubmitted)}</div>
                            <div>Approved: <b>{cv.ApprovedBy || "—"}</b><br />{day(cv.DateApproved)}</div>
                            <div>Released: <b>{cv.ReleasedBy || "—"}</b><br />{cv.ReceivedByName ? `to ${cv.ReceivedByName}, ${day(cv.ReceivedDate)}` : "—"}</div>
                        </div>

                        {cv.Logs?.length > 0 && (
                            <details className="text-xs text-gray-600">
                                <summary className="cursor-pointer font-semibold">History ({cv.Logs.length})</summary>
                                <ul className="mt-2 space-y-1">
                                    {cv.Logs.map((g, i) => (
                                        <li key={i}>{new Date(g.DateActed).toLocaleString("en-PH")} · <b>{g.Action}</b> by {g.ActedBy || "—"}{g.Remarks ? ` · ${g.Remarks}` : ""}</li>
                                    ))}
                                </ul>
                            </details>
                        )}

                        <div className="flex flex-wrap gap-2 justify-end pt-2 border-t border-gray-100">
                            {btns}
                        </div>
                    </div>
                }
                buttons={[{ label: "Close", type: "red", onClick: onClose }]}
            />

            <ModalComponent
                isOpen={!!act}
                onClose={() => setAct(null)}
                title={act ? ACTIONS[act.kind].title : ""}
                size="w-full max-w-lg"
                body={act && (
                    <div className="space-y-3 text-left">
                        <p className="text-sm text-gray-700"><b>{cv.CvNo}</b> · {cv.PayeeName} · Check {cv.CheckNo || "—"} · ₱{fmt(cv.NetAmount)}</p>
                        {act.kind === "approve" && <p className="text-xs text-gray-500">The journal entry is posted on {day(cv.CheckDate)} and the bills are marked paid. You can't approve a voucher you prepared, edited or submitted.</p>}
                        {act.kind === "void" && <p className="text-xs text-gray-500">A reversing journal entry dated today is posted and the bills are reopened. A check that already cleared the bank can't be voided.</p>}
                        {act.kind === "submit" && <p className="text-xs text-gray-500">The Finance Head will be notified.</p>}
                        {act.kind === "release" && (
                            <div><label className={labelCls}>Date received</label><input type="date" max={today()} className={inputCls} value={receivedDate} onChange={(e) => setReceivedDate(e.target.value)} /></div>
                        )}
                        {ACTIONS[act.kind].placeholder && (
                            act.kind === "release"
                                ? <input className={inputCls} maxLength={200} placeholder={ACTIONS[act.kind].placeholder} value={text} onChange={(e) => setText(e.target.value)} />
                                : <textarea className={inputCls} rows={3} maxLength={500} placeholder={ACTIONS[act.kind].placeholder} value={text} onChange={(e) => setText(e.target.value)} />
                        )}
                    </div>
                )}
                buttons={[
                    { label: "Back", type: "red", onClick: () => setAct(null) },
                    { label: busy ? "Please wait..." : "Confirm", type: "green", disabled: busy || (act && ACTIONS[act.kind].needs && !text.trim()), onClick: doAct },
                ]}
            />
        </>
    );
};

export default AccountsPayable;
