import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import { Ban, CheckCircle2, AlertTriangle, Search, ShieldCheck, RefreshCw } from "lucide-react";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import { fetchGetSchoolYearListData } from "../../states/SharedState/Action";

// Student Hold / Clearance for the CFW office and the Academics Department.
// An active hold keeps the student's ARC from being released; the student and the parent see the remarks
// and which office to contact. Each office clears only its own holds.
//   props.office: "CFW" | "ACADEMIC"
//   props.api: { list, search, create, clear, subjects? } — thunks from the office's Action.js

const fmtDate = (d) => (d ? new Date(d).toLocaleString("en-PH", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent";
const labelCls = "block text-xs font-semibold text-gray-700 mb-1";
const btnCls = "flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg transition-colors disabled:bg-gray-300 disabled:text-white disabled:cursor-not-allowed";
const fullName = (r) => `${r.LastName || ""}, ${r.FirstName || ""} ${r.MiddleName || ""}`.replace(/\s+/g, " ").trim().replace(/^,\s*/, "");

const StudentHoldManager = ({ office, api }) => {
    const dispatch = useDispatch();
    const isCfw = office === "CFW";
    const officeName = isCfw ? "CFW Office" : "Academics Department";
    const reasonLabel = isCfw ? "Guidance Counselor" : "Back Subject";

    const schoolYearState = useSelector((s) => s.shared?.schoolYearListState);
    const schoolYears = Array.isArray(schoolYearState?.data) ? schoolYearState.data : [];

    const [calendarId, setCalendarId] = useState("");
    const [status, setStatus] = useState("Active");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [rows, setRows] = useState([]);
    const [total, setTotal] = useState(0);
    const [activeCount, setActiveCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState(null);
    const [holdForm, setHoldForm] = useState(null);   // { query, results, student, subjects, subject, remarks }
    const [clearRow, setClearRow] = useState(null);
    const [clearRemarks, setClearRemarks] = useState("");

    useEffect(() => { dispatch(fetchGetSchoolYearListData()); }, [dispatch]);

    const load = useCallback(async () => {
        setLoading(true);
        const res = await dispatch(api.list({ calendarId, status, search, page, pageSize }));
        setLoading(false);
        if (res.ok) {
            setRows(res.data?.Data || []);
            setTotal(res.data?.TotalRecords || 0);
            setActiveCount(res.data?.ActiveCount || 0);
        } else setNotice({ type: "warning", title: "Unable to load", message: res.message });
    }, [dispatch, api, calendarId, status, search, page, pageSize]);
    useEffect(() => { load(); }, [load]);

    const run = async (thunk, okTitle) => {
        setBusy(true);
        const res = await dispatch(thunk);
        setBusy(false);
        setNotice(res.ok ? { type: "success", title: okTitle, message: res.data?.Message || res.message || "Saved." } : { type: "warning", title: "Unable to continue", message: res.message });
        return res;
    };

    const findStudents = async () => {
        const q = holdForm.query.trim();
        if (q.length < 2) { setHoldForm({ ...holdForm, results: [], searched: true }); return; }
        const res = await dispatch(api.search(q));
        setHoldForm((f) => ({ ...f, results: res.ok ? res.data || [] : [], searched: true }));
    };
    const pickStudent = async (s) => {
        setHoldForm((f) => ({ ...f, student: s, subjects: [], subject: null }));
        if (!isCfw && api.subjects) {
            const res = await dispatch(api.subjects(s.StudentId));
            if (res.ok) setHoldForm((f) => ({ ...f, subjects: res.data || [] }));
        }
    };
    const subjectOptions = useMemo(() => (holdForm?.subjects || []).map((x) => ({
        value: x.SubjectId,
        label: `${x.SubjectName}${x.SchoolYear ? ` · ${x.SchoolYear}` : ""}${x.LowestGrade != null ? ` · grade ${x.LowestGrade}` : ""}${x.IsFailing ? " · failing" : ""}`,
    })), [holdForm?.subjects]);

    const saveHold = async () => {
        if (busy || !holdForm.student || !holdForm.remarks.trim()) return;
        const res = await run(api.create({
            StudentId: holdForm.student.StudentId,
            CalendarId: calendarId ? Number(calendarId) : null,
            SubjectId: holdForm.subject?.value ?? null,
            Remarks: holdForm.remarks.trim(),
        }), "Student on hold");
        if (res.ok) { setHoldForm(null); load(); }
    };
    const saveClear = async () => {
        if (busy || !clearRemarks.trim()) return;
        const res = await run(api.clear(clearRow.HoldId, { Remarks: clearRemarks.trim() }), "Hold cleared");
        if (res.ok) { setClearRow(null); setClearRemarks(""); load(); }
    };

    const columns = [
        {
            name: "Student", grow: 2, wrap: true, selector: (r) => r.LastName || "",
            cell: (r) => (
                <div className="py-2">
                    <p className="font-semibold text-gray-900">{fullName(r)}</p>
                    <p className="text-xs text-gray-500">{r.StudentNumber || `#${r.StudentId}`}{r.LevelName ? ` · ${r.LevelName}` : ""}</p>
                </div>
            ),
        },
        {
            name: "Reason", width: "190px", wrap: true, selector: (r) => r.HoldReasonLabel,
            cell: (r) => (
                <div className="py-2 text-sm">
                    <p className="font-medium">{r.HoldReasonLabel}</p>
                    {r.SubjectName && <p className="text-xs text-gray-600">{r.SubjectName}</p>}
                </div>
            ),
        },
        { name: "Remarks", grow: 3, wrap: true, selector: (r) => r.Remarks, cell: (r) => <div className="py-2 text-sm whitespace-pre-line">{r.Remarks}</div> },
        {
            name: "Placed", width: "170px", wrap: true, selector: (r) => r.DateCreated,
            cell: (r) => <div className="py-2 text-xs"><p>{r.CreatedBy || "—"}</p><p className="text-gray-500">{fmtDate(r.DateCreated)}</p></div>,
        },
        {
            name: "Status", width: "220px", wrap: true, selector: (r) => r.Status,
            cell: (r) => r.Status === "Active"
                ? <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700">On hold</span>
                : (
                    <div className="py-2 text-xs">
                        <span className="px-2 py-0.5 rounded-full font-semibold bg-green-100 text-green-700">Cleared</span>
                        <p className="mt-1">{r.ClearedBy} · {fmtDate(r.DateCleared)}</p>
                        {r.ClearanceRemarks && <p className="text-gray-500">{r.ClearanceRemarks}</p>}
                    </div>
                ),
        },
        {
            name: "", width: "110px", ignoreRowClick: true,
            cell: (r) => r.Status === "Active" && (
                <button className="text-xs font-semibold text-green-700 hover:underline flex items-center gap-1" onClick={() => { setClearRow(r); setClearRemarks(""); }}>
                    <ShieldCheck size={14} /> Clear
                </button>
            ),
        },
    ];

    return (
        <div className="space-y-4">
            <div className="bg-white rounded-lg shadow border border-gray-200">
                <div className="px-4 py-3 border-b flex flex-col lg:flex-row lg:items-end gap-3 justify-between">
                    <div className="flex items-center gap-2">
                        <Ban size={22} className="text-green-600" />
                        <div>
                            <h3 className="text-lg font-bold text-green-600">Student Hold / Clearance · {officeName}</h3>
                            <p className="text-xs text-gray-500">{activeCount} student hold(s) active. A student on hold does not receive the ARC until the hold is cleared.</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-end gap-2">
                        <div className="w-44">
                            <label className={labelCls}>School Year</label>
                            <select className={inputCls} value={calendarId} onChange={(e) => { setCalendarId(e.target.value); setPage(1); }}>
                                <option value="">Active school year</option>
                                {schoolYears.map((sy) => (
                                    <option key={sy.CalendarId ?? sy.calendarId} value={sy.CalendarId ?? sy.calendarId}>{sy.SchoolYear ?? sy.schoolYear}</option>
                                ))}
                            </select>
                        </div>
                        <div className="w-56">
                            <label className={labelCls}>Search</label>
                            <input className={inputCls} placeholder="Student, remarks, subject" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                        </div>
                        <button className={`${btnCls} bg-gray-100 text-gray-700 hover:bg-gray-200`} onClick={load} disabled={loading}><RefreshCw size={16} /></button>
                        <button className={`${btnCls} bg-red-600 text-white hover:bg-red-700`} disabled={busy}
                            onClick={() => setHoldForm({ query: "", results: [], searched: false, student: null, subjects: [], subject: null, remarks: "" })}>
                            <Ban size={16} /> Hold Student
                        </button>
                    </div>
                </div>
                <div className="flex gap-2 px-4 border-b">
                    {["Active", "Cleared", "All"].map((s) => (
                        <button key={s} onClick={() => { setStatus(s); setPage(1); }}
                            className={`px-3 py-2 text-sm font-semibold border-b-2 -mb-px ${status === s ? "border-green-600 text-green-700" : "border-transparent text-gray-500 hover:text-gray-700"}`}>
                            {s === "Active" ? "On Hold" : s}
                        </button>
                    ))}
                </div>
                <DataTable
                    columns={columns}
                    data={rows}
                    progressPending={loading}
                    pagination
                    paginationServer
                    paginationTotalRows={total}
                    paginationDefaultPage={page}
                    onChangePage={setPage}
                    onChangeRowsPerPage={(n, p) => { setPageSize(n); setPage(p); }}
                    highlightOnHover
                    responsive
                    noDataComponent={<div className="py-8 text-center text-gray-500">{status === "Active" ? "No students on hold." : "No holds found."}</div>}
                />
            </div>

            {holdForm && (
                <ModalComponent
                    isOpen onClose={() => setHoldForm(null)} size="w-full max-w-2xl" title={`Hold Student · ${officeName}`}
                    body={
                        <div className="space-y-4 text-left">
                            <div className="flex gap-2 items-end">
                                <div className="flex-1">
                                    <label className={labelCls}>Find student <span className="text-red-500">*</span></label>
                                    <input className={inputCls} placeholder="Student number, name or LRN (at least 2 characters)" value={holdForm.query}
                                        onChange={(e) => setHoldForm({ ...holdForm, query: e.target.value })}
                                        onKeyDown={(e) => { if (e.key === "Enter") findStudents(); }} />
                                </div>
                                <button className={`${btnCls} bg-gray-100 text-gray-700 hover:bg-gray-200`} onClick={findStudents}><Search size={16} /> Find</button>
                            </div>
                            {holdForm.student ? (
                                <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                                    <div className="text-sm"><b>{fullName(holdForm.student)}</b> <span className="text-gray-600">· {holdForm.student.StudentNumber || `#${holdForm.student.StudentId}`}{holdForm.student.LevelName ? ` · ${holdForm.student.LevelName}` : ""}</span></div>
                                    <button className="text-xs text-blue-700 hover:underline" onClick={() => setHoldForm({ ...holdForm, student: null, subjects: [], subject: null })}>Change</button>
                                </div>
                            ) : holdForm.searched && (
                                <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg divide-y">
                                    {holdForm.results.length === 0 && <p className="px-3 py-2 text-sm text-gray-500">No students found.</p>}
                                    {holdForm.results.map((s) => (
                                        <button key={s.StudentId} className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50" onClick={() => pickStudent(s)}>
                                            <b>{fullName(s)}</b> <span className="text-gray-500">· {s.StudentNumber || `#${s.StudentId}`}{s.LevelName ? ` · ${s.LevelName}` : ""}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label className={labelCls}>Reason</label>
                                    <input className={`${inputCls} bg-gray-50`} value={reasonLabel} disabled />
                                </div>
                                {!isCfw && (
                                    <div>
                                        <label className={labelCls}>Back subject (optional)</label>
                                        <SearchableSelect options={subjectOptions} value={holdForm.subject} onChange={(o) => setHoldForm({ ...holdForm, subject: o })}
                                            placeholder={holdForm.student ? (subjectOptions.length ? "Pick from the student's grades" : "No graded subjects found") : "Pick a student first"}
                                            isDisabled={!holdForm.student} isClearable />
                                    </div>
                                )}
                            </div>
                            <div>
                                <label className={labelCls}>Remarks: why the {officeName} is holding the student <span className="text-red-500">*</span></label>
                                <textarea className={inputCls} rows={4} maxLength={500} value={holdForm.remarks}
                                    onChange={(e) => setHoldForm({ ...holdForm, remarks: e.target.value })}
                                    placeholder={isCfw ? "e.g. Needs to complete the sessions with the Guidance Counselor." : "e.g. Must complete the remedial class for the back subject."} />
                                <p className="text-[11px] text-amber-700 mt-1">These remarks are shown to the student and the parent with the note to contact the {officeName}.</p>
                            </div>
                        </div>
                    }
                    buttons={[
                        { label: "Cancel", type: "red", onClick: () => setHoldForm(null) },
                        { label: busy ? "Saving..." : "Hold Student", type: "green", disabled: busy || !holdForm.student || !holdForm.remarks.trim(), onClick: saveHold },
                    ]}
                />
            )}

            <ModalComponent
                isOpen={!!clearRow} onClose={() => setClearRow(null)} size="w-full max-w-lg" title="Clear Hold"
                body={clearRow && (
                    <div className="space-y-3 text-left">
                        <p className="text-sm text-gray-700"><b>{fullName(clearRow)}</b> · {clearRow.HoldReasonLabel}{clearRow.SubjectName ? ` (${clearRow.SubjectName})` : ""}</p>
                        <p className="text-xs text-gray-500">{clearRow.Remarks}</p>
                        <div>
                            <label className={labelCls}>How was the issue resolved? <span className="text-red-500">*</span></label>
                            <textarea className={inputCls} rows={3} maxLength={500} value={clearRemarks} onChange={(e) => setClearRemarks(e.target.value)} />
                        </div>
                        <p className="text-[11px] text-gray-500">Once every hold is cleared and tuition is not past due, SRU can release the student's ARC.</p>
                    </div>
                )}
                buttons={[
                    { label: "Cancel", type: "red", onClick: () => setClearRow(null) },
                    { label: busy ? "Saving..." : "Clear Hold", type: "green", disabled: busy || !clearRemarks.trim(), onClick: saveClear },
                ]}
            />

            <ModalComponent
                isOpen={!!notice} onClose={() => setNotice(null)} title={notice?.title || ""}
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

export default StudentHoldManager;
