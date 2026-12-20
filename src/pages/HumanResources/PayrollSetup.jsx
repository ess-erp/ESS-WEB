import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Settings2, Plus, Pencil, Trash2, Copy, CheckCircle2, AlertTriangle, RefreshCw, Search } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import SearchableSelect from "../../components/ButtonsComponents/SearchableSelect";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import { fetchGetCoaFlatData } from "../../states/AccountingState/Action";
import {
    fetchPayrollPeriodsData,
    fetchPayrollSetup, fetchSavePayrollSettings, fetchSavePayComponent, fetchSavePayComponentRate,
    fetchSavePayTemplateLine, fetchDeletePayTemplateLine, fetchCopyPayrollYear,
    fetchPayrollEmployeeOptions, fetchEmployeePayAdjustments, fetchSaveEmployeePayAdjustment, fetchDeleteEmployeePayAdjustment,
} from "../../states/HumanResourcesState/Action";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const num = (v, d = 2) => (v === null || v === undefined || v === "" ? "—" : Number(v).toLocaleString("en-PH", { minimumFractionDigits: d, maximumFractionDigits: 4 }));
const iso = (d) => (d ? String(d).slice(0, 10) : "");
const toNum = (v) => (v === "" || v === null || v === undefined ? null : Number(v));

const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent";
const labelCls = "block text-xs font-semibold text-gray-700 mb-1";
const btnCls = "flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg transition-colors disabled:bg-gray-300 disabled:text-white disabled:cursor-not-allowed";
const btnGreen = `${btnCls} bg-green-600 text-white hover:bg-green-700`;
const btnGray = `${btnCls} bg-gray-100 text-gray-700 hover:bg-gray-200`;
const btnBlue = `${btnCls} bg-blue-600 text-white hover:bg-blue-700`;
const thCls = "px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase";
const tdCls = "px-3 py-2 text-sm text-gray-800";

