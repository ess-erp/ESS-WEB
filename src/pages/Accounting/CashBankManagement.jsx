import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    Building2, Upload, Lock, RefreshCw, Plus, CheckCircle2, AlertTriangle, ArrowLeft, Link2, Unlink, Send, Undo2, Wand2, Trash2, Pencil, Landmark,
} from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import SearchableSelect from "../../components/ButtonsComponents/SearchableSelect";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import { extractUserRoles } from "../../utils/roleUtils";
import {
    fetchGetCoaFlatData,
    fetchAccountingSettings, fetchSaveAccountingSettings,
    fetchBankAccounts, fetchSaveBankAccount,
    fetchUndepositedItems, fetchBankDeposits, fetchCreateBankDeposit,
    fetchSaveBankStatement, fetchBankStatements,
    fetchBankReconciliations, fetchCreateBankReconciliation, fetchBankReconWorkspace,
    fetchAutoMatchBankRecon, fetchMatchStatementLine, fetchUnmatchStatementLine,
    fetchSaveReconItem, fetchDeleteReconItem,
    fetchSubmitBankRecon, fetchReturnBankRecon, fetchApproveBankRecon,
} from "../../states/AccountingState/Action";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) => Number(n || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (d) => (d ? new Date(d).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : "—");
const iso = (d) => (d ? String(d).slice(0, 10) : "");
const today = () => new Date().toISOString().slice(0, 10);

const STATUS = {
    D: { label: "Draft", cls: "bg-gray-100 text-gray-700" },
    R: { label: "For Review", cls: "bg-yellow-100 text-yellow-700" },
    A: { label: "Approved / Locked", cls: "bg-green-100 text-green-700" },
};
const LINE_STATUS = {
    Matched: "bg-green-100 text-green-700",
    Adjusted: "bg-blue-100 text-blue-700",
    Unidentified: "bg-orange-100 text-orange-700",
    Unmatched: "bg-gray-100 text-gray-700",
};
const SETTING_LABELS = {
    UNDEPOSITED_FUNDS: "Cash on Hand / Undeposited Funds",
    AP_TRADE_PAYABLE: "Accounts Payable - Trade (direct bills)",
    AP_EWT_PAYABLE: "Expanded Withholding Tax (EWT) Payable",
    ONLINE_PAYMENT_CLEARING: "Online Payment Clearing (debit of parent online payments)",
    MISC_FEE_REVENUE: "Not used: each miscellaneous fee has its own account (Accounting > Templates > Miscellaneous > Accounts)",
    ONLINE_CONVENIENCE_FEE: "Online Convenience Fee (credit, when a convenience fee is charged)",
};

const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent";
const labelCls = "block text-xs font-semibold text-gray-700 mb-1";
const btnCls = "flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed";
const btnGreen = `${btnCls} bg-green-600 text-white hover:bg-green-700`;
const btnGray = `${btnCls} bg-gray-100 text-gray-700 hover:bg-gray-200`;
const btnBlue = `${btnCls} bg-blue-600 text-white hover:bg-blue-700`;

const Badge = ({ cls, children }) => <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>{children}</span>;

// Minimal CSV parser (quoted fields, commas, CRLF)
const parseCsv = (text) => {
    const rows = [];
    let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (q) {
            if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
            else if (ch === '"') q = false;
            else cell += ch;
        } else if (ch === '"') q = true;
        else if (ch === ",") { row.push(cell); cell = ""; }
        else if (ch === "\n" || ch === "\r") {
            if (ch === "\r" && text[i + 1] === "\n") i++;
            row.push(cell); cell = "";
            if (row.some((c) => c.trim() !== "")) rows.push(row);
            row = [];
        } else cell += ch;
    }
    row.push(cell);
    if (row.some((c) => c.trim() !== "")) rows.push(row);
    return rows;
};
const num = (s) => {
    const n = parseFloat(String(s ?? "").replace(/[^0-9.-]/g, ""));
    return Number.isFinite(n) ? Math.abs(n) : 0;
};
const toIsoDate = (s) => {
    const d = new Date(String(s).trim());
    return Number.isNaN(d.getTime()) ? "" : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const statementFromCsv = (text) => {
    const rows = parseCsv(text);
    if (rows.length < 2) return [];
    const head = rows[0].map((h) => h.trim().toLowerCase());
    const find = (...names) => head.findIndex((h) => names.some((n) => h.includes(n)));
    const iDate = find("date"), iDesc = find("description", "particular", "detail", "narration"), iRef = find("reference", "ref"),
        iChk = find("check", "cheque"), iDeb = find("debit", "withdraw"), iCre = find("credit", "deposit"), iBal = find("balance");
    if (iDate < 0 || (iDeb < 0 && iCre < 0)) return [];
    return rows.slice(1).map((r) => ({
        TxnDate: toIsoDate(r[iDate]),
        Description: iDesc >= 0 ? r[iDesc]?.trim() : "",
        ReferenceNo: iRef >= 0 ? r[iRef]?.trim() : "",
        CheckNumber: iChk >= 0 ? r[iChk]?.trim() : "",
        Debit: iDeb >= 0 ? num(r[iDeb]) : 0,
        Credit: iCre >= 0 ? num(r[iCre]) : 0,
        RunningBalance: iBal >= 0 && r[iBal] !== "" ? num(r[iBal]) : null,
    })).filter((l) => l.TxnDate && (l.Debit > 0 || l.Credit > 0));
};

// ─── Page ─────────────────────────────────────────────────────────────────────
const CashBankManagement = () => {
    const dispatch = useDispatch();
    const coaFlatState = useSelector((s) => s.accounting.coaFlatState);
    const breadcrumbItems = [
        { label: "Dashboard", href: "/accounting/dashboard" },
        { label: "Cash & Bank Management", href: "/accounting/cash-bank" },
    ];

    const userData = useMemo(() => { try { return JSON.parse(localStorage.getItem("userData") || "null"); } catch { return null; } }, []);
    const roleIds = useMemo(() => extractUserRoles(userData), [userData]);
    const myUserId = Number(userData?.UserId ?? userData?.userId ?? 0);
    const canPrepare = roleIds.some((r) => [18, 21, 20].includes(r));
    const canApprove = roleIds.includes(24);

    const [tab, setTab] = useState("recon");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState(null); // { type: 'success' | 'warning', title, message }
    const [banks, setBanks] = useState([]);

    const run = useCallback(async (thunk, okTitle) => {
        setBusy(true);
        const res = await dispatch(thunk);
        setBusy(false);
        if (okTitle !== null) setNotice(res.ok ? { type: "success", title: okTitle || "Done", message: res.message || "Saved." } : { type: "warning", title: "Unable to continue", message: res.message });
        return res;
    }, [dispatch]);

    const loadBanks = useCallback(async () => {
        const res = await dispatch(fetchBankAccounts(false));
        if (res.ok) setBanks(res.data || []);
    }, [dispatch]);

    useEffect(() => {
        loadBanks();
        dispatch(fetchGetCoaFlatData());
    }, [dispatch, loadBanks]);

    const coaOptions = (Array.isArray(coaFlatState?.data) ? coaFlatState.data : []).map((a) => ({
        value: a.coaChildId ?? a.CoaChildId,
        label: `${a.accountCode ?? a.AccountCode} - ${a.accountName ?? a.AccountName}`,
    }));
    const bankOptions = banks.filter((b) => b.ActiveStatus === "Y").map((b) => ({ value: b.BankAccountId, label: `${b.BankName} - ${b.AccountNumber}` }));

    const tabs = [
        { id: "recon", label: "Reconciliation" },
        { id: "deposits", label: "Deposits" },
        { id: "banks", label: "Bank Accounts" },
        { id: "settings", label: "Account Settings" },
    ];

    return (
        <div className="w-full space-y-4">
            <Breadcrumb items={breadcrumbItems} />

            <div className="bg-green-600 text-white rounded-2xl p-5">
                <h2 className="text-lg font-bold flex items-center gap-2"><Landmark size={20} /> Cash &amp; Bank Management</h2>
                <p className="text-green-100 text-sm mt-1">Bank accounts, deposit slips and monthly bank reconciliation</p>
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

            {tab === "recon" && (
                <ReconTab
                    dispatch={dispatch} run={run} busy={busy} banks={banks} bankOptions={bankOptions}
                    canPrepare={canPrepare} canApprove={canApprove} myUserId={myUserId} setNotice={setNotice}
                />
            )}
            {tab === "deposits" && <DepositsTab dispatch={dispatch} run={run} busy={busy} bankOptions={bankOptions} canPrepare={canPrepare} />}
            {tab === "banks" && <BanksTab banks={banks} coaOptions={coaOptions} run={run} busy={busy} canPrepare={canPrepare} reload={loadBanks} />}
            {tab === "settings" && <SettingsTab dispatch={dispatch} run={run} busy={busy} coaOptions={coaOptions} canPrepare={canPrepare} />}

            <ModalComponent
                isOpen={!!notice}
                onClose={() => setNotice(null)}
                title={notice?.title || ""}
                body={
                    <div className="flex flex-col items-center gap-3">
                        {notice?.type === "success" ? <CheckCircle2 size={44} className="text-green-600" /> : <AlertTriangle size={44} className="text-yellow-500" />}
                        <p className="text-sm text-gray-700">{notice?.message}</p>
                    </div>
                }
                buttons={[{ label: "OK", type: notice?.type === "success" ? "green" : "yellow", onClick: () => setNotice(null) }]}
            />
        </div>
    );
};

// ─── Reconciliation tab ───────────────────────────────────────────────────────
const ReconTab = ({ dispatch, run, busy, banks, bankOptions, canPrepare, canApprove, myUserId, setNotice }) => {
    const [list, setList] = useState([]);
    const [filterBank, setFilterBank] = useState(null);
    const [openId, setOpenId] = useState(null);
    const [showNew, setShowNew] = useState(false);

    const loadList = useCallback(async () => {
        const res = await dispatch(fetchBankReconciliations(filterBank?.value || null, ""));
        if (res.ok) setList(res.data || []);
    }, [dispatch, filterBank]);

    useEffect(() => { loadList(); }, [loadList]);

    if (openId) {
        return (
            <Workspace
                reconId={openId} dispatch={dispatch} run={run} busy={busy} canPrepare={canPrepare} canApprove={canApprove}
                myUserId={myUserId} setNotice={setNotice} onBack={() => { setOpenId(null); loadList(); }}
            />
        );
    }

    return (
        <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex flex-wrap items-end gap-4">
                <div className="w-72">
                    <label className={labelCls}>Bank Account</label>
                    <SearchableSelect options={bankOptions} value={filterBank} onChange={setFilterBank} placeholder="All bank accounts" />
                </div>
                <button className={btnGray} onClick={loadList}><RefreshCw size={16} /> Refresh</button>
                {canPrepare && <button className={`${btnGreen} ml-auto`} onClick={() => setShowNew(true)}><Plus size={16} /> New Reconciliation</button>}
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="bg-green-600 text-white text-xs uppercase">
                        <tr>
                            <th className="px-4 py-3 text-left">Bank Account</th>
                            <th className="px-4 py-3 text-left">Cutoff</th>
                            <th className="px-4 py-3 text-left">Status</th>
                            <th className="px-4 py-3 text-right">Adjusted Bank</th>
                            <th className="px-4 py-3 text-right">Adjusted Book</th>
                            <th className="px-4 py-3 text-right">Difference</th>
                            <th className="px-4 py-3 text-left">Prepared By</th>
                            <th className="px-4 py-3 text-left">Approved By</th>
                            <th className="px-4 py-3" />
                        </tr>
                    </thead>
                    <tbody>
                        {list.length === 0 && <tr><td colSpan={9} className="px-4 py-10 text-center text-gray-500">No reconciliations yet</td></tr>}
                        {list.map((r) => (
                            <tr key={r.ReconId} className="border-t border-gray-100 hover:bg-green-50">
                                <td className="px-4 py-3">{r.BankName} - {r.AccountNumber}</td>
                                <td className="px-4 py-3">{day(r.CutoffDate)}</td>
                                <td className="px-4 py-3"><Badge cls={STATUS[r.Status]?.cls}>{STATUS[r.Status]?.label}</Badge></td>
                                <td className="px-4 py-3 text-right">₱{fmt(r.AdjustedBankBalance)}</td>
                                <td className="px-4 py-3 text-right">₱{fmt(r.AdjustedBookBalance)}</td>
                                <td className={`px-4 py-3 text-right font-semibold ${Number(r.Difference) === 0 ? "text-green-700" : "text-red-600"}`}>₱{fmt(r.Difference)}</td>
                                <td className="px-4 py-3">{r.PreparedBy || "—"}</td>
                                <td className="px-4 py-3">{r.ApprovedBy || "—"}</td>
                                <td className="px-4 py-3 text-right"><button className={btnGray} onClick={() => setOpenId(r.ReconId)}>Open</button></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showNew && (
                <NewReconModal
                    dispatch={dispatch} run={run} busy={busy} bankOptions={bankOptions} banks={banks}
                    onClose={() => setShowNew(false)}
                    onCreated={(id) => { setShowNew(false); loadList(); setOpenId(id); }}
                    setNotice={setNotice}
                />
            )}
        </div>
    );
};

// ─── New reconciliation: pick bank, import or pick a statement ────────────────
const NewReconModal = ({ dispatch, run, busy, bankOptions, onClose, onCreated, setNotice }) => {
    const [bank, setBank] = useState(null);
    const [statements, setStatements] = useState([]);
    const [statement, setStatement] = useState(null);
    const [importing, setImporting] = useState(false);
    const [form, setForm] = useState({ PeriodStart: "", PeriodEnd: "", OpeningBalance: "", EndingBalance: "" });
    const [lines, setLines] = useState([]);
    const [fileName, setFileName] = useState("");
    const [manual, setManual] = useState({ TxnDate: "", Description: "", ReferenceNo: "", CheckNumber: "", Debit: "", Credit: "" });

    const loadStatements = useCallback(async (b) => {
        if (!b) { setStatements([]); return; }
        const res = await dispatch(fetchBankStatements(b.value));
        if (res.ok) setStatements(res.data || []);
    }, [dispatch]);

    useEffect(() => { loadStatements(bank); setStatement(null); }, [bank, loadStatements]);

    const statementOptions = statements.map((s) => ({ value: s.StatementId, label: `${day(s.PeriodStart)} - ${day(s.PeriodEnd)} (${s.LineCount} lines, ending ₱${fmt(s.EndingBalance)})` }));

    const onFile = async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        setFileName(f.name);
        const parsed = statementFromCsv(await f.text());
        if (parsed.length === 0) setNotice({ type: "warning", title: "Unable to read file", message: "The CSV needs a header row with Date and Debit/Credit (or Withdrawal/Deposit) columns." });
        setLines(parsed);
        if (parsed.length) {
            const dates = parsed.map((l) => l.TxnDate).sort();
            setForm((f0) => ({ ...f0, PeriodStart: f0.PeriodStart || dates[0], PeriodEnd: f0.PeriodEnd || dates[dates.length - 1] }));
        }
    };

    const addManual = () => {
        const debit = num(manual.Debit), credit = num(manual.Credit);
        if (!manual.TxnDate || (debit === 0 && credit === 0) || (debit > 0 && credit > 0)) {
            setNotice({ type: "warning", title: "Check the line", message: "Enter a date and either a debit or a credit amount." });
            return;
        }
        setLines((l) => [...l, { ...manual, Debit: debit, Credit: credit, RunningBalance: null }]);
        setManual({ TxnDate: manual.TxnDate, Description: "", ReferenceNo: "", CheckNumber: "", Debit: "", Credit: "" });
    };

    const saveStatement = async () => {
        const res = await run(fetchSaveBankStatement({
            BankAccountId: bank.value, PeriodStart: form.PeriodStart, PeriodEnd: form.PeriodEnd,
            OpeningBalance: Number(form.OpeningBalance || 0), EndingBalance: Number(form.EndingBalance || 0),
            Source: fileName ? "CSV" : "Manual", FileName: fileName || null, Lines: lines,
        }), "Statement saved");
        if (res.ok) { setImporting(false); setLines([]); setFileName(""); await loadStatements(bank); setStatement({ value: res.data.Id, label: "Imported statement" }); }
    };

    const create = async () => {
        const res = await run(fetchCreateBankReconciliation({ BankAccountId: bank.value, StatementId: statement.value }), null);
        if (res.ok) onCreated(res.data.Id); else setNotice({ type: "warning", title: "Unable to continue", message: res.message });
    };

    const importValid = bank && form.PeriodStart && form.PeriodEnd && form.EndingBalance !== "" && lines.length > 0;

    return (
        <ModalComponent
            isOpen
            onClose={onClose}
            title="New Bank Reconciliation"
            size="w-full max-w-3xl"
            body={
                <div className="text-left space-y-4 text-sm">
                    <div>
                        <label className={labelCls}>Bank Account</label>
                        <SearchableSelect options={bankOptions} value={bank} onChange={setBank} placeholder="Select a bank account" />
                    </div>
                    {bank && !importing && (
                        <>
                            <div>
                                <label className={labelCls}>Bank Statement (the cutoff is the statement end date)</label>
                                <SearchableSelect options={statementOptions} value={statement} onChange={setStatement} placeholder="Select an imported statement" />
                            </div>
                            <button className={btnBlue} onClick={() => setImporting(true)}><Upload size={16} /> Import a new statement (CSV or manual)</button>
                        </>
                    )}
                    {bank && importing && (
                        <div className="space-y-3 border border-gray-200 rounded-lg p-4">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                <div><label className={labelCls}>Period Start</label><input type="date" className={inputCls} value={form.PeriodStart} onChange={(e) => setForm({ ...form, PeriodStart: e.target.value })} /></div>
                                <div><label className={labelCls}>Period End</label><input type="date" className={inputCls} value={form.PeriodEnd} onChange={(e) => setForm({ ...form, PeriodEnd: e.target.value })} /></div>
                                <div><label className={labelCls}>Opening Balance</label><input type="number" step="0.01" className={inputCls} value={form.OpeningBalance} onChange={(e) => setForm({ ...form, OpeningBalance: e.target.value })} /></div>
                                <div><label className={labelCls}>Ending Balance</label><input type="number" step="0.01" className={inputCls} value={form.EndingBalance} onChange={(e) => setForm({ ...form, EndingBalance: e.target.value })} /></div>
                            </div>
                            <div>
                                <label className={labelCls}>CSV file (Date, Description, Reference, Check No, Debit/Withdrawal, Credit/Deposit, Balance)</label>
                                <input type="file" accept=".csv,text/csv" onChange={onFile} className="text-sm" />
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-6 gap-2 items-end">
                                <div><label className={labelCls}>Date</label><input type="date" className={inputCls} value={manual.TxnDate} onChange={(e) => setManual({ ...manual, TxnDate: e.target.value })} /></div>
                                <div className="md:col-span-2"><label className={labelCls}>Description</label><input className={inputCls} value={manual.Description} onChange={(e) => setManual({ ...manual, Description: e.target.value })} /></div>
                                <div><label className={labelCls}>Reference / Check No</label><input className={inputCls} value={manual.ReferenceNo} onChange={(e) => setManual({ ...manual, ReferenceNo: e.target.value, CheckNumber: e.target.value })} /></div>
                                <div><label className={labelCls}>Debit (out)</label><input type="number" step="0.01" className={inputCls} value={manual.Debit} onChange={(e) => setManual({ ...manual, Debit: e.target.value })} /></div>
                                <div><label className={labelCls}>Credit (in)</label><input type="number" step="0.01" className={inputCls} value={manual.Credit} onChange={(e) => setManual({ ...manual, Credit: e.target.value })} /></div>
                            </div>
                            <button className={btnGray} onClick={addManual}><Plus size={16} /> Add line</button>
                            {lines.length > 0 && (
                                <div className="max-h-56 overflow-y-auto border border-gray-200 rounded-lg">
                                    <table className="w-full text-xs">
                                        <thead className="bg-gray-100 sticky top-0"><tr><th className="p-2 text-left">Date</th><th className="p-2 text-left">Description</th><th className="p-2 text-left">Ref</th><th className="p-2 text-right">Debit</th><th className="p-2 text-right">Credit</th><th /></tr></thead>
                                        <tbody>
                                            {lines.map((l, i) => (
                                                <tr key={i} className="border-t border-gray-100">
                                                    <td className="p-2">{l.TxnDate}</td><td className="p-2">{l.Description}</td><td className="p-2">{l.ReferenceNo || l.CheckNumber}</td>
                                                    <td className="p-2 text-right">{l.Debit ? fmt(l.Debit) : ""}</td><td className="p-2 text-right">{l.Credit ? fmt(l.Credit) : ""}</td>
                                                    <td className="p-2"><button onClick={() => setLines(lines.filter((_, k) => k !== i))} className="text-red-500"><Trash2 size={14} /></button></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                            <div className="flex gap-2">
                                <button className={btnGreen} disabled={busy || !importValid} onClick={saveStatement}>{busy ? "Saving..." : `Save statement (${lines.length} lines)`}</button>
                                <button className={btnGray} disabled={busy} onClick={() => setImporting(false)}>Cancel import</button>
                            </div>
                        </div>
                    )}
                </div>
            }
            buttons={[
                { label: "Close", type: "blue", onClick: onClose },
                ...(!importing ? [{ label: busy ? "Creating..." : "Start Reconciliation", type: "green", onClick: () => { if (!busy && bank && statement) create(); } }] : []),
            ]}
        />
    );
};

// ─── Reconciliation workspace ─────────────────────────────────────────────────
const Workspace = ({ reconId, dispatch, run, busy, canPrepare, canApprove, myUserId, setNotice, onBack }) => {
    const [ws, setWs] = useState(null);
    const [loading, setLoading] = useState(true);
    const [matchLine, setMatchLine] = useState(null);
    const [selected, setSelected] = useState([]);
    const [selectedItem, setSelectedItem] = useState(null);
    const [itemModal, setItemModal] = useState(null);     // { kind, line }
    const [confirm, setConfirm] = useState(null);         // { title, message, action }
    const [returnRemarks, setReturnRemarks] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        const res = await dispatch(fetchBankReconWorkspace(reconId));
        if (res.ok) setWs(res.data); else setNotice({ type: "warning", title: "Unable to load", message: res.message });
        setLoading(false);
    }, [dispatch, reconId, setNotice]);

    useEffect(() => { load(); }, [load]);

    if (loading && !ws) return <div className="py-16 flex justify-center"><RefreshCw className="animate-spin text-green-600" size={32} /></div>;
    if (!ws) return <button className={btnGray} onClick={onBack}><ArrowLeft size={16} /> Back</button>;

    const draft = ws.Status === "D";
    const review = ws.Status === "R";
    const locked = ws.Status === "A";
    const balanced = Number(ws.Difference) === 0;
    const iAmPreparer = Number(ws.PreparedByUserId) === myUserId;

    const act = async (thunk, title) => { const res = await run(thunk, title); await load(); return res; };

    const startMatch = (line) => { setMatchLine(line); setSelected([]); setSelectedItem(null); };
    const credit = matchLine ? matchLine.Credit > 0 : false;
    const needed = matchLine ? (matchLine.Credit > 0 ? matchLine.Credit : matchLine.Debit) - matchLine.MatchedAmount : 0;
    const poolLines = matchLine ? ws.BookLines.filter((b) => !b.Cleared && (credit ? b.Debit > 0 : b.Credit > 0)) : ws.BookLines;
    const poolChecks = matchLine && !credit ? ws.Items.filter((i) => i.ItemType === "OUTSTANDING_CHECK" && i.Status === "Open" && i.CountedInThisRecon) : [];
    const pickedTotal = ws.BookLines.filter((b) => selected.includes(b.JournalChildId)).reduce((s, b) => s + (credit ? b.Debit : b.Credit), 0)
        + (selectedItem ? ws.Items.find((i) => i.ItemId === selectedItem)?.Amount || 0 : 0);
    const canMatch = matchLine && Math.abs(pickedTotal - needed) < 0.005 && pickedTotal > 0;

    const doMatch = async () => {
        const res = await run(fetchMatchStatementLine({ ReconId: reconId, StatementLineId: matchLine.LineId, JournalChildIds: selected, ItemId: selectedItem }), "Matched");
        if (res.ok) { setMatchLine(null); setSelected([]); setSelectedItem(null); }
        await load();
    };

    const Row = ({ label, value, strong, minus }) => (
        <div className={`flex justify-between py-1 ${strong ? "font-bold border-t border-gray-300 mt-1 pt-2" : ""}`}>
            <span>{minus ? "Less: " : ""}{label}</span><span>₱{fmt(value)}</span>
        </div>
    );

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
                <button className={btnGray} onClick={onBack}><ArrowLeft size={16} /> Back</button>
                <div>
                    <h3 className="font-bold text-gray-900">{ws.BankName} - {ws.AccountNumber}</h3>
                    <p className="text-xs text-gray-500">{ws.AccountCode} {ws.AccountName} · {day(ws.PeriodStart)} to {day(ws.CutoffDate)}</p>
                </div>
                <Badge cls={STATUS[ws.Status]?.cls}>{STATUS[ws.Status]?.label}</Badge>
                {locked && <span className="flex items-center gap-1 text-xs text-green-700"><Lock size={14} /> Locked up to {day(ws.CutoffDate)}</span>}
                <div className="ml-auto flex flex-wrap gap-2">
                    {draft && canPrepare && <button className={btnBlue} disabled={busy} onClick={() => act(fetchAutoMatchBankRecon(reconId), "Auto-match")}><Wand2 size={16} /> Auto-match</button>}
                    {draft && canPrepare && iAmPreparer && (
                        <button className={btnGreen} disabled={busy} onClick={() => setConfirm({ title: "Submit for review?", message: "The Finance Head will be notified to review and approve this reconciliation.", action: () => act(fetchSubmitBankRecon(reconId), "Submitted") })}>
                            <Send size={16} /> Submit for Review
                        </button>
                    )}
                    {review && canApprove && (
                        <>
                            <button className={btnGray} disabled={busy} onClick={() => setConfirm({ title: "Return to preparer?", message: "The reconciliation goes back to Draft.", remarks: true, action: () => act(fetchReturnBankRecon(reconId, returnRemarks), "Returned") })}><Undo2 size={16} /> Return</button>
                            <button className={btnGreen} disabled={busy || !balanced || iAmPreparer} title={iAmPreparer ? "You prepared this reconciliation" : !balanced ? "The difference must be 0.00" : ""}
                                onClick={() => setConfirm({ title: "Approve and lock?", message: `Entries on this bank account up to ${day(ws.CutoffDate)} can no longer be created, edited or voided.`, action: () => act(fetchApproveBankRecon(reconId), "Approved and locked") })}>
                                <Lock size={16} /> Approve &amp; Lock
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Two-side formula */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 text-sm">
                    <h4 className="font-bold text-green-700 mb-2">Bank side</h4>
                    <Row label="Ending bank statement balance" value={ws.StatementEndingBalance} />
                    <Row label="Add: Deposits in transit" value={ws.DepositsInTransit} />
                    <Row label="Outstanding checks" value={ws.OutstandingChecks} minus />
                    <Row label="Adjusted bank balance" value={ws.AdjustedBankBalance} strong />
                </div>
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 text-sm">
                    <h4 className="font-bold text-green-700 mb-2">Book side</h4>
                    <Row label="Ending GL Cash-in-Bank balance" value={ws.GlEndingBalance} />
                    <Row label="Add: Credit memos (interest, transfers not yet encoded)" value={ws.CreditMemos} />
                    <Row label="Debit memos (fees, tax, NSF)" value={ws.DebitMemos} minus />
                    <Row label="Adjusted book balance" value={ws.AdjustedBookBalance} strong />
                </div>
                <div className={`rounded-2xl border shadow-sm p-4 flex flex-col justify-center items-center ${balanced ? "bg-green-50 border-green-300" : "bg-red-50 border-red-300"}`}>
                    <p className="text-xs uppercase font-semibold text-gray-600">Difference</p>
                    <p className={`text-3xl font-bold ${balanced ? "text-green-700" : "text-red-600"}`}>₱{fmt(ws.Difference)}</p>
                    <p className="text-xs mt-1 text-gray-600">{balanced ? "Ready for approval" : "Must be 0.00 to approve"}</p>
                    {ws.StaleCount > 0 && <p className="text-xs mt-2 text-orange-600 flex items-center gap-1"><AlertTriangle size={14} /> {ws.StaleCount} stale check(s) over 180 days</p>}
                    {ws.UnidentifiedCount > 0 && <p className="text-xs mt-1 text-orange-600">{ws.UnidentifiedCount} unidentified bank credit(s)</p>}
                </div>
            </div>
            <p className="text-xs text-gray-500">
                Prepared by {ws.PreparedBy || "—"} · {day(ws.DatePrepared)}
                {ws.SubmittedBy ? ` · Submitted by ${ws.SubmittedBy}` : ""}{ws.ApprovedBy ? ` · Approved by ${ws.ApprovedBy} on ${day(ws.DateApproved)}` : ""}
            </p>

            {matchLine && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-sm flex flex-wrap items-center gap-3">
                    <Link2 size={16} className="text-blue-600" />
                    <span>Matching <b>{matchLine.Description || matchLine.ReferenceNo}</b> (₱{fmt(needed)}). Selected: <b>₱{fmt(pickedTotal)}</b></span>
                    <button className={btnGreen} disabled={busy || !canMatch} onClick={doMatch}>Match selected</button>
                    <button className={btnGray} onClick={() => setMatchLine(null)}>Cancel</button>
                </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {/* Statement lines */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                    <div className="px-4 py-3 bg-green-600 text-white font-bold text-sm">Bank statement lines</div>
                    <div className="max-h-96 overflow-auto">
                        <table className="w-full text-xs">
                            <thead className="bg-gray-100 sticky top-0"><tr><th className="p-2 text-left">Date</th><th className="p-2 text-left">Description</th><th className="p-2 text-right">Debit</th><th className="p-2 text-right">Credit</th><th className="p-2 text-left">Status</th><th /></tr></thead>
                            <tbody>
                                {ws.StatementLines.map((l) => {
                                    const open = l.MatchStatus === "Unmatched" || l.MatchStatus === "Unidentified";
                                    return (
                                        <tr key={l.LineId} className={`border-t border-gray-100 ${matchLine?.LineId === l.LineId ? "bg-blue-50" : ""}`}>
                                            <td className="p-2 whitespace-nowrap">{day(l.TxnDate)}</td>
                                            <td className="p-2">{l.Description}<div className="text-gray-400">{l.ReferenceNo || l.CheckNumber}</div></td>
                                            <td className="p-2 text-right">{l.Debit ? fmt(l.Debit) : ""}</td>
                                            <td className="p-2 text-right">{l.Credit ? fmt(l.Credit) : ""}</td>
                                            <td className="p-2"><Badge cls={LINE_STATUS[l.MatchStatus]}>{l.MatchStatus}</Badge></td>
                                            <td className="p-2 whitespace-nowrap text-right">
                                                {draft && canPrepare && open && (
                                                    <>
                                                        <button className="text-blue-600 mr-2" title="Match to ledger" onClick={() => startMatch(l)}><Link2 size={15} /></button>
                                                        <button className="text-green-700 font-semibold" title="Create adjusting item" onClick={() => setItemModal({ kind: "line", line: l })}>Adjust</button>
                                                    </>
                                                )}
                                                {draft && canPrepare && l.MatchStatus === "Matched" && (
                                                    <button className="text-red-500" title="Remove match" disabled={busy} onClick={() => act(fetchUnmatchStatementLine(reconId, l.LineId), "Match removed")}><Unlink size={15} /></button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Ledger lines */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                    <div className="px-4 py-3 bg-green-600 text-white font-bold text-sm">Ledger (Cash-in-Bank) lines</div>
                    <div className="max-h-96 overflow-auto">
                        <table className="w-full text-xs">
                            <thead className="bg-gray-100 sticky top-0"><tr>{matchLine && <th />}<th className="p-2 text-left">Date</th><th className="p-2 text-left">Reference</th><th className="p-2 text-right">Debit</th><th className="p-2 text-right">Credit</th><th className="p-2 text-left">State</th></tr></thead>
                            <tbody>
                                {poolLines.map((b) => (
                                    <tr key={b.JournalChildId} className={`border-t border-gray-100 ${b.IsStale ? "bg-orange-50" : ""}`}>
                                        {matchLine && <td className="p-2"><input type="checkbox" checked={selected.includes(b.JournalChildId)} onChange={(e) => setSelected(e.target.checked ? [...selected, b.JournalChildId] : selected.filter((x) => x !== b.JournalChildId))} /></td>}
                                        <td className="p-2 whitespace-nowrap">{day(b.Date)}</td>
                                        <td className="p-2">{b.Reference}<div className="text-gray-400">{b.CheckNo || b.BankRef || b.Description}</div></td>
                                        <td className="p-2 text-right">{b.Debit ? fmt(b.Debit) : ""}</td>
                                        <td className="p-2 text-right">{b.Credit ? fmt(b.Credit) : ""}</td>
                                        <td className="p-2">
                                            {b.Cleared ? <Badge cls="bg-green-100 text-green-700">Cleared</Badge>
                                                : b.Debit > 0 ? <Badge cls="bg-blue-100 text-blue-700">In transit</Badge>
                                                    : <Badge cls={b.IsStale ? "bg-orange-100 text-orange-700" : "bg-yellow-100 text-yellow-700"}>{b.IsStale ? `Stale ${b.AgeDays}d` : "Outstanding"}</Badge>}
                                        </td>
                                    </tr>
                                ))}
                                {poolLines.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-400">No ledger lines</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Reconciling items */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-4 py-3 bg-green-600 text-white font-bold text-sm flex items-center">
                    Reconciling items (outstanding checks, memos, NSF, pending transfers)
                    {draft && canPrepare && <button className="ml-auto bg-white text-green-700 px-3 py-1 rounded-lg text-xs font-semibold" onClick={() => setItemModal({ kind: "check" })}>+ Outstanding check</button>}
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                        <thead className="bg-gray-100"><tr>{matchLine && !credit && <th />}<th className="p-2 text-left">Type</th><th className="p-2 text-left">Date</th><th className="p-2 text-left">Reference / Check</th><th className="p-2 text-left">Payee / Notes</th><th className="p-2 text-right">Amount</th><th className="p-2 text-left">Status</th><th /></tr></thead>
                        <tbody>
                            {ws.Items.map((i) => (
                                <tr key={i.ItemId} className={`border-t border-gray-100 ${i.IsStale ? "bg-orange-50" : ""}`}>
                                    {matchLine && !credit && (
                                        <td className="p-2">{poolChecks.some((c) => c.ItemId === i.ItemId) && <input type="radio" name="chk" checked={selectedItem === i.ItemId} onChange={() => setSelectedItem(i.ItemId)} />}</td>
                                    )}
                                    <td className="p-2">{i.AdjustmentCode || i.ItemType.replaceAll("_", " ")}</td>
                                    <td className="p-2 whitespace-nowrap">{day(i.ItemDate)}</td>
                                    <td className="p-2">{i.CheckNo || i.RefNo || "—"}{i.AdjustingJournalId ? <div className="text-gray-400">JE #{i.AdjustingJournalId}</div> : null}</td>
                                    <td className="p-2">{i.Payee || i.Remarks || ""}</td>
                                    <td className="p-2 text-right">{i.Direction === "IN" ? "+" : i.Direction === "OUT" ? "−" : ""}₱{fmt(i.Amount)}{i.PenaltyAmount > 0 ? <div className="text-gray-400">+ penalty ₱{fmt(i.PenaltyAmount)}</div> : null}</td>
                                    <td className="p-2">
                                        {i.IsStale ? <Badge cls="bg-orange-100 text-orange-700">Stale {i.AgeDays}d</Badge>
                                            : <Badge cls={i.CountedInThisRecon ? "bg-yellow-100 text-yellow-700" : "bg-green-100 text-green-700"}>{i.CountedInThisRecon ? "Open" : i.Status}</Badge>}
                                    </td>
                                    <td className="p-2 text-right">
                                        {draft && canPrepare && !i.AdjustingJournalId && i.Status === "Open" && i.ReconId === ws.ReconId && (
                                            <button className="text-red-500" disabled={busy} onClick={() => act(fetchDeleteReconItem(i.ItemId), "Item removed")}><Trash2 size={14} /></button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {ws.Items.length === 0 && <tr><td colSpan={8} className="p-6 text-center text-gray-400">No reconciling items</td></tr>}
                        </tbody>
                    </table>
                </div>
            </div>

            {itemModal && (
                <ItemModal
                    ctx={itemModal} ws={ws} busy={busy}
                    onClose={() => setItemModal(null)}
                    onSave={async (body) => {
                        const res = await run(fetchSaveReconItem({ ReconId: reconId, ...body }), "Saved");
                        if (res.ok) setItemModal(null);
                        await load();
                    }}
                />
            )}

            <ModalComponent
                isOpen={!!confirm}
                onClose={() => setConfirm(null)}
                title={confirm?.title || ""}
                body={
                    <div className="flex flex-col items-center gap-3">
                        <AlertTriangle size={44} className="text-yellow-500" />
                        <p className="text-sm text-gray-700">{confirm?.message}</p>
                        {confirm?.remarks && <textarea className={inputCls} placeholder="Reason (optional)" value={returnRemarks} onChange={(e) => setReturnRemarks(e.target.value)} />}
                    </div>
                }
                buttons={[
                    { label: "Cancel", type: "red", onClick: () => setConfirm(null) },
                    { label: busy ? "Please wait..." : "Confirm", type: "green", onClick: () => { if (busy) return; const a = confirm.action; setConfirm(null); a(); } },
                ]}
            />
        </div>
    );
};

// ─── Add reconciling item ─────────────────────────────────────────────────────
const ItemModal = ({ ctx, ws, busy, onClose, onSave }) => {
    const line = ctx.line;
    const isCredit = line ? line.Credit > 0 : false;
    const lineLeft = line ? (isCredit ? line.Credit : line.Debit) - line.MatchedAmount : 0;
    const types = ctx.kind === "check"
        ? [{ v: "OUTSTANDING_CHECK", l: "Outstanding check" }]
        : isCredit
            ? [{ v: "CREDIT_MEMO", l: "Interest earned (credit memo)" }, { v: "PENDING_TRANSFER", l: "Direct transfer, SI not yet encoded (Pending)" }, { v: "BOOK_ERROR_IN", l: "Book error (increases book cash)" }]
            : [{ v: "DEBIT_MEMO_BANK_CHARGE", l: "Bank service charge (debit memo)" }, { v: "DEBIT_MEMO_WITHHOLDING_TAX", l: "Withholding tax (debit memo)" }, { v: "NSF", l: "NSF / returned check (DAIF)" }, { v: "BOOK_ERROR_OUT", l: "Book error (decreases book cash)" }];
    const [type, setType] = useState(types[0].v);
    const [f, setF] = useState({
        Amount: line ? String(lineLeft) : "", ItemDate: line ? iso(line.TxnDate) : today(), CheckNo: line?.CheckNumber || "", RefNo: line?.ReferenceNo || "",
        Payee: "", StudentId: "", PenaltyAmount: "", Remarks: "",
    });

    const save = () => {
        let ItemType = type, AdjustmentCode = null, Direction = null;
        if (type === "DEBIT_MEMO_BANK_CHARGE") { ItemType = "DEBIT_MEMO"; AdjustmentCode = "BANK_CHARGE"; }
        if (type === "DEBIT_MEMO_WITHHOLDING_TAX") { ItemType = "DEBIT_MEMO"; AdjustmentCode = "WITHHOLDING_TAX"; }
        if (type === "BOOK_ERROR_IN") { ItemType = "BOOK_ERROR"; Direction = "IN"; }
        if (type === "BOOK_ERROR_OUT") { ItemType = "BOOK_ERROR"; Direction = "OUT"; }
        onSave({
            ItemType, AdjustmentCode, Direction, StatementLineId: line?.LineId || null,
            StudentId: f.StudentId ? Number(f.StudentId) : null, RefNo: f.RefNo, CheckNo: f.CheckNo, Payee: f.Payee,
            ItemDate: f.ItemDate, Amount: Number(f.Amount || 0), PenaltyAmount: Number(f.PenaltyAmount || 0), Remarks: f.Remarks,
        });
    };

    const creates = ["CREDIT_MEMO", "DEBIT_MEMO_BANK_CHARGE", "DEBIT_MEMO_WITHHOLDING_TAX", "NSF", "BOOK_ERROR_IN", "BOOK_ERROR_OUT"].includes(type);

    return (
        <ModalComponent
            isOpen
            onClose={onClose}
            title={ctx.kind === "check" ? "Add Outstanding Check" : "Adjust Bank Statement Line"}
            size="w-full max-w-xl"
            body={
                <div className="text-left space-y-3 text-sm">
                    {line && <div className="bg-gray-50 rounded-lg p-3 text-xs">{day(line.TxnDate)} · {line.Description} · <b>₱{fmt(isCredit ? line.Credit : line.Debit)}</b> {isCredit ? "(in)" : "(out)"}</div>}
                    {types.length > 1 && (
                        <div><label className={labelCls}>Type</label>
                            <select className={inputCls} value={type} onChange={(e) => setType(e.target.value)}>{types.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}</select>
                        </div>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                        <div><label className={labelCls}>Amount</label><input type="number" step="0.01" className={inputCls} value={f.Amount} onChange={(e) => setF({ ...f, Amount: e.target.value })} /></div>
                        <div><label className={labelCls}>{type === "OUTSTANDING_CHECK" ? "Check Date" : "Date"}</label><input type="date" className={inputCls} max={iso(ws.CutoffDate)} value={f.ItemDate} onChange={(e) => setF({ ...f, ItemDate: e.target.value })} /></div>
                        {(type === "OUTSTANDING_CHECK" || type === "NSF") && <div><label className={labelCls}>Check No.</label><input className={inputCls} value={f.CheckNo} onChange={(e) => setF({ ...f, CheckNo: e.target.value })} /></div>}
                        {type === "OUTSTANDING_CHECK" && <div><label className={labelCls}>Payee</label><input className={inputCls} value={f.Payee} onChange={(e) => setF({ ...f, Payee: e.target.value })} /></div>}
                        {type === "OUTSTANDING_CHECK" && <div className="col-span-2"><label className={labelCls}>Reference JE (optional)</label><input className={inputCls} value={f.RefNo} onChange={(e) => setF({ ...f, RefNo: e.target.value })} placeholder="JE number or voucher" /></div>}
                        {type === "NSF" && <div><label className={labelCls}>Student ID</label><input type="number" className={inputCls} value={f.StudentId} onChange={(e) => setF({ ...f, StudentId: e.target.value })} /></div>}
                        {type === "NSF" && <div><label className={labelCls}>Penalty fee (optional)</label><input type="number" step="0.01" className={inputCls} value={f.PenaltyAmount} onChange={(e) => setF({ ...f, PenaltyAmount: e.target.value })} /></div>}
                        <div className="col-span-2"><label className={labelCls}>Remarks</label><input className={inputCls} value={f.Remarks} onChange={(e) => setF({ ...f, Remarks: e.target.value })} /></div>
                    </div>
                    {creates && <p className="text-xs text-blue-700 bg-blue-50 rounded-lg p-2">Saving creates a new adjusting journal entry dated {day(ws.CutoffDate)} and posts it. Existing entries are not changed.</p>}
                    {type === "NSF" && <p className="text-xs text-blue-700 bg-blue-50 rounded-lg p-2">The student ledger gets new rows that return the amount (and penalty) to unpaid.</p>}
                    {type === "PENDING_TRANSFER" && <p className="text-xs text-blue-700 bg-blue-50 rounded-lg p-2">No journal entry is created. The cashier encodes the SI against this bank account, then the line clears.</p>}
                </div>
            }
            buttons={[
                { label: "Cancel", type: "red", onClick: onClose },
                { label: busy ? "Saving..." : "Save", type: "green", onClick: () => { if (!busy) save(); } },
            ]}
        />
    );
};

// ─── Deposits tab ─────────────────────────────────────────────────────────────
const DepositsTab = ({ dispatch, run, busy, bankOptions, canPrepare }) => {
    const [items, setItems] = useState([]);
    const [deposits, setDeposits] = useState([]);
    const [bank, setBank] = useState(null);
    const [picked, setPicked] = useState([]);
    const [slip, setSlip] = useState("");
    const [date, setDate] = useState(today());
    const [remarks, setRemarks] = useState("");
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        const [a, b] = await Promise.all([dispatch(fetchUndepositedItems()), dispatch(fetchBankDeposits(null))]);
        setError(a.ok ? "" : a.message);
        if (a.ok) setItems(a.data || []);
        if (b.ok) setDeposits(b.data || []);
        setLoaded(true);
    }, [dispatch]);

    useEffect(() => { load(); }, [load]);

    const total = items.filter((i) => picked.includes(i.JournalChildId)).reduce((s, i) => s + i.Amount, 0);

    const create = async () => {
        const res = await run(fetchCreateBankDeposit({ BankAccountId: bank.value, DepositDate: date, SlipNo: slip, Remarks: remarks, JournalChildIds: picked }), "Deposit saved");
        if (res.ok) { setPicked([]); setSlip(""); setRemarks(""); await load(); }
    };

    return (
        <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-4 py-3 bg-green-600 text-white font-bold text-sm">Undeposited collections (Cash and Check SIs)</div>
                {error && <p className="p-4 text-sm text-orange-600">{error}</p>}
                <div className="max-h-80 overflow-auto">
                    <table className="w-full text-xs">
                        <thead className="bg-gray-100 sticky top-0"><tr><th /><th className="p-2 text-left">Date</th><th className="p-2 text-left">SI No.</th><th className="p-2 text-left">Mode</th><th className="p-2 text-left">Check No.</th><th className="p-2 text-right">Amount</th></tr></thead>
                        <tbody>
                            {items.map((i) => (
                                <tr key={i.JournalChildId} className="border-t border-gray-100">
                                    <td className="p-2"><input type="checkbox" disabled={!canPrepare} checked={picked.includes(i.JournalChildId)} onChange={(e) => setPicked(e.target.checked ? [...picked, i.JournalChildId] : picked.filter((x) => x !== i.JournalChildId))} /></td>
                                    <td className="p-2">{day(i.Date)}</td><td className="p-2">{i.OrNumber}</td><td className="p-2">{i.ModeOfPayment || "Cash"}</td><td className="p-2">{i.CheckNumber || ""}</td>
                                    <td className="p-2 text-right">₱{fmt(i.Amount)}</td>
                                </tr>
                            ))}
                            {loaded && items.length === 0 && !error && <tr><td colSpan={6} className="p-6 text-center text-gray-400">Nothing to deposit</td></tr>}
                        </tbody>
                    </table>
                </div>
                {canPrepare && (
                    <div className="p-4 border-t border-gray-200 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
                        <div className="md:col-span-2"><label className={labelCls}>Deposit to</label><SearchableSelect options={bankOptions} value={bank} onChange={setBank} placeholder="Select a bank account" /></div>
                        <div><label className={labelCls}>Deposit Slip No.</label><input className={inputCls} value={slip} onChange={(e) => setSlip(e.target.value)} /></div>
                        <div><label className={labelCls}>Deposit Date</label><input type="date" className={inputCls} max={today()} value={date} onChange={(e) => setDate(e.target.value)} /></div>
                        <button className={btnGreen} disabled={busy || !bank || !slip.trim() || picked.length === 0} onClick={create}>{busy ? "Saving..." : `Deposit ₱${fmt(total)}`}</button>
                        <div className="md:col-span-5"><label className={labelCls}>Remarks</label><input className={inputCls} value={remarks} onChange={(e) => setRemarks(e.target.value)} /></div>
                    </div>
                )}
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
                <div className="px-4 py-3 bg-green-600 text-white font-bold text-sm">Deposit slips</div>
                <table className="w-full text-xs">
                    <thead className="bg-gray-100"><tr><th className="p-2 text-left">Date</th><th className="p-2 text-left">Slip No.</th><th className="p-2 text-left">Bank</th><th className="p-2 text-right">Items</th><th className="p-2 text-right">Amount</th><th className="p-2 text-left">Journal</th></tr></thead>
                    <tbody>
                        {deposits.map((d) => (
                            <tr key={d.DepositId} className="border-t border-gray-100">
                                <td className="p-2">{day(d.DepositDate)}</td><td className="p-2">{d.SlipNo}</td><td className="p-2">{d.BankName}</td>
                                <td className="p-2 text-right">{d.ItemCount}</td><td className="p-2 text-right">₱{fmt(d.TotalAmount)}</td><td className="p-2">JE #{d.JournalId}</td>
                            </tr>
                        ))}
                        {deposits.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-400">No deposit slips yet</td></tr>}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// ─── Bank accounts tab ────────────────────────────────────────────────────────
const CAMPUS_OPTIONS = [{ value: null, label: "School-wide" }, { value: 1, label: "Main Campus" }, { value: 2, label: "South Campus" }];

const BanksTab = ({ banks, coaOptions, run, busy, canPrepare, reload }) => {
    const [edit, setEdit] = useState(null);

    const open = (b) => setEdit(b ? {
        BankAccountId: b.BankAccountId, coa: coaOptions.find((c) => c.value === b.CoaChildId) || { value: b.CoaChildId, label: `${b.AccountCode} - ${b.AccountName}` },
        BankName: b.BankName, AccountNumber: b.AccountNumber, AccountType: b.AccountType, CampusId: b.CampusId, ReconStartDate: iso(b.ReconStartDate), ActiveStatus: b.ActiveStatus,
    } : { coa: null, BankName: "", AccountNumber: "", AccountType: "Savings", CampusId: null, ReconStartDate: "", ActiveStatus: "Y" });

    const save = async () => {
        const res = await run(fetchSaveBankAccount({
            BankAccountId: edit.BankAccountId || null, CoaChildId: edit.coa?.value, BankName: edit.BankName, AccountNumber: edit.AccountNumber,
            AccountType: edit.AccountType, CampusId: edit.CampusId, ReconStartDate: edit.ReconStartDate || null, ActiveStatus: edit.ActiveStatus,
        }), "Bank account saved");
        if (res.ok) { setEdit(null); reload(); }
    };

    return (
        <div className="space-y-4">
            {canPrepare && <div className="flex"><button className={`${btnGreen} ml-auto`} onClick={() => open(null)}><Plus size={16} /> Add Bank Account</button></div>}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="bg-green-600 text-white text-xs uppercase"><tr><th className="px-4 py-3 text-left">Bank</th><th className="px-4 py-3 text-left">Account No.</th><th className="px-4 py-3 text-left">Type</th><th className="px-4 py-3 text-left">COA Account</th><th className="px-4 py-3 text-left">Campus</th><th className="px-4 py-3 text-left">Status</th><th /></tr></thead>
                    <tbody>
                        {banks.map((b) => (
                            <tr key={b.BankAccountId} className="border-t border-gray-100">
                                <td className="px-4 py-3"><Building2 size={14} className="inline mr-1 text-green-700" />{b.BankName}</td>
                                <td className="px-4 py-3">{b.AccountNumber}</td><td className="px-4 py-3">{b.AccountType}</td>
                                <td className="px-4 py-3">{b.AccountCode} - {b.AccountName}</td>
                                <td className="px-4 py-3">{CAMPUS_OPTIONS.find((c) => c.value === b.CampusId)?.label || "School-wide"}</td>
                                <td className="px-4 py-3"><Badge cls={b.ActiveStatus === "Y" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}>{b.ActiveStatus === "Y" ? "Active" : "Inactive"}</Badge></td>
                                <td className="px-4 py-3 text-right">{canPrepare && <button className="text-green-700" onClick={() => open(b)}><Pencil size={16} /></button>}</td>
                            </tr>
                        ))}
                        {banks.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-500">No bank accounts yet</td></tr>}
                    </tbody>
                </table>
            </div>
            {edit && (
                <ModalComponent
                    isOpen onClose={() => setEdit(null)} title={edit.BankAccountId ? "Edit Bank Account" : "Add Bank Account"} size="w-full max-w-xl"
                    body={
                        <div className="text-left grid grid-cols-2 gap-3 text-sm">
                            <div className="col-span-2"><label className={labelCls}>Cash-in-Bank account (Chart of Accounts)</label><SearchableSelect options={coaOptions} value={edit.coa} onChange={(o) => setEdit({ ...edit, coa: o })} placeholder="Select the COA account" /></div>
                            <div><label className={labelCls}>Bank name</label><input className={inputCls} value={edit.BankName} onChange={(e) => setEdit({ ...edit, BankName: e.target.value })} /></div>
                            <div><label className={labelCls}>Account number</label><input className={inputCls} value={edit.AccountNumber} onChange={(e) => setEdit({ ...edit, AccountNumber: e.target.value })} /></div>
                            <div><label className={labelCls}>Account type</label>
                                <select className={inputCls} value={edit.AccountType} onChange={(e) => setEdit({ ...edit, AccountType: e.target.value })}><option>Savings</option><option>Current</option><option>Checking</option></select></div>
                            <div><label className={labelCls}>Campus</label>
                                <select className={inputCls} value={edit.CampusId ?? ""} onChange={(e) => setEdit({ ...edit, CampusId: e.target.value ? Number(e.target.value) : null })}>{CAMPUS_OPTIONS.map((c) => <option key={c.label} value={c.value ?? ""}>{c.label}</option>)}</select></div>
                            <div><label className={labelCls}>Reconcile after (opening date)</label><input type="date" className={inputCls} value={edit.ReconStartDate} onChange={(e) => setEdit({ ...edit, ReconStartDate: e.target.value })} /></div>
                            <div><label className={labelCls}>Status</label>
                                <select className={inputCls} value={edit.ActiveStatus} onChange={(e) => setEdit({ ...edit, ActiveStatus: e.target.value })}><option value="Y">Active</option><option value="N">Inactive</option></select></div>
                        </div>
                    }
                    buttons={[{ label: "Cancel", type: "red", onClick: () => setEdit(null) }, { label: busy ? "Saving..." : "Save", type: "green", onClick: () => { if (!busy) save(); } }]}
                />
            )}
        </div>
    );
};

// ─── Account settings tab (payroll and reconciliation COA mapping) ────────────
const SettingsTab = ({ dispatch, run, busy, coaOptions, canPrepare }) => {
    const [rows, setRows] = useState([]);
    const [changes, setChanges] = useState({});

    const load = useCallback(async () => {
        const res = await dispatch(fetchAccountingSettings());
        if (res.ok) setRows(res.data || []);
    }, [dispatch]);
    useEffect(() => { load(); }, [load]);

    const save = async () => {
        const body = Object.entries(changes).map(([SettingKey, CoaChildId]) => ({ SettingKey, CoaChildId }));
        const res = await run(fetchSaveAccountingSettings(body), "Settings saved");
        if (res.ok) { setChanges({}); load(); }
    };

    return (
        <div className="space-y-4">
            <p className="text-sm text-gray-600">Map each purpose to a Chart of Accounts account. Payroll approval, deposit slips and reconciliation adjustments use these accounts.</p>
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-visible">
                <table className="w-full text-sm">
                    <thead className="bg-green-600 text-white text-xs uppercase"><tr><th className="px-4 py-3 text-left w-1/2">Purpose</th><th className="px-4 py-3 text-left">Account</th></tr></thead>
                    <tbody>
                        {rows.map((r) => {
                            const cur = r.SettingKey in changes ? coaOptions.find((c) => c.value === changes[r.SettingKey]) : (coaOptions.find((c) => c.value === r.CoaChildId) || (r.CoaChildId ? { value: r.CoaChildId, label: r.AccountLabel } : null));
                            return (
                                <tr key={r.SettingKey} className="border-t border-gray-100">
                                    <td className="px-4 py-2"><div className="font-medium">{SETTING_LABELS[r.SettingKey] || r.Description}</div><div className="text-xs text-gray-400">{r.SettingKey}</div></td>
                                    <td className="px-4 py-2"><SearchableSelect options={coaOptions} value={cur || null} onChange={(o) => setChanges({ ...changes, [r.SettingKey]: o?.value ?? null })} placeholder="Not mapped" isDisabled={!canPrepare} /></td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            {canPrepare && <button className={btnGreen} disabled={busy || Object.keys(changes).length === 0} onClick={save}>{busy ? "Saving..." : "Save settings"}</button>}
        </div>
    );
};

export default CashBankManagement;
