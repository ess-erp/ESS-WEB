import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, Loader2, Save, Search } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import { fetchGradeEncodingFilters, fetchSruGradeSheet, saveSruGrades } from "../../states/SruState/Action";
import { toTitleCase } from "../../GlobalFunction/TextFormat";

// SRU Grade Encoding: SRU encodes grades and attendance (days present / absent / tardy) for any section and any term,
// like the teacher's screen. Saved grades are final (they count on the report card right away) and the teachers of the
// changed subjects are notified. Each box starts with the latest saved value (teachers' drafts included).
const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent";
const TERMS = [1, 2, 3, 4].map((t) => ({ value: t, label: `${t}${["st", "nd", "rd", "th"][t - 1]} Term` }));
const FIELDS = [
    { name: "Grade", label: "Grade", cls: "border-blue-400 w-14", min: 65, max: 100 },
    { name: "DaysPresent", label: "P", cls: "border-green-400 w-11", min: 0, max: 999 },
    { name: "DaysAbsent", label: "A", cls: "border-red-400 w-11", min: 0, max: 999 },
    { name: "DaysTardy", label: "T", cls: "border-yellow-400 w-11", min: 0, max: 999 },
];
const cellKey = (studentId, subjectKey) => `${studentId}|${subjectKey}`;
const toNumber = (v) => (v === "" || v == null ? null : Number(v));

