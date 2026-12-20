import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { UserPlus, FileDown, FileUp, ListChecks, Search, CheckCircle2, AlertTriangle } from "lucide-react";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import {
    fetchStudentMasterOptions, createStudentMaster,
    downloadStudentMasterTemplate, uploadStudentMaster, fetchStudentImportLogs,
} from "../../states/SruState/Action";

// Student Master File: Add Student (manual), Download Template (Excel), Upload Excel (bulk), Import Logs.
// No parent is needed (SRU links the parent later). New students are saved as enrolled (ActiveStatus Y)
// with an empty address for SRU to complete later.

const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent";
const labelCls = "block text-xs font-semibold text-gray-700 mb-1";
const btnCls = "flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg transition-colors disabled:bg-gray-300 disabled:text-white disabled:cursor-not-allowed";
const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const fmt = (d) => (d ? new Date(d).toLocaleString("en-PH", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
const saveBlob = (blob, fileName) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = fileName;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const EMPTY = {
    StudentNumber: "", Lrn: "", Fname: "", Mname: "", Lname: "",
    CampusId: "", DivId: "", LevelId: "", StrandId: "", StudentType: "New", Nationality1: "", Nationality2: "", ReligionId: "",
    Gender: "", DateOfBirth: "", PlaceOfBirth: "", CalendarId: "", DateOfEnrollment: today(), DateOfFirstPayment: "",
};

const LogTable = ({ rows }) => (
    <div className="max-h-[50vh] overflow-y-auto border border-gray-200 rounded-lg">
        <table className="min-w-full text-sm">
            <thead className="bg-gray-50 sticky top-0">
                <tr>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Row</th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Student</th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Result</th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Reason</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {rows.length === 0 && <tr><td colSpan={4} className="px-3 py-6 text-center text-gray-500">No rows.</td></tr>}
                {rows.map((r) => (
                    <tr key={r.LogId || `${r.BatchId}-${r.RowNo}`}>
                        <td className="px-3 py-2 text-xs text-gray-500">{r.Source === "MANUAL" ? "Manual" : r.RowNo}</td>
                        <td className="px-3 py-2"><p className="font-medium">{r.StudentName || "—"}</p>{r.Lrn && <p className="text-xs text-gray-500">LRN {r.Lrn}</p>}</td>
                        <td className="px-3 py-2">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${r.Result === "Inserted" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{r.Result}</span>
                            {r.StudentId && r.Result === "Inserted" && <p className="text-[11px] text-gray-500 mt-1">StudentId {r.StudentId}</p>}
                        </td>
                        <td className="px-3 py-2 text-xs text-gray-700">{r.Reason || ""}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);

const StudentMasterEntry = ({ onChanged }) => {
    const [busy, setBusy] = useState("");
    const [notice, setNotice] = useState(null);
    const [options, setOptions] = useState(null);
    const [form, setForm] = useState(null);
    const [result, setResult] = useState(null);       // upload result
    const [logs, setLogs] = useState(null);           // { rows, total, result, search, page }
    const fileRef = useRef(null);

    const loadOptions = useCallback(async () => {
        if (options) return options;
        const res = await fetchStudentMasterOptions();
        if (res.ok) { setOptions(res.data); return res.data; }
        setNotice({ type: "warning", title: "Unable to load", message: res.message });
        return null;
    }, [options]);

    const openForm = async () => {
        const o = await loadOptions();
        if (!o) return;
        setForm({ ...EMPTY, CalendarId: String(o.ActiveCalendarId || "") });
    };
    const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

    const opt = (list) => (list || []).map((x) => ({ value: x.Id, label: x.Label + (x.IsActive ? "" : " (inactive)"), parentKey: x.ParentKey }));
    const campusOptions = useMemo(() => opt(options?.Campuses), [options]);
    const divisionOptions = useMemo(() => opt(options?.Divisions), [options]);
    const levelOptions = useMemo(() => opt(options?.Levels).filter((l) => !form?.DivId || l.parentKey == null || String(l.parentKey) === String(form.DivId)), [options, form?.DivId]);
    const strandOptions = useMemo(() => opt(options?.Strands).filter((s) => form?.LevelId && (s.parentKey == null || String(s.parentKey) === String(form.LevelId))), [options, form?.LevelId]);
    const religionOptions = useMemo(() => opt(options?.Religions), [options]);
    const nationalityOptions = useMemo(() => opt(options?.Nationalities), [options]);
    const pick = (list, v) => list.find((o) => String(o.value) === String(v)) || null;

    const required = form && form.Fname.trim() && form.Lname.trim()
        && form.CampusId && form.LevelId && form.Gender && form.DateOfBirth;

    const saveForm = async () => {
        if (busy || !required) return;
        setBusy("save");
        const n = (v) => (v === "" || v == null ? null : Number(v));
        const res = await createStudentMaster({
            StudentNumber: form.StudentNumber.trim() || null, Lrn: form.Lrn.trim() || null,
            Fname: form.Fname.trim(), Mname: form.Mname.trim() || null, Lname: form.Lname.trim(),
            CampusId: n(form.CampusId), DivId: n(form.DivId), LevelId: n(form.LevelId), StrandId: n(form.StrandId),
            StudentType: form.StudentType || null,
            NationalityIds: [form.Nationality1, form.Nationality2].filter(Boolean).join(",") || null,
            ReligionId: n(form.ReligionId), Gender: form.Gender, DateOfBirth: form.DateOfBirth, PlaceOfBirth: form.PlaceOfBirth.trim() || null,
            CalendarId: n(form.CalendarId), DateOfEnrollment: form.DateOfEnrollment || null, DateOfFirstPayment: form.DateOfFirstPayment || null,
        });
        setBusy("");
        if (res.ok) {
            setForm(null);
            setNotice({ type: "success", title: "Student added", message: res.data?.Message || "The student was added." });
            onChanged?.();
        } else setNotice({ type: "warning", title: "Unable to add the student", message: res.message });
    };

    const downloadTemplate = async () => {
        if (busy) return;
        setBusy("template");
        const res = await downloadStudentMasterTemplate();
        setBusy("");
        if (res.ok) saveBlob(res.blob, res.fileName);
        else setNotice({ type: "warning", title: "Unable to download", message: res.message });
    };

    const upload = async (file) => {
        if (!file || busy) return;
        setBusy("upload");
        const res = await uploadStudentMaster(file);
        setBusy("");
        if (fileRef.current) fileRef.current.value = "";
        if (res.ok) { setResult(res.data); if (res.data?.Inserted > 0) onChanged?.(); }
        else setNotice({ type: "warning", title: "Upload failed", message: res.message });
    };

    const loadLogs = useCallback(async (state) => {
        const res = await fetchStudentImportLogs({ result: state.result, search: state.search, page: state.page, pageSize: 20 });
        setLogs({ ...state, rows: res.ok ? res.data?.Data || [] : [], total: res.ok ? res.data?.TotalRecords || 0 : 0, error: res.ok ? "" : res.message });
    }, []);
    useEffect(() => {
        if (!logs?.reload) return;
        loadLogs({ ...logs, reload: false });
    }, [logs, loadLogs]);
    const openLogs = () => setLogs({ rows: [], total: 0, result: "All", search: "", page: 1, reload: true });

    return (
        <div className="flex flex-wrap items-center gap-2">
            <button className={`${btnCls} bg-green-600 text-white hover:bg-green-700`} onClick={openForm} disabled={!!busy}><UserPlus size={16} /> Add Student</button>
            <button className={`${btnCls} bg-white border border-emerald-600 text-emerald-700 hover:bg-emerald-50`} onClick={downloadTemplate} disabled={!!busy}>
                <FileDown size={16} /> {busy === "template" ? "Preparing..." : "Download Template"}
            </button>
            <button className={`${btnCls} bg-blue-600 text-white hover:bg-blue-700`} onClick={() => fileRef.current?.click()} disabled={!!busy}>
                <FileUp size={16} /> {busy === "upload" ? "Uploading..." : "Upload Excel"}
            </button>
            <input ref={fileRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
            <button className={`${btnCls} bg-gray-100 text-gray-700 hover:bg-gray-200`} onClick={openLogs} disabled={!!busy}><ListChecks size={16} /> Import Logs</button>

            {form && options && (
                <ModalComponent
                    isOpen onClose={() => setForm(null)} size="w-full max-w-4xl" title="Add Student to the Student Master File"
                    body={
                        <div className="space-y-4 text-left">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div><label className={labelCls}>First name *</label><input className={inputCls} maxLength={100} value={form.Fname} onChange={(e) => set("Fname", e.target.value)} /></div>
                                <div><label className={labelCls}>Middle name</label><input className={inputCls} maxLength={100} value={form.Mname} onChange={(e) => set("Mname", e.target.value)} /></div>
                                <div><label className={labelCls}>Last name *</label><input className={inputCls} maxLength={100} value={form.Lname} onChange={(e) => set("Lname", e.target.value)} /></div>
                                <div><label className={labelCls}>Student number</label><input className={inputCls} maxLength={50} value={form.StudentNumber} onChange={(e) => set("StudentNumber", e.target.value)} /></div>
                                <div><label className={labelCls}>LRN</label><input className={inputCls} maxLength={50} value={form.Lrn} onChange={(e) => set("Lrn", e.target.value)} /></div>
                                <div><label className={labelCls}>Student type</label>
                                    <select className={inputCls} value={form.StudentType} onChange={(e) => set("StudentType", e.target.value)}>
                                        <option value="New">New</option><option value="Old">Old</option><option value="Transferee">Transferee</option><option value="Returnee">Returnee</option>
                                    </select></div>
                                <div><label className={labelCls}>Gender *</label>
                                    <select className={inputCls} value={form.Gender} onChange={(e) => set("Gender", e.target.value)}>
                                        <option value="">-- select --</option><option value="Male">Male</option><option value="Female">Female</option>
                                    </select></div>
                                <div><label className={labelCls}>Date of birth *</label><input type="date" max={today()} className={inputCls} value={form.DateOfBirth} onChange={(e) => set("DateOfBirth", e.target.value)} /></div>
                                <div><label className={labelCls}>Place of birth</label><input className={inputCls} value={form.PlaceOfBirth} onChange={(e) => set("PlaceOfBirth", e.target.value)} /></div>
                                <div><label className={labelCls}>Campus *</label><SearchableSelect options={campusOptions} value={pick(campusOptions, form.CampusId)} onChange={(o) => set("CampusId", o?.value ?? "")} placeholder="Select campus" /></div>
                                <div><label className={labelCls}>Division</label><SearchableSelect options={divisionOptions} value={pick(divisionOptions, form.DivId)} onChange={(o) => setForm((f) => ({ ...f, DivId: o?.value ?? "", LevelId: "", StrandId: "" }))} placeholder="Any division" isClearable /></div>
                                <div><label className={labelCls}>Level *</label><SearchableSelect options={levelOptions} value={pick(levelOptions, form.LevelId)} onChange={(o) => setForm((f) => ({ ...f, LevelId: o?.value ?? "", StrandId: "" }))} placeholder="Select level" /></div>
                                <div><label className={labelCls}>Strand</label><SearchableSelect options={strandOptions} value={pick(strandOptions, form.StrandId)} onChange={(o) => set("StrandId", o?.value ?? "")} placeholder={strandOptions.length ? "Select strand" : "No strand for this level"} isClearable isDisabled={!strandOptions.length} /></div>
                                <div><label className={labelCls}>Religion</label><SearchableSelect options={religionOptions} value={pick(religionOptions, form.ReligionId)} onChange={(o) => set("ReligionId", o?.value ?? "")} placeholder="Select religion" isClearable /></div>
                                <div><label className={labelCls}>Nationality</label><SearchableSelect options={nationalityOptions} value={pick(nationalityOptions, form.Nationality1)} onChange={(o) => set("Nationality1", o?.value ?? "")} placeholder="Select nationality" isClearable /></div>
                                <div><label className={labelCls}>Second nationality (dual citizen)</label><SearchableSelect options={nationalityOptions} value={pick(nationalityOptions, form.Nationality2)} onChange={(o) => set("Nationality2", o?.value ?? "")} placeholder="None" isClearable isDisabled={!form.Nationality1} /></div>
                                <div><label className={labelCls}>School year</label>
                                    <select className={inputCls} value={form.CalendarId} onChange={(e) => set("CalendarId", e.target.value)}>
                                        {(options.SchoolYears || []).map((y) => <option key={y.Id} value={y.Id}>{y.Label}{y.IsActive ? " (active)" : ""}</option>)}
                                    </select></div>
                                <div><label className={labelCls}>Date of enrollment</label><input type="date" className={inputCls} value={form.DateOfEnrollment} onChange={(e) => set("DateOfEnrollment", e.target.value)} /></div>
                                <div><label className={labelCls}>Date of first payment</label><input type="date" className={inputCls} value={form.DateOfFirstPayment} onChange={(e) => set("DateOfFirstPayment", e.target.value)} /></div>
                            </div>
                            <p className="text-xs text-gray-500">The student is saved as enrolled with no parent linked yet. Link the parent and complete the address in the Student Master File.</p>
                        </div>
                    }
                    buttons={[
                        { label: "Cancel", type: "red", onClick: () => setForm(null) },
                        { label: busy === "save" ? "Saving..." : "Add Student", type: "green", disabled: !!busy || !required, onClick: saveForm },
                    ]}
                />
            )}

            {result && (
                <ModalComponent
                    isOpen onClose={() => setResult(null)} size="w-full max-w-4xl" title="Upload Result"
                    body={
                        <div className="space-y-3 text-left">
                            <div className="flex flex-wrap gap-2 text-sm">
                                <span className="px-3 py-1 rounded-full bg-gray-100 font-semibold">Rows: {result.Total}</span>
                                <span className="px-3 py-1 rounded-full bg-green-100 text-green-700 font-semibold">Inserted: {result.Inserted}</span>
                                <span className="px-3 py-1 rounded-full bg-red-100 text-red-700 font-semibold">Skipped: {result.Skipped}</span>
                            </div>
                            <p className="text-sm text-gray-700">{result.Message}</p>
                            <LogTable rows={result.Rows || []} />
                        </div>
                    }
                    buttons={[{ label: "Close", type: "green", onClick: () => setResult(null) }]}
                />
            )}

            {logs && (
                <ModalComponent
                    isOpen onClose={() => setLogs(null)} size="w-full max-w-5xl" title="Student Import Logs"
                    body={
                        <div className="space-y-3 text-left">
                            <div className="flex flex-wrap gap-2 items-end">
                                <div className="w-40"><label className={labelCls}>Result</label>
                                    <select className={inputCls} value={logs.result} onChange={(e) => setLogs({ ...logs, result: e.target.value, page: 1, reload: true })}>
                                        <option value="All">All</option><option value="Inserted">Inserted</option><option value="Skipped">Skipped</option>
                                    </select></div>
                                <div className="flex-1 min-w-[200px]"><label className={labelCls}>Search</label>
                                    <input className={inputCls} value={logs.search} placeholder="Student, LRN, file"
                                        onChange={(e) => setLogs({ ...logs, search: e.target.value })}
                                        onKeyDown={(e) => { if (e.key === "Enter") setLogs({ ...logs, page: 1, reload: true }); }} /></div>
                                <button className={`${btnCls} bg-gray-100 text-gray-700 hover:bg-gray-200`} onClick={() => setLogs({ ...logs, page: 1, reload: true })}><Search size={16} /> Search</button>
                            </div>
                            {logs.error && <p className="text-sm text-red-600">{logs.error}</p>}
                            <LogTable rows={logs.rows} />
                            <div className="flex items-center justify-between text-xs text-gray-600">
                                <span>{logs.total} log row(s){logs.rows[0] ? ` · latest ${fmt(logs.rows[0].DateImported)}` : ""}</span>
                                <div className="flex gap-2">
                                    <button className={`${btnCls} bg-gray-100 text-gray-700`} disabled={logs.page <= 1} onClick={() => setLogs({ ...logs, page: logs.page - 1, reload: true })}>Previous</button>
                                    <button className={`${btnCls} bg-gray-100 text-gray-700`} disabled={logs.page * 20 >= logs.total} onClick={() => setLogs({ ...logs, page: logs.page + 1, reload: true })}>Next</button>
                                </div>
                            </div>
                        </div>
                    }
                    buttons={[{ label: "Close", type: "green", onClick: () => setLogs(null) }]}
                />
            )}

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

export default StudentMasterEntry;
