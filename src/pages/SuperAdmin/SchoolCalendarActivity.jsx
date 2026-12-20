import { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import DataTable from "react-data-table-component";
import { AlertTriangle, Archive, CalendarDays, CheckCircle2, Eye, Lock, Pencil, Plus, RefreshCw, Search } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import {
    fetchSchoolCalendarActivityTypes, fetchSchoolCalendarActivityType, fetchCreateSchoolCalendarActivityType,
    fetchUpdateSchoolCalendarActivityType, fetchArchiveSchoolCalendarActivityType,
} from "../../states/SruState/Action";

const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent";
const labelCls = "block text-xs font-semibold text-gray-700 mb-1";
const day = (d) => (d ? new Date(d).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : "—");
const Badge = ({ cls, children }) => <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>{children}</span>;

const tableStyles = {
    headRow: { style: { backgroundColor: "#059669", color: "#fff", fontSize: "11px", fontWeight: 700, textTransform: "uppercase", minHeight: "46px" } },
    headCells: { style: { paddingLeft: "16px", paddingRight: "16px" } },
    rows: { style: { minHeight: "52px", "&:hover": { backgroundColor: "#f0fdf4" } } },
    cells: { style: { paddingLeft: "16px", paddingRight: "16px", fontSize: "13px" } },
};

// Super Admin: School Calendar activities. Active ones appear in the SRU School Calendar dropdown; drafts do not.
const SchoolCalendarActivity = () => {
    const dispatch = useDispatch();
    const [tab, setTab] = useState("active");
    const [rows, setRows] = useState([]);
    const [total, setTotal] = useState(0);
    const [counts, setCounts] = useState({ active: 0, draft: 0 });
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState(null);           // create / edit
    const [view, setView] = useState(null);           // detail
    const [archive, setArchive] = useState(null);     // row to archive
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState(null);

    useEffect(() => { document.title = "School Calendar Activities | Super Admin"; }, []);

    const load = useCallback(async () => {
        setLoading(true);
        const res = await fetchSchoolCalendarActivityTypes(tab, query, page, pageSize);
        setLoading(false);
        if (!res.ok) { setNotice({ type: "warning", title: "Unable to load", message: res.message }); return; }
        setRows(res.data?.Data || []);
        setTotal(res.data?.TotalRecords || 0);
        setCounts({ active: res.data?.ActiveCount || 0, draft: res.data?.DraftCount || 0 });
    }, [tab, query, page, pageSize]);
    useEffect(() => { load(); }, [load]);

    const openView = async (row) => {
        setView({ loading: true, row });
        const res = await fetchSchoolCalendarActivityType(row.ActId);
        if (res.ok) setView({ row: res.data });
        else { setView(null); setNotice({ type: "warning", title: "Unable to load", message: res.message }); }
    };

    const doArchive = async () => {
        const row = archive;
        setArchive(null);
        if (busy) return;
        setBusy(true);
        const res = await dispatch(fetchArchiveSchoolCalendarActivityType(row.ActId));
        setBusy(false);
        setNotice(res.ok ? { type: "success", title: "Activity archived", message: res.message } : { type: "warning", title: "Unable to archive", message: res.message });
        if (res.ok) load();
    };

    const columns = [
        {
            name: "Activity", selector: (r) => r.ActivityName, sortable: true, grow: 2, wrap: true,
            cell: (r) => (
                <div className="py-1">
                    <p className="font-semibold text-gray-900 flex items-center gap-1">{r.ActivityName}{r.IsSystem && <Lock size={12} className="text-gray-400" title="Used by the system" />}</p>
                    {r.IsSystem && <p className="text-xs text-gray-400">Used by the system</p>}
                </div>
            ),
        },
        { name: "Remarks", selector: (r) => r.Remarks || "", grow: 2, wrap: true, cell: (r) => r.Remarks || <span className="text-gray-400">—</span> },
        { name: "Scheduled", selector: (r) => r.ScheduledCount, sortable: true, width: "120px", center: true, cell: (r) => (r.ScheduledCount > 0 ? `${r.ScheduledCount}×` : "—") },
        { name: "Status", width: "110px", cell: (r) => <Badge cls={r.Status === "Active" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}>{r.Status}</Badge> },
        { name: "Created", selector: (r) => r.DateCreated, sortable: true, width: "170px", cell: (r) => <div className="text-xs"><p>{day(r.DateCreated)}</p><p className="text-gray-500">{r.CreatedBy || ""}</p></div> },
        {
            name: "Actions", width: "150px", right: true,
            cell: (r) => (
                <div className="flex items-center gap-3">
                    <button title="View" onClick={() => openView(r)} className="text-green-700 hover:text-green-900"><Eye size={18} /></button>
                    <button title="Edit" onClick={() => setForm({ ...r, name: r.ActivityName || "", remarks: r.Remarks || "", status: r.Status })} className="text-blue-600 hover:text-blue-800"><Pencil size={18} /></button>
                    <button title={r.IsSystem ? "System activities cannot be archived" : "Archive"} disabled={r.IsSystem} onClick={() => setArchive(r)}
                        className="text-red-500 hover:text-red-700 disabled:text-gray-300 disabled:cursor-not-allowed"><Archive size={18} /></button>
                </div>
            ),
        },
    ];

    return (
        <div className="flex-1 h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4"><Breadcrumb items={[{ label: "Dashboard", href: "/super-admin/dashboard" }, { label: "School Calendar Activities", href: "/super-admin/school-calendar-activities" }]} /></div>
            <h2 className="text-2xl font-bold text-green-500 text-center mb-4">School Calendar Activities</h2>
            <div className="bg-green-50 border border-green-400 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">
                <strong>Active</strong> activities appear in the Activity dropdown of the SRU School Calendar. <strong>Draft</strong> activities are saved but hidden until you activate them.
                Archived activities leave both lists; dates already on the calendar keep them.
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-6">
                <div className="px-4 pt-4 flex flex-wrap items-center gap-2 border-b border-gray-200">
                    {[["active", "Active", counts.active], ["draft", "Draft", counts.draft]].map(([v, label, n]) => (
                        <button key={v} onClick={() => { setTab(v); setPage(1); }}
                            className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px ${tab === v ? "border-green-600 text-green-700" : "border-transparent text-gray-500 hover:text-gray-700"}`}>
                            {label} <span className="ml-1 text-xs bg-gray-100 text-gray-600 rounded-full px-2 py-0.5">{n}</span>
                        </button>
                    ))}
                    <div className="ml-auto flex items-center gap-2 pb-2">
                        <div className="relative w-64"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
                            <input className={`${inputCls} pl-9 py-1.5`} placeholder="Search activity or remarks" value={search} onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); setQuery(search.trim()); } }} /></div>
                        <button onClick={load} className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></button>
                        <button onClick={() => setForm({ name: "", remarks: "", status: tab === "draft" ? "Draft" : "Active" })}
                            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700"><Plus size={16} /> Add Activity</button>
                    </div>
                </div>
                <DataTable
                    columns={columns}
                    data={rows}
                    customStyles={tableStyles}
                    progressPending={loading}
                    progressComponent={<div className="py-10 flex items-center gap-2 text-gray-500"><RefreshCw className="animate-spin text-green-600" size={20} /> Loading activities...</div>}
                    noDataComponent={<div className="py-10 text-center text-gray-400">{tab === "draft" ? "No draft activities" : "No active activities"}</div>}
                    pagination
                    paginationServer
                    paginationTotalRows={total}
                    paginationPerPage={pageSize}
                    paginationDefaultPage={page}
                    paginationRowsPerPageOptions={[10, 25, 50, 100]}
                    onChangePage={setPage}
                    onChangeRowsPerPage={(n) => { setPageSize(n); setPage(1); }}
                />
            </div>

            {form && (
                <ActivityFormModal
                    form={form} busy={busy}
                    onClose={() => setForm(null)}
                    onSave={async (body) => {
                        if (busy) return null;
                        setBusy(true);
                        const res = form.ActId
                            ? await dispatch(fetchUpdateSchoolCalendarActivityType(form.ActId, body))
                            : await dispatch(fetchCreateSchoolCalendarActivityType(body));
                        setBusy(false);
                        if (!res.ok) return res.message;
                        setForm(null);
                        setNotice({ type: "success", title: form.ActId ? "Activity updated" : "Activity added",
                            message: `"${res.data?.ActivityName}" is ${res.data?.Status === "Active" ? "active and can now be scheduled on the School Calendar" : "saved as a draft"}.` });
                        const nextTab = res.data?.Status === "Draft" ? "draft" : "active";
                        if (nextTab !== tab) { setTab(nextTab); setPage(1); } else load();
                        return null;
                    }}
                />
            )}

            <ModalComponent
                isOpen={!!view} onClose={() => setView(null)} title="Activity Details" size="w-full max-w-2xl" maxHeight="90vh"
                body={view?.loading ? <p className="text-sm text-gray-500 py-6">Loading...</p> : view && (
                    <div className="text-left text-sm space-y-4">
                        <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                            <div className="col-span-2"><p className="text-xs text-gray-500">Activity</p><p className="text-lg font-bold flex items-center gap-2">{view.row.ActivityName}
                                <Badge cls={view.row.Status === "Active" ? "bg-green-100 text-green-700" : view.row.Status === "Draft" ? "bg-yellow-100 text-yellow-700" : "bg-gray-200 text-gray-600"}>{view.row.Status}</Badge></p></div>
                            <div className="col-span-2"><p className="text-xs text-gray-500">Remarks</p><p className="font-medium">{view.row.Remarks || "—"}</p></div>
                            <div><p className="text-xs text-gray-500">Created</p><p className="font-medium">{day(view.row.DateCreated)}{view.row.CreatedBy ? ` · ${view.row.CreatedBy}` : ""}</p></div>
                            <div><p className="text-xs text-gray-500">Last modified</p><p className="font-medium">{day(view.row.DateModified)}{view.row.ModifiedBy ? ` · ${view.row.ModifiedBy}` : ""}</p></div>
                        </div>
                        {view.row.IsSystem && <p className="text-xs bg-gray-50 border border-gray-200 rounded-lg p-2 flex items-center gap-2"><Lock size={14} /> Used by the system (Pre-Sectioning, Grade Encoding or payroll vacation). It cannot be renamed or archived.</p>}
                        <div>
                            <p className="font-semibold mb-2 flex items-center gap-2"><CalendarDays size={16} className="text-green-700" /> On the School Calendar ({view.row.ScheduledCount})</p>
                            {view.row.Schedule?.length ? (
                                <table className="w-full text-xs border border-gray-200 rounded-lg overflow-hidden">
                                    <thead className="bg-gray-100 uppercase text-gray-600"><tr><th className="p-2 text-left">School year</th><th className="p-2 text-left">Term</th><th className="p-2 text-left">Campus</th><th className="p-2 text-left">Dates</th></tr></thead>
                                    <tbody>{view.row.Schedule.map((s, i) => (
                                        <tr key={i} className="border-t border-gray-100"><td className="p-2">{s.SchoolYear || "—"}</td><td className="p-2">{s.Term || "—"}</td><td className="p-2">{s.CampusName || "All"}</td><td className="p-2">{day(s.StartDate)} – {day(s.EndDate)}</td></tr>
                                    ))}</tbody>
                                </table>
                            ) : <p className="text-xs text-gray-400">Not scheduled yet.</p>}
                        </div>
                    </div>
                )}
                buttons={[{ label: "Close", type: "blue", onClick: () => setView(null) }]}
            />

            <ModalComponent
                isOpen={!!archive} onClose={() => setArchive(null)} title="Archive this activity?"
                body={<div className="flex flex-col items-center gap-3"><AlertTriangle size={44} className="text-yellow-500" />
                    <p className="text-sm text-gray-700">“{archive?.ActivityName}” will be removed from the Active and Draft lists and from the School Calendar dropdown.</p>
                    {archive?.ScheduledCount > 0 && <p className="text-xs text-gray-500">It is on the School Calendar {archive.ScheduledCount} time(s); those dates stay as they are.</p>}</div>}
                buttons={[{ label: "Cancel", type: "blue", onClick: () => setArchive(null) }, { label: busy ? "Archiving..." : "Archive", type: "red", onClick: doArchive }]}
            />

            <ModalComponent
                isOpen={!!notice} onClose={() => setNotice(null)} title={notice?.title || ""}
                body={<div className="flex flex-col items-center gap-3">
                    {notice?.type === "success" ? <CheckCircle2 size={44} className="text-green-600" /> : <AlertTriangle size={44} className="text-yellow-500" />}
                    <p className="text-sm text-gray-700">{notice?.message}</p></div>}
                buttons={[{ label: "OK", type: notice?.type === "success" ? "green" : "yellow", onClick: () => setNotice(null) }]}
            />
        </div>
    );
};

const ActivityFormModal = ({ form, busy, onClose, onSave }) => {
    const isEdit = !!form.ActId;
    const [name, setName] = useState(form.name);
    const [remarks, setRemarks] = useState(form.remarks);
    const [status, setStatus] = useState(form.status || "Active");
    const [error, setError] = useState("");
    const lockedName = isEdit && form.IsSystem;
    const lockedStatus = isEdit && (form.IsSystem && form.Status === "Active");
    const noDraft = isEdit && form.Status === "Active" && form.ScheduledCount > 0;

    const submit = async () => {
        if (!name.trim()) { setError("Activity name is required."); return; }
        const err = await onSave({ ActivityName: name.trim(), Remarks: remarks.trim(), Status: status });
        if (err) setError(err);
    };

    return (
        <ModalComponent
            isOpen onClose={onClose} title={isEdit ? "Edit Activity" : "Add School Calendar Activity"} size="w-full max-w-md"
            body={
                <div className="text-left text-sm space-y-3">
                    <div><label className={labelCls}>Activity name *</label>
                        <input autoFocus className={inputCls} maxLength={50} value={name} disabled={lockedName} placeholder="e.g. Foundation Day"
                            onChange={(e) => { setName(e.target.value); setError(""); }} onKeyDown={(e) => { if (e.key === "Enter") submit(); }} />
                        <div className="flex justify-between text-xs text-gray-400 mt-1"><span>{lockedName ? "System activity: the name cannot change." : ""}</span><span>{name.length}/50</span></div></div>
                    <div><label className={labelCls}>Remarks (optional)</label>
                        <input className={inputCls} maxLength={50} value={remarks} onChange={(e) => setRemarks(e.target.value)} /></div>
                    <div>
                        <label className={labelCls}>Status</label>
                        <div className="grid grid-cols-2 gap-2">
                            {[["Active", "Active", "Shown in the School Calendar dropdown"], ["Draft", "Draft", "Saved, but hidden for now"]].map(([v, l, hint]) => {
                                const disabled = (v === "Draft" && (lockedStatus || noDraft));
                                return (
                                    <button key={v} type="button" disabled={disabled} onClick={() => setStatus(v)}
                                        className={`p-2 rounded-lg border text-left ${status === v ? "border-green-600 bg-green-50" : "border-gray-300"} disabled:opacity-40 disabled:cursor-not-allowed`}>
                                        <p className="font-semibold text-sm">{l}</p><p className="text-xs text-gray-500">{hint}</p>
                                    </button>
                                );
                            })}
                        </div>
                        {noDraft && !lockedStatus && <p className="text-xs text-gray-500 mt-1">Already scheduled on the School Calendar, so it stays Active.</p>}
                    </div>
                    {error && <p className="text-xs text-red-600">{error}</p>}
                </div>
            }
            buttons={[{ label: "Cancel", type: "red", onClick: onClose }, { label: busy ? "Saving..." : "Save", type: "green", onClick: submit }]}
        />
    );
};

export default SchoolCalendarActivity;