const GradeEncoding = () => {
    const [options, setOptions] = useState(null);
    const [calendarId, setCalendarId] = useState(null);
    const [term, setTerm] = useState(1);
    const [divId, setDivId] = useState("");
    const [levelId, setLevelId] = useState("");
    const [sectionId, setSectionId] = useState("");
    const [sheet, setSheet] = useState(null);           // SruGradeSheetDto
    const [loading, setLoading] = useState(false);
    const [edits, setEdits] = useState({});             // cellKey -> { Grade, DaysPresent, DaysAbsent, DaysTardy } (strings)
    const [open, setOpen] = useState({});               // sectionId -> expanded
    const [confirm, setConfirm] = useState(null);       // section waiting for "save as final"
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null);
    const loadedCalendar = useRef(undefined);

    useEffect(() => { document.title = "Grade Encoding | SRU"; }, []);
    useEffect(() => {
        if (calendarId != null && loadedCalendar.current === calendarId) return;
        let alive = true;
        (async () => {
            const res = await fetchGradeEncodingFilters(calendarId);
            if (!alive) return;
            if (res.ok) {
                loadedCalendar.current = res.data?.CalendarId ?? null;
                setOptions(res.data);
                if (calendarId == null) setCalendarId(res.data?.CalendarId ?? null);
            } else setNotice({ type: "warning", title: "Unable to load the filters", message: res.message });
        })();
        return () => { alive = false; };
    }, [calendarId]);

    const levels = useMemo(() => (options?.Levels || []).filter((l) => !divId || String(l.DivId) === String(divId)), [options, divId]);
    const sections = useMemo(() => (options?.Sections || []).filter((s) =>
        (!levelId || String(s.LevelId) === String(levelId)) && (!divId || String(s.DivId) === String(divId))), [options, divId, levelId]);

    const dirtyBySection = useMemo(() => {
        const out = {};
        (sheet?.Sections || []).forEach((sec) => {
            const ids = new Set(sec.Students.map((s) => s.StudentId));
            out[sec.SectionId] = Object.keys(edits).filter((k) => ids.has(Number(k.split("|")[0]))).length;
        });
        return out;
    }, [edits, sheet]);
    const totalDirty = Object.values(dirtyBySection).reduce((a, b) => a + b, 0);

    const resetSheet = () => { setSheet(null); setEdits({}); };
    const submit = async () => {
        if (totalDirty > 0 && !window.confirm("You have unsaved grades. Load another list and discard them?")) return;
        setLoading(true);
        const res = await fetchSruGradeSheet({ calendarId, term, divId, levelId, sectionId });
        setLoading(false);
        if (!res.ok) { setNotice({ type: "warning", title: "Unable to load the students", message: res.message }); return; }
        setEdits({});
        setSheet(res.data);
        const secs = res.data?.Sections || [];
        setOpen(secs.length === 1 ? { [secs[0].SectionId]: true } : {});
    };

    const valueOf = (student, subject, field) => {
        const edit = edits[cellKey(student.StudentId, subject.Key)];
        if (edit && edit[field] !== undefined) return edit[field];
        const saved = student.Cells?.[subject.Key]?.[field];
        return saved == null ? "" : String(saved);
    };
    const change = (student, subject, field, value) => {
        const key = cellKey(student.StudentId, subject.Key);
        setEdits((prev) => {
            const next = { ...prev, [key]: { ...(prev[key] || {}), [field]: value } };
            const saved = student.Cells?.[subject.Key] || {};
            const same = FIELDS.every((f) => String(next[key][f.name] ?? (saved[f.name] ?? "")) === String(saved[f.name] ?? ""));
            if (same) delete next[key];   // back to the saved value: not a change
            return next;
        });
    };
    const invalid = (field, value) => {
        if (value === "" || value == null) return false;
        const f = FIELDS.find((x) => x.name === field);
        const n = Number(value);
        return !Number.isInteger(n) || n < f.min || n > f.max;
    };

    const rowsToSave = (section) => {
        const rows = [];
        section.Students.forEach((st) => section.Subjects.forEach((sub) => {
            if (!edits[cellKey(st.StudentId, sub.Key)]) return;
            const v = (f) => toNumber(valueOf(st, sub, f));
            rows.push({
                StudentId: st.StudentId, SubjectId: sub.SubjectId, SubSubjectId: sub.SubSubjectId ?? null, SubjectType: sub.SubjectType,
                Grade: v("Grade"), DaysPresent: v("DaysPresent"), DaysAbsent: v("DaysAbsent"), DaysTardy: v("DaysTardy"),
            });
        }));
        return rows;
    };
    const askSave = (section) => {
        const rows = rowsToSave(section);
        if (rows.length === 0) return;
        const bad = rows.some((r) => FIELDS.some((f) => invalid(f.name, r[f.name])));
        if (bad) { setNotice({ type: "warning", title: "Check the values", message: "Grades must be whole numbers from 65 to 100; days present, absent and tardy from 0 to 999." }); return; }
        setConfirm({ section, count: rows.length });
    };
    const doSave = async () => {
        const section = confirm?.section;
        if (!section || saving) return;
        setSaving(true);
        const res = await saveSruGrades({ CalendarId: sheet.CalendarId, Term: sheet.Term, SectionId: section.SectionId, Rows: rowsToSave(section) });
        setSaving(false);
        setConfirm(null);
        if (!res.ok) { setNotice({ type: "warning", title: "Unable to save", message: res.message }); return; }
        setNotice({ type: "success", title: "Grades saved", message: res.data?.Message || "Saved." });
        // Reload so every box shows what is now stored (and drop the saved edits)
        const reload = await fetchSruGradeSheet({ calendarId, term, divId, levelId, sectionId });
        if (reload.ok) {
            const ids = new Set(section.Students.map((s) => s.StudentId));
            setEdits((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !ids.has(Number(k.split("|")[0])))));
            setSheet(reload.data);
        }
    };

    // A render function, not a component: a component defined here would remount the inputs on every keystroke
    const studentTable = (section, students, gender) => (
        <div className="mb-4" key={gender || "other"}>
            <p className={`text-xs font-bold uppercase tracking-wide mb-1 ${gender === "Male" ? "text-blue-700" : gender === "Female" ? "text-pink-700" : "text-gray-600"}`}>
                {gender || "No gender on record"} ({students.length})
            </p>
            {students.length === 0 ? <p className="text-xs text-gray-400 mb-2">No students.</p> : (
                <div className="overflow-x-auto border border-gray-200 rounded-lg">
                    <table className="text-sm min-w-full">
                        <thead className="bg-green-600 text-white text-xs">
                            <tr>
                                <th className="px-3 py-2 text-left sticky left-0 bg-green-600 z-10 min-w-[220px]">Student</th>
                                {section.Subjects.map((sub) => (
                                    <th key={sub.Key} className="px-2 py-2 text-center min-w-[210px]">
                                        <div className="font-semibold">{sub.SubjectCode}</div>
                                        <div className="font-normal opacity-90 truncate max-w-[200px] mx-auto" title={sub.SubjectName}>{sub.SubjectName}</div>
                                        <div className="flex justify-center gap-3 mt-1 text-[10px] opacity-90"><span>Grade</span><span>P</span><span>A</span><span>T</span></div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {students.map((st) => (
                                <tr key={st.StudentId} className="border-t border-gray-100 hover:bg-green-50/40">
                                    <td className="px-3 py-2 sticky left-0 bg-white z-10">
                                        <div className="font-medium text-gray-900">{toTitleCase(st.FullName)}</div>
                                        <div className="text-[11px] text-gray-500 font-mono">{st.StudentNumber}</div>
                                    </td>
                                    {section.Subjects.map((sub) => {
                                        const saved = st.Cells?.[sub.Key];
                                        const dirty = Boolean(edits[cellKey(st.StudentId, sub.Key)]);
                                        const hint = !saved ? "No grade yet" : `${saved.IsFinal ? "Final" : "Draft"} (${saved.Source})`;
                                        return (
                                            <td key={sub.Key} className={`px-2 py-1.5 ${dirty ? "bg-amber-50" : saved?.IsFinal ? "bg-green-50/50" : ""}`} title={dirty ? "Changed (not saved yet)" : hint}>
                                                <div className="flex gap-1 justify-center">
                                                    {FIELDS.map((f) => {
                                                        const v = valueOf(st, sub, f.name);
                                                        return (
                                                            <input key={f.name} type="number" min={f.min} max={f.max} value={v} placeholder={f.label}
                                                                onChange={(e) => change(st, sub, f.name, e.target.value)}
                                                                className={`border ${f.cls} px-1 py-1 text-center rounded text-sm focus:outline-none focus:ring-2 focus:ring-green-400 ${invalid(f.name, v) ? "border-red-600 bg-red-50" : ""}`} />
                                                        );
                                                    })}
                                                </div>
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );

    return (
        <div className="flex-1 h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4">
                <Breadcrumb items={[{ label: "Dashboard", href: "/sru/dashboard" }, { label: "Grade Encoding", href: "/sru/grade-encoding" }]} />
                <h2 className="text-sm font-bold text-black mt-2">Grade Encoding</h2>
            </div>
            <hr className="border-t border-gray-400 my-2" />
            <h2 className="text-2xl font-bold text-green-500 text-center mb-4">SRU Grade Encoding</h2>
            <div className="bg-green-50 border border-green-400 text-green-800 px-4 py-3 rounded-lg mb-4 text-sm">
                <strong>How it works: </strong>choose the school year, term, division, level and section (or All), then Submit. Each box starts with the latest saved
                grade (teachers' drafts included). Grades you save are <strong>final</strong>: they count on the report card right away, and the subject teachers and
                the adviser are notified. Encoding does not need to be open in the School Calendar.
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 mb-4">
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">School Year</label>
                        <select className={inputCls} value={calendarId ?? ""} onChange={(e) => { setCalendarId(Number(e.target.value)); setDivId(""); setLevelId(""); setSectionId(""); resetSheet(); }}>
                            {(options?.SchoolYears || []).map((y) => <option key={y.Id} value={y.Id}>{y.Label}{y.IsActive ? " (Active)" : ""}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Term</label>
                        <select className={inputCls} value={term} onChange={(e) => setTerm(Number(e.target.value))}>
                            {TERMS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Division</label>
                        <select className={inputCls} value={divId} onChange={(e) => { setDivId(e.target.value); setLevelId(""); setSectionId(""); }}>
                            <option value="">Select all</option>
                            {(options?.Divisions || []).map((d) => <option key={d.Id} value={d.Id}>{d.Label}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Level</label>
                        <select className={inputCls} value={levelId} onChange={(e) => { setLevelId(e.target.value); setSectionId(""); }}>
                            <option value="">Select all</option>
                            {levels.map((l) => <option key={l.Id} value={l.Id}>{l.Label}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Section</label>
                        <select className={inputCls} value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
                            <option value="">Select all</option>
                            {sections.map((s) => <option key={s.Id} value={s.Id}>{s.Label}</option>)}
                        </select>
                    </div>
                    <button type="button" onClick={submit} disabled={loading || calendarId == null}
                        className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50">
                        {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} Submit
                    </button>
                </div>
            </div>

            {sheet && (
                <div className="space-y-3">
                    <p className="text-sm text-gray-600">
                        {sheet.StudentCount} student(s) in {sheet.Sections.length} section(s) · {sheet.TermLabel} · S.Y. {sheet.SchoolYear}
                        {totalDirty > 0 && <span className="ml-2 text-amber-700 font-semibold">{totalDirty} unsaved change(s)</span>}
                    </p>
                    {sheet.Sections.length === 0 && <div className="bg-white rounded-2xl border p-8 text-center text-gray-500">No students are assigned to a section for that selection.</div>}
                    {sheet.Sections.map((sec) => {
                        const isOpen = Boolean(open[sec.SectionId]);
                        const male = sec.Students.filter((s) => s.Gender === "Male");
                        const female = sec.Students.filter((s) => s.Gender === "Female");
                        const other = sec.Students.filter((s) => s.Gender !== "Male" && s.Gender !== "Female");
                        const dirty = dirtyBySection[sec.SectionId] || 0;
                        return (
                            <div key={sec.SectionId} className="bg-white rounded-2xl border border-gray-200 shadow-sm">
                                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-gray-100">
                                    <button type="button" className="flex items-center gap-2 text-left" onClick={() => setOpen((p) => ({ ...p, [sec.SectionId]: !isOpen }))}>
                                        {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                                        <span className="font-semibold text-gray-900">{sec.LevelName} – {sec.SectionName}</span>
                                        <span className="text-xs text-gray-500">{sec.DivisionName}{sec.AdviserName ? ` · Adviser: ${toTitleCase(sec.AdviserName)}` : ""} · {male.length} male, {female.length} female</span>
                                    </button>
                                    <button type="button" onClick={() => askSave(sec)} disabled={dirty === 0 || saving}
                                        className="flex items-center gap-2 px-3 py-1.5 bg-green-700 text-white text-xs font-semibold rounded-lg hover:bg-green-800 disabled:opacity-40">
                                        <Save size={14} /> Save as final{dirty > 0 ? ` (${dirty})` : ""}
                                    </button>
                                </div>
                                {isOpen && (
                                    <div className="p-4">
                                        {!sec.HasFacultyLoad && <p className="text-xs text-amber-700 mb-2">This section has no faculty load for the school year; the subjects come from its curriculum.</p>}
                                        {sec.Subjects.length === 0 ? (
                                            <p className="text-sm text-gray-500">No subjects are set for this section in the {sheet.TermLabel}. Check its curriculum and faculty load.</p>
                                        ) : (
                                            <>
                                                {studentTable(sec, male, "Male")}
                                                {studentTable(sec, female, "Female")}
                                                {other.length > 0 && studentTable(sec, other, "")}
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            <ModalComponent
                isOpen={!!confirm}
                onClose={() => setConfirm(null)}
                title="Save grades as final?"
                body={confirm && (
                    <div className="text-sm text-gray-700 space-y-2">
                        <p>{confirm.count} grade(s) of <strong>{confirm.section.LevelName} – {confirm.section.SectionName}</strong> for the {sheet?.TermLabel} will be saved as <strong>final</strong>.</p>
                        <p className="text-gray-500">They count on the report card right away, and the subject teachers and the adviser are notified.</p>
                    </div>
                )}
                buttons={[
                    { label: "Cancel", type: "red", onClick: () => setConfirm(null) },
                    { label: saving ? "Saving..." : "Save", type: "green", onClick: doSave, closeOnClick: false },
                ]}
            />
            <ModalComponent
                isOpen={!!notice}
                onClose={() => setNotice(null)}
                title={notice?.title || ""}
                body={<div className="flex flex-col items-center gap-3">
                    {notice?.type === "success" ? <CheckCircle2 size={44} className="text-green-600" /> : <AlertTriangle size={44} className="text-yellow-500" />}
                    <p className="text-sm text-gray-700">{notice?.message}</p>
                </div>}
                buttons={[{ label: "OK", type: notice?.type === "success" ? "green" : "yellow", onClick: () => setNotice(null) }]}
            />
        </div>
    );
};

export default GradeEncoding;