const TYPES = ["Earning", "Deduction", "EmployerShare"];
const CALCS = [
    { v: "Fixed", l: "Fixed amount" },
    { v: "PercentOfBasic", l: "% of basic pay" },
    { v: "Daily", l: "Per day (days × rate)" },
    { v: "Hourly", l: "Per hour (hours × rate)" },
    { v: "Manual", l: "Manual (encoded per cutoff)" },
];
const MODES = [
    { v: "Recurring", l: "Recurring (every cutoff in the dates)" },
    { v: "OneTime", l: "One-time (one cutoff)" },
    { v: "Override", l: "Override (replaces the template line)" },
];
const SETTINGS = [
    { key: "DAYS_PER_YEAR_FACULTY", label: "Days per year — Faculty / Teacher / NTF", hint: "Daily rate = monthly basic × 12 ÷ days" },
    { key: "DAYS_PER_YEAR_STAFF", label: "Days per year — Staff and others", hint: "Daily rate = monthly basic × 12 ÷ days" },
    { key: "HOURS_PER_DAY", label: "Hours per day", hint: "Hourly rate = daily rate ÷ hours" },
    { key: "CUTOFFS_PER_MONTH", label: "Cutoffs per month", hint: "Basic pay of a cutoff = monthly basic ÷ cutoffs", select: [{ v: 1, l: "1 (monthly)" }, { v: 2, l: "2 (semi-monthly)" }] },
    { key: "STATUTORY_SPLIT", label: "SSS / PhilHealth / Pag-IBIG per cutoff", hint: "HALF = monthly contribution ÷ cutoffs", text: [{ v: "HALF", l: "Split per cutoff (HALF)" }, { v: "FULL", l: "Full amount every cutoff (FULL)" }] },
];
const Badge = ({ cls, children }) => <span className={`px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${cls}`}>{children}</span>;
const typeCls = (t) => (t === "Earning" ? "bg-green-100 text-green-700" : t === "Deduction" ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700");
const calcLabel = (c) => CALCS.find((x) => x.v === c)?.l || c;

// ─── Page ─────────────────────────────────────────────────────────────────────
const PayrollSetup = () => {
    const dispatch = useDispatch();
    const coaFlatState = useSelector((s) => s.accounting?.coaFlatState);
    const [calendarId, setCalendarId] = useState(null);
    const [setup, setSetup] = useState(null);
    const [tab, setTab] = useState("templates");
    const [busy, setBusy] = useState(false);
    const [loading, setLoading] = useState(false);
    const [notice, setNotice] = useState(null);

    const run = useCallback(async (thunk, okTitle) => {
        setBusy(true);
        const res = await dispatch(thunk);
        setBusy(false);
        if (okTitle !== null) setNotice(res.ok ? { type: "success", title: okTitle || "Saved", message: res.message || "Saved." } : { type: "warning", title: "Unable to continue", message: res.message });
        return res;
    }, [dispatch]);

    const load = useCallback(async (cal) => {
        setLoading(true);
        const res = await dispatch(fetchPayrollSetup(cal));
        setLoading(false);
        if (res.ok) { setSetup(res.data); if (!cal) setCalendarId(res.data.CalendarId); }
        else setNotice({ type: "warning", title: "Unable to load", message: res.message });
    }, [dispatch]);

    useEffect(() => {
        document.title = "Payroll Setup | HRD";
        load(null);
        dispatch(fetchGetCoaFlatData());
        dispatch(fetchPayrollPeriodsData());
    }, [dispatch, load]);

    const reload = () => load(calendarId);
    const coaOptions = (Array.isArray(coaFlatState?.data) ? coaFlatState.data : []).map((a) => ({
        value: a.coaChildId ?? a.CoaChildId, label: `${a.accountCode ?? a.AccountCode} - ${a.accountName ?? a.AccountName}`,
    }));
    const calendars = setup?.Calendars || [];
    const tabs = [
        { id: "templates", label: "Golden Rank / Position Templates" },
        { id: "adjustments", label: "Employee Adjustments" },
        { id: "components", label: "Pay Components" },
        { id: "settings", label: "School-Year Settings" },
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4 space-y-4">
            <Breadcrumb items={[{ label: "Human Resources", href: "/hrd/dashboard" }, { label: "Payroll Setup", href: "/hrd/payroll-setup" }]} />

            <div className="bg-green-600 text-white rounded-2xl p-5 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                <div>
                    <h2 className="text-lg font-bold flex items-center gap-2"><Settings2 size={20} /> Payroll Setup</h2>
                    <p className="text-green-100 text-sm mt-1">Basic Pay comes from each employee's Golden Rank. Allowances, deductions and rates below are per school year.</p>
                </div>
                <div className="w-full md:w-72">
                    <label className="block text-xs font-semibold text-green-100 mb-1">School Year</label>
                    <select
                        className="w-full px-3 py-2 text-sm rounded-lg text-gray-900"
                        value={calendarId || ""}
                        onChange={(e) => { const v = Number(e.target.value); setCalendarId(v); load(v); }}
                    >
                        {calendars.map((c) => <option key={c.Id} value={c.Id}>{c.Label}{c.IsActive ? " (active)" : ""}</option>)}
                    </select>
                </div>
            </div>

            <div className="flex gap-2 border-b border-gray-200 overflow-x-auto">
                {tabs.map((t) => (
                    <button key={t.id} onClick={() => setTab(t.id)}
                        className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px whitespace-nowrap ${tab === t.id ? "border-green-600 text-green-700" : "border-transparent text-gray-500 hover:text-gray-700"}`}>
                        {t.label}
                    </button>
                ))}
            </div>

            {loading && !setup && <p className="text-sm text-gray-500">Loading...</p>}
            {setup && tab === "templates" && <TemplatesTab setup={setup} run={run} busy={busy} reload={reload} />}
            {setup && tab === "adjustments" && <AdjustmentsTab setup={setup} run={run} busy={busy} dispatch={dispatch} />}
            {setup && tab === "components" && <ComponentsTab setup={setup} run={run} busy={busy} reload={reload} coaOptions={coaOptions} />}
            {setup && tab === "settings" && <SettingsTab setup={setup} run={run} busy={busy} reload={reload} />}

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

// ─── Golden Rank / Position templates ─────────────────────────────────────────
const TemplatesTab = ({ setup, run, busy, reload }) => {
    const [rankFilter, setRankFilter] = useState(null);
    const [posFilter, setPosFilter] = useState(null);
    const [edit, setEdit] = useState(null);
    const [del, setDel] = useState(null);
    const [copy, setCopy] = useState(null);   // { from, preview }

    const rankOptions = setup.GoldenRanks.map((r) => ({ value: r.Id, label: `${r.Label}${r.Extra ? ` (₱${num(r.Extra)})` : ""}` }));
    const posOptions = setup.Positions.map((p) => ({ value: p.Id, label: p.Label }));
    const compOptions = setup.Components.filter((c) => !c.IsSystem && c.ActiveStatus === "Y").map((c) => ({ value: c.ComponentId, label: `${c.Name} (${c.ComponentType}, ${calcLabel(c.CalcType)})`, comp: c }));
    const rows = setup.TemplateLines.filter((t) => (!rankFilter || t.GoldenRankChildId === rankFilter.value) && (!posFilter || t.PosChildId === posFilter.value));
    const otherYears = setup.Calendars.filter((c) => c.Id !== setup.CalendarId);

    const openNew = () => setEdit({ TemplateLineId: 0, rank: rankFilter, pos: posFilter, comp: null, Rate: "", Quantity: "", PerCutoff: true, Remarks: "" });
    const openEdit = (t) => setEdit({
        TemplateLineId: t.TemplateLineId,
        rank: t.GoldenRankChildId ? rankOptions.find((o) => o.value === t.GoldenRankChildId) || { value: t.GoldenRankChildId, label: t.GoldenRankName } : null,
        pos: t.PosChildId ? posOptions.find((o) => o.value === t.PosChildId) || { value: t.PosChildId, label: t.PositionName } : null,
        comp: compOptions.find((o) => o.value === t.ComponentId) || null,
        Rate: t.Rate ?? "", Quantity: t.Quantity ?? "", PerCutoff: t.PerCutoff, Remarks: t.Remarks || "",
    });
    const save = async () => {
        const res = await run(fetchSavePayTemplateLine({
            TemplateLineId: edit.TemplateLineId, CalendarId: setup.CalendarId, GoldenRankChildId: edit.rank?.value ?? null, PosChildId: edit.pos?.value ?? null,
            ComponentId: edit.comp?.value, Rate: toNum(edit.Rate), Quantity: toNum(edit.Quantity), PerCutoff: edit.PerCutoff, Remarks: edit.Remarks,
        }), "Template saved");
        if (res.ok) { setEdit(null); reload(); }
    };
    const previewCopy = async (fromId) => {
        const res = await run(fetchCopyPayrollYear({ FromCalendarId: fromId, ToCalendarId: setup.CalendarId, Apply: false }), null);
        setCopy({ from: fromId, preview: res.ok ? res.data : null, error: res.ok ? null : res.message });
    };
    const applyCopy = async () => {
        const res = await run(fetchCopyPayrollYear({ FromCalendarId: copy.from, ToCalendarId: setup.CalendarId, Apply: true }), "Copied");
        if (res.ok) { setCopy(null); reload(); }
    };
    const editComp = edit?.comp?.comp;

    return (
        <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                <div><label className={labelCls}>Golden Rank</label><SearchableSelect options={rankOptions} value={rankFilter} onChange={setRankFilter} placeholder="All ranks" isClearable /></div>
                <div><label className={labelCls}>Position</label><SearchableSelect options={posOptions} value={posFilter} onChange={setPosFilter} placeholder="All positions" isClearable /></div>
                <div className="md:col-span-2 flex flex-wrap gap-2 justify-end">
                    <button className={btnGray} disabled={busy || otherYears.length === 0} onClick={() => setCopy({ from: otherYears[0]?.Id, preview: null })}><Copy size={16} /> Copy from Previous School Year</button>
                    <button className={btnBlue} disabled={busy} onClick={openNew}><Plus size={16} /> Add Component</button>
                </div>
            </div>
            <p className="text-xs text-gray-500">
                A line can target a Golden Rank, a Position, or both. For each component the most specific line wins: Rank + Position, then Rank, then Position.
                Basic Pay is not listed here: it is the Golden Rank salary.
            </p>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50"><tr>
                        <th className={thCls}>Golden Rank</th><th className={thCls}>Position</th><th className={thCls}>Component</th><th className={thCls}>Calculation</th>
                        <th className={`${thCls} text-right`}>Rate</th><th className={`${thCls} text-right`}>Qty</th><th className={thCls}>Per</th><th className={thCls}>Remarks</th><th className={thCls}></th>
                    </tr></thead>
                    <tbody className="divide-y divide-gray-100">
                        {rows.length === 0 && <tr><td colSpan={9} className="px-3 py-8 text-center text-sm text-gray-500">No template lines for this school year{rankFilter || posFilter ? " and filter" : ""}.</td></tr>}
                        {rows.map((t) => (
                            <tr key={t.TemplateLineId}>
                                <td className={tdCls}>{t.GoldenRankName || <span className="text-gray-400">Any rank</span>}</td>
                                <td className={tdCls}>{t.PositionName || <span className="text-gray-400">Any position</span>}</td>
                                <td className={tdCls}><p className="font-semibold">{t.ComponentName}</p><Badge cls={typeCls(t.ComponentType)}>{t.ComponentType}</Badge></td>
                                <td className={tdCls}>{calcLabel(t.CalcType)}</td>
                                <td className={`${tdCls} text-right`}>{t.Rate == null ? <span className="text-gray-400">school-year rate</span> : num(t.Rate)}</td>
                                <td className={`${tdCls} text-right`}>{num(t.Quantity)}</td>
                                <td className={tdCls}>{t.PerCutoff ? "cutoff" : "month"}</td>
                                <td className={`${tdCls} text-xs`}>{t.Remarks}</td>
                                <td className={tdCls}>
                                    <div className="flex gap-2">
                                        <button className="text-blue-700" title="Edit" onClick={() => openEdit(t)}><Pencil size={15} /></button>
                                        <button className="text-red-600" title="Remove" onClick={() => setDel(t)}><Trash2 size={15} /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {edit && (
                <ModalComponent
                    isOpen onClose={() => setEdit(null)} size="w-full max-w-2xl"
                    title={`${edit.TemplateLineId ? "Edit" : "Add"} Template Line · ${setup.SchoolYear}`}
                    body={
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left">
                            <div><label className={labelCls}>Golden Rank</label><SearchableSelect options={rankOptions} value={edit.rank} onChange={(o) => setEdit({ ...edit, rank: o })} placeholder="Any rank" isClearable /></div>
                            <div><label className={labelCls}>Position</label><SearchableSelect options={posOptions} value={edit.pos} onChange={(o) => setEdit({ ...edit, pos: o })} placeholder="Any position" isClearable /></div>
                            <div className="md:col-span-2"><label className={labelCls}>Pay component</label><SearchableSelect options={compOptions} value={edit.comp} onChange={(o) => setEdit({ ...edit, comp: o })} placeholder="Select an allowance or deduction" /></div>
                            <div>
                                <label className={labelCls}>{editComp?.CalcType === "PercentOfBasic" ? "Percent of basic pay" : editComp?.CalcType === "Daily" ? "Rate per day (blank = employee's daily rate)" : editComp?.CalcType === "Hourly" ? "Rate per hour (blank = employee's hourly rate)" : "Amount"}</label>
                                <input type="number" min="0" step="0.01" className={inputCls} value={edit.Rate} onChange={(e) => setEdit({ ...edit, Rate: e.target.value })} placeholder={editComp?.YearRate != null ? `school-year rate ${num(editComp.YearRate)}` : ""} />
                            </div>
                            {(editComp?.CalcType === "Daily" || editComp?.CalcType === "Hourly") ? (
                                <div><label className={labelCls}>Default {editComp.CalcType === "Daily" ? "days" : "hours"} per cutoff</label><input type="number" min="0" step="0.25" className={inputCls} value={edit.Quantity} onChange={(e) => setEdit({ ...edit, Quantity: e.target.value })} /></div>
                            ) : (
                                <div>
                                    <label className={labelCls}>Amount is per</label>
                                    <select className={inputCls} value={edit.PerCutoff ? "1" : "0"} onChange={(e) => setEdit({ ...edit, PerCutoff: e.target.value === "1" })} disabled={editComp?.CalcType === "PercentOfBasic"}>
                                        <option value="1">Cutoff</option><option value="0">Month (split by cutoffs)</option>
                                    </select>
                                </div>
                            )}
                            <div className="md:col-span-2"><label className={labelCls}>Remarks</label><input className={inputCls} maxLength={300} value={edit.Remarks} onChange={(e) => setEdit({ ...edit, Remarks: e.target.value })} /></div>
                        </div>
                    }
                    buttons={[
                        { label: "Cancel", type: "red", onClick: () => setEdit(null) },
                        { label: busy ? "Saving..." : "Save", type: "green", disabled: busy || !edit.comp || (!edit.rank && !edit.pos), onClick: () => !busy && save() },
                    ]}
                />
            )}

            <ModalComponent
                isOpen={!!del} onClose={() => setDel(null)} title="Remove Template Line"
                body={<p className="text-sm text-gray-700">Remove {del?.ComponentName} from {del?.GoldenRankName || "any rank"} / {del?.PositionName || "any position"}? Payslips already saved keep their lines.</p>}
                buttons={[
                    { label: "Cancel", type: "red", onClick: () => setDel(null) },
                    { label: busy ? "Please wait..." : "Remove", type: "green", disabled: busy, onClick: async () => { if (busy) return; const res = await run(fetchDeletePayTemplateLine(del.TemplateLineId), "Removed"); if (res.ok) { setDel(null); reload(); } } },
                ]}
            />

            {copy && (
                <ModalComponent
                    isOpen onClose={() => setCopy(null)} size="w-full max-w-lg" title={`Copy into ${setup.SchoolYear}`}
                    body={
                        <div className="space-y-3 text-left">
                            <div>
                                <label className={labelCls}>Copy from school year</label>
                                <select className={inputCls} value={copy.from || ""} onChange={(e) => setCopy({ from: Number(e.target.value), preview: null })}>
                                    {otherYears.map((c) => <option key={c.Id} value={c.Id}>{c.Label}</option>)}
                                </select>
                            </div>
                            <p className="text-xs text-gray-500">Copies template lines, school-year component rates and payroll settings that {setup.SchoolYear} doesn't have yet. Existing lines are kept.</p>
                            {copy.preview && <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">{copy.preview.Message}</div>}
                            {copy.error && <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">{copy.error}</div>}
                        </div>
                    }
                    buttons={[
                        { label: "Cancel", type: "red", onClick: () => setCopy(null) },
                        copy.preview
                            ? { label: busy ? "Copying..." : "Copy Now", type: "green", disabled: busy || (copy.preview.TemplateLines + copy.preview.Rates + copy.preview.Settings === 0), onClick: () => !busy && applyCopy() }
                            : { label: busy ? "Checking..." : "Preview", type: "blue", disabled: busy || !copy.from, onClick: () => !busy && previewCopy(copy.from) },
                    ]}
                />
            )}
        </div>
    );
};

// ─── Employee adjustments ─────────────────────────────────────────────────────
const AdjustmentsTab = ({ setup, run, busy, dispatch }) => {
    const periodsState = useSelector((s) => s.hr?.payrollPeriodsState);
    const [search, setSearch] = useState("");
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [edit, setEdit] = useState(null);
    const [del, setDel] = useState(null);
    const [empSearch, setEmpSearch] = useState("");
    const [empOptions, setEmpOptions] = useState([]);

    const load = useCallback(async () => {
        setLoading(true);
        const res = await dispatch(fetchEmployeePayAdjustments({ calendarId: setup.CalendarId, search }));
        setLoading(false);
        if (res.ok) setRows(res.data || []);
    }, [dispatch, setup.CalendarId, search]);
    useEffect(() => { load(); }, [load]);

    const findEmployees = async () => {
        const res = await dispatch(fetchPayrollEmployeeOptions(empSearch));
        if (res.ok) setEmpOptions((res.data || []).map((e) => ({ value: e.Id, label: `${e.Label}${e.Extra ? ` (${e.Extra})` : ""}` })));
    };
    const compOptions = setup.Components.filter((c) => !c.IsSystem && c.ActiveStatus === "Y").map((c) => ({ value: c.ComponentId, label: `${c.Name} (${c.ComponentType}, ${calcLabel(c.CalcType)})`, comp: c }));
    const periods = useMemo(() => (Array.isArray(periodsState?.data) ? periodsState.data : []).filter((p) => p.CalendarId == null || p.CalendarId === setup.CalendarId), [periodsState, setup.CalendarId]);

    const openNew = () => { setEmpOptions([]); setEmpSearch(""); setEdit({ AdjustmentId: 0, emp: null, comp: null, Mode: "Recurring", PeriodId: "", EffectiveFrom: "", EffectiveTo: "", Quantity: "", Rate: "", Amount: "", Remarks: "" }); };
    const openEdit = (a) => {
        setEmpOptions([]);
        setEdit({
            AdjustmentId: a.AdjustmentId, emp: { value: a.EmployeeId, label: `${a.EmployeeName} (${a.EmployeeNumber || ""})` },
            comp: compOptions.find((o) => o.value === a.ComponentId) || null, Mode: a.Mode, PeriodId: a.PeriodId || "",
            EffectiveFrom: iso(a.EffectiveFrom), EffectiveTo: iso(a.EffectiveTo), Quantity: a.Quantity ?? "", Rate: a.Rate ?? "", Amount: a.Amount ?? "", Remarks: a.Remarks || "",
        });
    };
    const save = async () => {
        const res = await run(fetchSaveEmployeePayAdjustment({
            AdjustmentId: edit.AdjustmentId, EmployeeId: edit.emp?.value, ComponentId: edit.comp?.value, CalendarId: setup.CalendarId, Mode: edit.Mode,
            PeriodId: edit.Mode === "OneTime" ? toNum(edit.PeriodId) : null,
            EffectiveFrom: edit.Mode === "OneTime" ? null : edit.EffectiveFrom || null, EffectiveTo: edit.Mode === "OneTime" ? null : edit.EffectiveTo || null,
            Quantity: toNum(edit.Quantity), Rate: toNum(edit.Rate), Amount: toNum(edit.Amount), Remarks: edit.Remarks,
        }), "Adjustment saved");
        if (res.ok) { setEdit(null); load(); }
    };
    const editComp = edit?.comp?.comp;
    const perUnit = editComp?.CalcType === "Daily" || editComp?.CalcType === "Hourly";

    return (
        <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col md:flex-row gap-3 md:items-end">
                <div className="flex-1"><label className={labelCls}>Search</label><input className={inputCls} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Employee name or number, component" /></div>
                <button className={btnGray} onClick={load} disabled={loading}><RefreshCw size={16} /> Refresh</button>
                <button className={btnBlue} onClick={openNew} disabled={busy}><Plus size={16} /> Add Adjustment</button>
            </div>
            <p className="text-xs text-gray-500">Teaching overload, special allowances, cash advances and other employee items of {setup.SchoolYear}. Only entries whose dates (or one-time cutoff) match the payroll cutoff are applied.</p>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50"><tr>
                        <th className={thCls}>Employee</th><th className={thCls}>Component</th><th className={thCls}>Type</th><th className={thCls}>Applies</th>
                        <th className={`${thCls} text-right`}>Qty</th><th className={`${thCls} text-right`}>Rate</th><th className={`${thCls} text-right`}>Amount</th><th className={thCls}>Remarks</th><th className={thCls}></th>
                    </tr></thead>
                    <tbody className="divide-y divide-gray-100">
                        {loading && <tr><td colSpan={9} className="px-3 py-8 text-center text-sm text-gray-500">Loading...</td></tr>}
                        {!loading && rows.length === 0 && <tr><td colSpan={9} className="px-3 py-8 text-center text-sm text-gray-500">No employee adjustments for this school year.</td></tr>}
                        {!loading && rows.map((a) => (
                            <tr key={a.AdjustmentId}>
                                <td className={tdCls}><p className="font-semibold">{a.EmployeeName}</p><p className="text-xs text-gray-500">{a.EmployeeNumber}</p></td>
                                <td className={tdCls}><p>{a.ComponentName}</p><Badge cls={typeCls(a.ComponentType)}>{a.ComponentType}</Badge></td>
                                <td className={tdCls}>{a.Mode === "OneTime" ? "One-time" : a.Mode}</td>
                                <td className={`${tdCls} text-xs`}>{a.Mode === "OneTime" ? a.PeriodName : `${iso(a.EffectiveFrom) || "start"} → ${iso(a.EffectiveTo) || "end"} of school year`}</td>
                                <td className={`${tdCls} text-right`}>{num(a.Quantity)}</td>
                                <td className={`${tdCls} text-right`}>{num(a.Rate)}</td>
                                <td className={`${tdCls} text-right`}>{num(a.Amount)}</td>
                                <td className={`${tdCls} text-xs`}>{a.Remarks}</td>
                                <td className={tdCls}>
                                    <div className="flex gap-2">
                                        <button className="text-blue-700" title="Edit" onClick={() => openEdit(a)}><Pencil size={15} /></button>
                                        <button className="text-red-600" title="Remove" onClick={() => setDel(a)}><Trash2 size={15} /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {edit && (
                <ModalComponent
                    isOpen onClose={() => setEdit(null)} size="w-full max-w-2xl"
                    title={`${edit.AdjustmentId ? "Edit" : "Add"} Employee Adjustment · ${setup.SchoolYear}`}
                    body={
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left">
                            {!edit.AdjustmentId && (
                                <div className="md:col-span-2 flex gap-2 items-end">
                                    <div className="flex-1"><label className={labelCls}>Find employee</label><input className={inputCls} value={empSearch} onChange={(e) => setEmpSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") findEmployees(); }} placeholder="Name or employee number" /></div>
                                    <button className={btnGray} onClick={findEmployees}><Search size={16} /> Find</button>
                                </div>
                            )}
                            <div className="md:col-span-2"><label className={labelCls}>Employee</label><SearchableSelect options={empOptions} value={edit.emp} onChange={(o) => setEdit({ ...edit, emp: o })} placeholder="Search first, then pick" isDisabled={!!edit.AdjustmentId} /></div>
                            <div className="md:col-span-2"><label className={labelCls}>Pay component</label><SearchableSelect options={compOptions} value={edit.comp} onChange={(o) => setEdit({ ...edit, comp: o })} placeholder="e.g. Teaching Overload, Cash Advance" /></div>
                            <div className="md:col-span-2">
                                <label className={labelCls}>Type</label>
                                <select className={inputCls} value={edit.Mode} onChange={(e) => setEdit({ ...edit, Mode: e.target.value })}>
                                    {MODES.map((m) => <option key={m.v} value={m.v}>{m.l}</option>)}
                                </select>
                            </div>
                            {edit.Mode === "OneTime" ? (
                                <div className="md:col-span-2">
                                    <label className={labelCls}>Payroll cutoff</label>
                                    <select className={inputCls} value={edit.PeriodId} onChange={(e) => setEdit({ ...edit, PeriodId: e.target.value })}>
                                        <option value="">-- Select cutoff --</option>
                                        {periods.map((p) => <option key={p.PeriodId} value={p.PeriodId}>{p.PeriodName}{p.StartDate ? ` (${iso(p.StartDate)} to ${iso(p.EndDate)})` : ""}</option>)}
                                    </select>
                                </div>
                            ) : (
                                <>
                                    <div><label className={labelCls}>Effective from (blank = start of school year)</label><input type="date" className={inputCls} value={edit.EffectiveFrom} onChange={(e) => setEdit({ ...edit, EffectiveFrom: e.target.value })} /></div>
                                    <div><label className={labelCls}>Effective to (blank = no end)</label><input type="date" className={inputCls} value={edit.EffectiveTo} min={edit.EffectiveFrom || undefined} onChange={(e) => setEdit({ ...edit, EffectiveTo: e.target.value })} /></div>
                                </>
                            )}
                            {perUnit && (
                                <>
                                    <div><label className={labelCls}>{editComp.CalcType === "Daily" ? "Days" : "Hours"} per cutoff</label><input type="number" min="0" step="0.25" className={inputCls} value={edit.Quantity} onChange={(e) => setEdit({ ...edit, Quantity: e.target.value })} /></div>
                                    <div><label className={labelCls}>Rate (blank = employee's {editComp.CalcType === "Daily" ? "daily" : "hourly"} rate)</label><input type="number" min="0" step="0.01" className={inputCls} value={edit.Rate} onChange={(e) => setEdit({ ...edit, Rate: e.target.value })} /></div>
                                </>
                            )}
                            {editComp?.CalcType === "PercentOfBasic" && (
                                <div><label className={labelCls}>Percent of basic pay</label><input type="number" min="0" max="100" step="0.01" className={inputCls} value={edit.Rate} onChange={(e) => setEdit({ ...edit, Rate: e.target.value })} /></div>
                            )}
                            <div>
                                <label className={labelCls}>{perUnit || editComp?.CalcType === "PercentOfBasic" ? "Or fixed amount per cutoff" : "Amount per cutoff"}</label>
                                <input type="number" min="0" step="0.01" className={inputCls} value={edit.Amount} onChange={(e) => setEdit({ ...edit, Amount: e.target.value })} />
                            </div>
                            <div className="md:col-span-2"><label className={labelCls}>Remarks</label><input className={inputCls} maxLength={300} value={edit.Remarks} onChange={(e) => setEdit({ ...edit, Remarks: e.target.value })} /></div>
                        </div>
                    }
                    buttons={[
                        { label: "Cancel", type: "red", onClick: () => setEdit(null) },
                        { label: busy ? "Saving..." : "Save", type: "green", disabled: busy || !edit.emp || !edit.comp || (edit.Mode === "OneTime" && !edit.PeriodId), onClick: () => !busy && save() },
                    ]}
                />
            )}

            <ModalComponent
                isOpen={!!del} onClose={() => setDel(null)} title="Remove Adjustment"
                body={<p className="text-sm text-gray-700">Remove {del?.ComponentName} of {del?.EmployeeName}? Payslips already saved keep their lines.</p>}
                buttons={[
                    { label: "Cancel", type: "red", onClick: () => setDel(null) },
                    { label: busy ? "Please wait..." : "Remove", type: "green", disabled: busy, onClick: async () => { if (busy) return; const res = await run(fetchDeleteEmployeePayAdjustment(del.AdjustmentId), "Removed"); if (res.ok) { setDel(null); load(); } } },
                ]}
            />
        </div>
    );
};

// ─── Pay components (master) and school-year rates ───────────────────────────
const ComponentsTab = ({ setup, run, busy, reload, coaOptions }) => {
    const [edit, setEdit] = useState(null);
    const [rateEdit, setRateEdit] = useState(null);
    const openNew = () => setEdit({ ComponentId: 0, ComponentCode: "", Name: "", ComponentType: "Earning", CalcType: "Fixed", IsTaxable: true, coa: null, SortOrder: 100, ActiveStatus: "Y", IsSystem: false });
    const openEdit = (c) => setEdit({ ...c, coa: c.CoaChildId ? coaOptions.find((o) => o.value === c.CoaChildId) || { value: c.CoaChildId, label: c.CoaLabel } : null });
    const save = async () => {
        const res = await run(fetchSavePayComponent({
            ComponentId: edit.ComponentId, ComponentCode: edit.ComponentCode, Name: edit.Name, ComponentType: edit.ComponentType, CalcType: edit.CalcType,
            IsTaxable: edit.IsTaxable, CoaChildId: edit.coa?.value ?? null, SortOrder: Number(edit.SortOrder || 100), ActiveStatus: edit.ActiveStatus,
        }), "Component saved");
        if (res.ok) { setEdit(null); reload(); }
    };
    const saveRate = async () => {
        const res = await run(fetchSavePayComponentRate({ CalendarId: setup.CalendarId, ComponentId: rateEdit.ComponentId, DefaultRate: toNum(rateEdit.value) }), "Rate saved");
        if (res.ok) { setRateEdit(null); reload(); }
    };
    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <p className="text-xs text-gray-500">Built-in components (Basic Pay, attendance, SSS, PhilHealth, Pag-IBIG, tax, loans, employer shares) are computed by the system. You can set their GL account. For deductions, "Pre-tax" means it is taken off before withholding tax.</p>
                <button className={btnBlue} onClick={openNew} disabled={busy}><Plus size={16} /> New Component</button>
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50"><tr>
                        <th className={thCls}>Code</th><th className={thCls}>Name</th><th className={thCls}>Type</th><th className={thCls}>Calculation</th><th className={thCls}>Taxable / Pre-tax</th>
                        <th className={thCls}>GL Account</th><th className={`${thCls} text-right`}>{setup.SchoolYear} rate</th><th className={thCls}>Status</th><th className={thCls}></th>
                    </tr></thead>
                    <tbody className="divide-y divide-gray-100">
                        {setup.Components.map((c) => (
                            <tr key={c.ComponentId} className={c.ActiveStatus !== "Y" ? "opacity-50" : ""}>
                                <td className={`${tdCls} font-mono text-xs`}>{c.ComponentCode}</td>
                                <td className={tdCls}>{c.Name}{c.IsSystem && <span className="ml-2 text-[10px] text-gray-500 uppercase">built-in</span>}</td>
                                <td className={tdCls}><Badge cls={typeCls(c.ComponentType)}>{c.ComponentType}</Badge></td>
                                <td className={tdCls}>{c.IsSystem ? "System" : calcLabel(c.CalcType)}</td>
                                <td className={tdCls}>{c.IsTaxable ? "Yes" : "No"}</td>
                                <td className={`${tdCls} text-xs`}>{c.CoaLabel || <span className="text-gray-400">Payroll default</span>}</td>
                                <td className={`${tdCls} text-right`}>
                                    {c.IsSystem ? "—" : (
                                        <button className="text-blue-700 hover:underline" onClick={() => setRateEdit({ ComponentId: c.ComponentId, Name: c.Name, CalcType: c.CalcType, value: c.YearRate ?? "" })}>
                                            {c.YearRate == null ? "set" : num(c.YearRate)}
                                        </button>
                                    )}
                                </td>
                                <td className={tdCls}>{c.ActiveStatus === "Y" ? "Active" : "Inactive"}</td>
                                <td className={tdCls}><button className="text-blue-700" title="Edit" onClick={() => openEdit(c)}><Pencil size={15} /></button></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {edit && (
                <ModalComponent
                    isOpen onClose={() => setEdit(null)} size="w-full max-w-2xl" title={edit.ComponentId ? `Edit ${edit.Name}` : "New Pay Component"}
                    body={
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left">
                            <div><label className={labelCls}>Code</label><input className={`${inputCls} font-mono`} maxLength={30} value={edit.ComponentCode} disabled={edit.IsSystem} onChange={(e) => setEdit({ ...edit, ComponentCode: e.target.value.toUpperCase() })} placeholder="RICE_ALLOW" /></div>
                            <div><label className={labelCls}>Name</label><input className={inputCls} maxLength={100} value={edit.Name} onChange={(e) => setEdit({ ...edit, Name: e.target.value })} /></div>
                            <div>
                                <label className={labelCls}>Type</label>
                                <select className={inputCls} value={edit.ComponentType} disabled={edit.IsSystem} onChange={(e) => setEdit({ ...edit, ComponentType: e.target.value })}>
                                    {TYPES.map((t) => <option key={t} value={t}>{t === "EmployerShare" ? "Employer share (cost, not deducted)" : t}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className={labelCls}>Calculation</label>
                                <select className={inputCls} value={edit.CalcType} disabled={edit.IsSystem} onChange={(e) => setEdit({ ...edit, CalcType: e.target.value })}>
                                    {(edit.IsSystem ? [{ v: "System", l: "System" }] : CALCS).map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
                                </select>
                            </div>
                            <div className="md:col-span-2"><label className={labelCls}>GL account (blank = the payroll default account in Accounting Settings)</label><SearchableSelect options={coaOptions} value={edit.coa} onChange={(o) => setEdit({ ...edit, coa: o })} placeholder="Payroll default" isClearable /></div>
                            <div><label className={labelCls}>Sort order</label><input type="number" className={inputCls} value={edit.SortOrder} onChange={(e) => setEdit({ ...edit, SortOrder: e.target.value })} /></div>
                            <div>
                                <label className={labelCls}>Status</label>
                                <select className={inputCls} value={edit.ActiveStatus} disabled={edit.IsSystem} onChange={(e) => setEdit({ ...edit, ActiveStatus: e.target.value })}>
                                    <option value="Y">Active</option><option value="N">Inactive</option>
                                </select>
                            </div>
                            {!edit.IsSystem && edit.ComponentType !== "EmployerShare" && (
                                <label className="md:col-span-2 flex items-center gap-2 text-sm text-gray-700">
                                    <input type="checkbox" checked={edit.IsTaxable} onChange={(e) => setEdit({ ...edit, IsTaxable: e.target.checked })} />
                                    {edit.ComponentType === "Earning" ? "Taxable earning" : "Pre-tax deduction (taken off before withholding tax)"}
                                </label>
                            )}
                        </div>
                    }
                    buttons={[
                        { label: "Cancel", type: "red", onClick: () => setEdit(null) },
                        { label: busy ? "Saving..." : "Save", type: "green", disabled: busy || !edit.Name.trim() || (!edit.IsSystem && !edit.ComponentCode.trim()), onClick: () => !busy && save() },
                    ]}
                />
            )}
            {rateEdit && (
                <ModalComponent
                    isOpen onClose={() => setRateEdit(null)} size="w-full max-w-md" title={`${rateEdit.Name} · ${setup.SchoolYear}`}
                    body={
                        <div className="space-y-2 text-left">
                            <label className={labelCls}>{rateEdit.CalcType === "PercentOfBasic" ? "Default percent of basic pay" : rateEdit.CalcType === "Daily" ? "Default rate per day" : rateEdit.CalcType === "Hourly" ? "Default rate per hour" : "Default amount"} for this school year</label>
                            <input type="number" min="0" step="0.01" className={inputCls} value={rateEdit.value} onChange={(e) => setRateEdit({ ...rateEdit, value: e.target.value })} />
                            <p className="text-xs text-gray-500">Used when a template line or adjustment leaves the rate blank. Clear it to remove.</p>
                        </div>
                    }
                    buttons={[
                        { label: "Cancel", type: "red", onClick: () => setRateEdit(null) },
                        { label: busy ? "Saving..." : "Save", type: "green", disabled: busy, onClick: () => !busy && saveRate() },
                    ]}
                />
            )}
        </div>
    );
};

// ─── School-year payroll settings ─────────────────────────────────────────────
const SettingsTab = ({ setup, run, busy, reload }) => {
    const initial = useMemo(() => Object.fromEntries(setup.Settings.map((s) => [s.SettingKey, s.SettingKey === "STATUTORY_SPLIT" ? (s.SettingText || "HALF") : (s.SettingValue ?? "")])), [setup]);
    const [values, setValues] = useState(initial);
    useEffect(() => setValues(initial), [initial]);
    const save = async () => {
        const res = await run(fetchSavePayrollSettings({
            CalendarId: setup.CalendarId,
            Settings: SETTINGS.map((s) => (s.key === "STATUTORY_SPLIT" ? { SettingKey: s.key, SettingText: values[s.key] } : { SettingKey: s.key, SettingValue: toNum(values[s.key]) })),
        }), "Settings saved");
        if (res.ok) reload();
    };
    return (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4 max-w-3xl">
            <p className="text-sm text-gray-600">Rates for {setup.SchoolYear}. Payroll cutoffs of this school year use these numbers; approved payslips keep the numbers they were computed with.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SETTINGS.map((s) => (
                    <div key={s.key}>
                        <label className={labelCls}>{s.label}</label>
                        {s.select ? (
                            <select className={inputCls} value={values[s.key] ?? ""} onChange={(e) => setValues({ ...values, [s.key]: e.target.value })}>
                                <option value="">-- select --</option>
                                {s.select.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
                            </select>
                        ) : s.text ? (
                            <select className={inputCls} value={values[s.key] ?? "HALF"} onChange={(e) => setValues({ ...values, [s.key]: e.target.value })}>
                                {s.text.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
                            </select>
                        ) : (
                            <input type="number" min="0" step="0.5" className={inputCls} value={values[s.key] ?? ""} onChange={(e) => setValues({ ...values, [s.key]: e.target.value })} />
                        )}
                        <p className="text-[11px] text-gray-500 mt-1">{s.hint}</p>
                    </div>
                ))}
            </div>
            <div className="flex justify-end"><button className={btnGreen} disabled={busy} onClick={save}>{busy ? "Saving..." : "Save Settings"}</button></div>
        </div>
    );
};

export default PayrollSetup;
