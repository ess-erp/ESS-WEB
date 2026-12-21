import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Camera, CheckCircle2, Eye, IdCard, Printer, RefreshCw, Search } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import StudentIdPhotoCaptureComponent from "../../components/SruComponents/StudentIdPhotoCaptureComponent";
import { IdCardBack, IdCardFront, IdCardPrintSheet } from "../../components/SruComponents/StudentIdCardComponent";
import {
    ID_CARD_BATCH_MAX, fetchIdCardFilters, fetchIdCardHistory, fetchIdCardStudents, fetchIdCards, saveIdCardPrintResult,
} from "../../states/SruState/Action";
import QRCode from "qrcode";
import { toTitleCase } from "../../GlobalFunction/TextFormat";

const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent disabled:bg-gray-100";
const btnCls = "flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg disabled:opacity-40 disabled:cursor-not-allowed";
const day = (d) => (d ? new Date(d).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : "—");
const dateTime = (d) => (d ? new Date(d).toLocaleString("en-PH", { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—");
const SIDES = [{ value: "BOTH", label: "Both Sides" }, { value: "FRONT", label: "Front Only" }, { value: "BACK", label: "Back Only" }];
const sideLabel = (s) => SIDES.find((x) => x.value === s)?.label || s || "";
const ACTION_LABELS = { PHOTO_SAVED: "Photo saved", GENERATED: "Sent to print", PRINTED: "Printed (confirmed)", NOT_PRINTED: "Did not print" };
const statusCls = (s) => (s === "Printed" ? "bg-green-100 text-green-700" : s === "Not Printed" ? "bg-gray-100 text-gray-600" : "bg-amber-100 text-amber-700");
const pageSize = 20;
// Adds a QR code (data URL of the Student Number) to every card
const withQrCodes = async (cards) =>
    Promise.all((cards || []).map(async (c) => ({
        ...c,
        Qr: c.StudentNumber
            ? await QRCode.toDataURL(String(c.StudentNumber), { errorCorrectionLevel: "M", margin: 0, width: 240 }).catch(() => null)
            : null,
    })));

const GenerateStudentId = () => {
    const [options, setOptions] = useState(null);           // IdCardFiltersDto
    const [calendarId, setCalendarId] = useState(null);
    const [divId, setDivId] = useState("");
    const [levelId, setLevelId] = useState("");
    const [sectionId, setSectionId] = useState("");
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [photoFilter, setPhotoFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [page, setPage] = useState(1);
    const [list, setList] = useState({ Data: [], TotalRecords: 0, WithPhoto: 0, Printed: 0, MatchingIds: [] });
    const [loading, setLoading] = useState(false);
    const [selected, setSelected] = useState(() => new Set());
    const [side, setSide] = useState("BOTH");
    const [notice, setNotice] = useState(null);             // { type, title, message, lines }
    const [captureFor, setCaptureFor] = useState(null);     // student row
    const [captureKey, setCaptureKey] = useState(0);
    const [preview, setPreview] = useState(null);           // { student, card, schoolYear, history, loading }
    const [printJob, setPrintJob] = useState(null);         // { cards, side, schoolYear, batchId, skipped }
    const [confirmJob, setConfirmJob] = useState(null);     // print job waiting for "Did the cards print correctly?"
    const [busy, setBusy] = useState(false);
    const printedRef = useRef(false);
    const printJobRef = useRef(null);
    const loadedCalendarRef = useRef(undefined);   // school year whose filters are loaded

    useEffect(() => { document.title = "Generate Student ID | SRU"; }, []);
    useEffect(() => { printJobRef.current = printJob; }, [printJob]);

    // Filters for the school year (null = active school year)
    useEffect(() => {
        if (calendarId != null && loadedCalendarRef.current === calendarId) return;
        let alive = true;
        (async () => {
            const res = await fetchIdCardFilters(calendarId);
            if (!alive) return;
            if (res.ok) {
                loadedCalendarRef.current = res.data?.CalendarId ?? null;
                setOptions(res.data);
                if (calendarId == null) setCalendarId(res.data?.CalendarId ?? null);
            } else setNotice({ type: "warning", title: "Unable to load the filters", message: res.message });
        })();
        return () => { alive = false; };
    }, [calendarId]);

    const levels = useMemo(() => (options?.Levels || []).filter((l) => !divId || String(l.DivId) === String(divId)), [options, divId]);
    const sections = useMemo(() => (options?.Sections || []).filter((s) =>
        (!levelId || String(s.LevelId) === String(levelId)) && (!divId || String(s.DivId) === String(divId))), [options, divId, levelId]);

    const load = useCallback(async () => {
        if (calendarId == null) return;
        setLoading(true);
        const res = await fetchIdCardStudents({
            calendarId, divId, levelId, sectionId, search: query, photo: photoFilter, status: statusFilter, page, pageSize,
        });
        if (res.ok) setList(res.data || { Data: [], TotalRecords: 0, MatchingIds: [] });
        else setNotice({ type: "warning", title: "Unable to load the students", message: res.message });
        setLoading(false);
    }, [calendarId, divId, levelId, sectionId, query, photoFilter, statusFilter, page]);
    useEffect(() => { load(); }, [load]);

    const changeCalendar = (v) => {
        setCalendarId(Number(v)); setDivId(""); setLevelId(""); setSectionId(""); setPage(1); setSelected(new Set());
    };
    const changeDivision = (v) => { setDivId(v); setLevelId(""); setSectionId(""); setPage(1); };
    const changeLevel = (v) => { setLevelId(v); setSectionId(""); setPage(1); };
    const runSearch = () => { setPage(1); setQuery(search.trim()); };

    // ── selection ──
    const rows = list.Data || [];
    const pageIds = rows.map((r) => r.StudentId);
    const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
    const toggle = (id) => setSelected((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
    const togglePage = () => setSelected((prev) => {
        const n = new Set(prev);
        if (allPageSelected) pageIds.forEach((id) => n.delete(id)); else pageIds.forEach((id) => n.add(id));
        return n;
    });
    const selectAllMatching = () => setSelected(new Set(list.MatchingIds || []));

    // ── preview ──
    const openPreview = async (student) => {
        setPreview({ student, loading: true });
        const [cards, history] = await Promise.all([
            fetchIdCards({ CalendarId: calendarId, StudentIds: [student.StudentId], ForPrint: false }),
            fetchIdCardHistory(student.StudentId),
        ]);
        if (!cards.ok || !cards.data?.Cards?.length) {
            setPreview(null);
            setNotice({ type: "warning", title: "Unable to preview", message: cards.message || cards.data?.Skipped?.[0] || "No card data." });
            return;
        }
        const [card] = await withQrCodes(cards.data.Cards);
        setPreview({ student, card, schoolYear: cards.data.SchoolYear, validUntil: cards.data.ValidUntil, history: history.ok ? history.data || [] : [], loading: false });
    };

    // ── printing ──
    const startPrint = async (ids) => {
        if (busy) return;
        if (!ids.length) { setNotice({ type: "warning", title: "No students selected", message: "Tick the students whose IDs you want to print." }); return; }
        if (ids.length > ID_CARD_BATCH_MAX) {
            setNotice({ type: "warning", title: "Too many cards", message: `You can print up to ${ID_CARD_BATCH_MAX} cards at a time. ${ids.length} are selected.` });
            return;
        }
        setBusy(true);
        const res = await fetchIdCards({ CalendarId: calendarId, StudentIds: ids, ForPrint: true, Side: side });
        if (!res.ok) { setBusy(false); setNotice({ type: "warning", title: "Unable to print", message: res.message }); return; }
        const data = res.data || {};
        if (!data.Cards?.length) {
            setBusy(false);
            setNotice({ type: "warning", title: "Nothing to print", message: "None of the selected students can be printed yet.", lines: data.Skipped });
            return;
        }
        const cards = await withQrCodes(data.Cards);
        printedRef.current = false;
        setPrintJob({ cards, side: data.Side || side, schoolYear: data.SchoolYear, validUntil: data.ValidUntil, batchId: data.BatchId, skipped: data.Skipped || [] });
    };

    // Called by the print sheet once every image has loaded
    const doPrint = useCallback(() => {
        if (printedRef.current) return;
        printedRef.current = true;
        let finished = false;
        const done = () => {
            if (finished) return;
            finished = true;
            window.removeEventListener("afterprint", done);
            const job = printJobRef.current;
            setPrintJob(null);
            setBusy(false);
            if (job) setConfirmJob(job);
        };
        window.addEventListener("afterprint", done);
        window.print();
        // window.print() returns when the dialog closes; the timer covers browsers that never fire afterprint
        setTimeout(done, 500);
    }, []);

    const answerPrint = async (printed) => {
        const job = confirmJob;
        if (!job) return;
        setConfirmJob(null);
        const res = await saveIdCardPrintResult(job.batchId, printed);
        setNotice(res.ok
            ? { type: printed ? "success" : "warning", title: printed ? "Marked as printed" : "Not marked as printed", message: res.message, lines: job.skipped?.length ? ["Skipped:", ...job.skipped] : null }
            : { type: "warning", title: "Unable to save the print result", message: res.message });
        if (printed && res.ok) setSelected((prev) => { const n = new Set(prev); job.cards.forEach((c) => n.delete(c.StudentId)); return n; });
        load();
    };

    const onPhotoSaved = () => {
        const name = captureFor?.FullName;
        setCaptureFor(null);
        setNotice({ type: "success", title: "Photo saved", message: `The ID photo of ${toTitleCase(name || "the student")} was saved.` });
        load();
    };

    const pages = Math.max(1, Math.ceil((list.TotalRecords || 0) / pageSize));
    const selectedCount = selected.size;

    return (
        <div className="flex-1 h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4">
                <Breadcrumb items={[{ label: "Dashboard", href: "/sru/dashboard" }, { label: "Generate Student ID", href: "/sru/generate-student-id" }]} />
                <h2 className="text-sm font-bold text-black mt-2">Generate Student ID</h2>
            </div>
            <hr className="border-t border-gray-400 my-2" />
            <h2 className="text-2xl font-bold text-green-500 text-center mb-4">Generate Student ID</h2>

            {/* Filters */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 mb-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">School Year</label>
                        <select className={inputCls} value={calendarId ?? ""} onChange={(e) => changeCalendar(e.target.value)}>
                            {(options?.SchoolYears || []).map((y) => <option key={y.Id} value={y.Id}>{y.Label}{y.IsActive ? " (Active)" : ""}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Division</label>
                        <select className={inputCls} value={divId} onChange={(e) => changeDivision(e.target.value)}>
                            <option value="">All divisions</option>
                            {(options?.Divisions || []).map((d) => <option key={d.Id} value={d.Id}>{d.Label}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Level</label>
                        <select className={inputCls} value={levelId} onChange={(e) => changeLevel(e.target.value)}>
                            <option value="">All levels</option>
                            {levels.map((l) => <option key={l.Id} value={l.Id}>{l.Label}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Section</label>
                        <select className={inputCls} value={sectionId} onChange={(e) => { setSectionId(e.target.value); setPage(1); }}>
                            <option value="">All sections</option>
                            {sections.map((s) => <option key={s.Id} value={s.Id}>{s.Label}</option>)}
                        </select>
                    </div>
                </div>
                <div className="flex flex-wrap items-end gap-3 mt-3">
                    <div className="flex-1 min-w-[240px]">
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Search</label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                            <input className={`${inputCls} pl-9`} placeholder="Student name or student number" value={search}
                                onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") runSearch(); }} />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Photo</label>
                        <select className={inputCls} value={photoFilter} onChange={(e) => { setPhotoFilter(e.target.value); setPage(1); }}>
                            <option value="">All</option><option value="captured">Captured</option><option value="missing">Missing</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">ID Status</label>
                        <select className={inputCls} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                            <option value="">All</option><option value="printed">Printed</option><option value="notprinted">Not printed</option>
                        </select>
                    </div>
                    <button className={`${btnCls} bg-green-600 text-white hover:bg-green-700`} onClick={runSearch}><Search size={16} /> Search</button>
                    <button className={`${btnCls} bg-gray-100 text-gray-700 hover:bg-gray-200`} onClick={load}>
                        <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
                    </button>
                </div>
            </div>

            {/* Printing */}
            <div className="grid lg:grid-cols-[1fr_auto] gap-4 mb-4">
                <div className="bg-green-50 border border-green-400 text-green-800 px-4 py-3 rounded-lg text-sm">
                    <p className="font-semibold flex items-center gap-2"><Printer size={16} /> Before you print</p>
                    <ul className="list-disc pl-5 mt-1 space-y-0.5 text-xs">
                        <li>In the print dialog, choose the <strong>ID card printer</strong> and the card paper size (CR80, 54 × 86 mm).</li>
                        <li>Set <strong>Margins: None</strong>, <strong>Scale: 100%</strong>, turn <strong>off Headers and footers</strong> and turn <strong>on Background graphics</strong>.</li>
                        <li>Two-sided printer: choose <strong>Both Sides</strong> and <strong>Flip on long edge</strong>.</li>
                        <li>Single-sided printer: print <strong>Front Only</strong>, put the cards back in the tray in the same order, then print <strong>Back Only</strong>.</li>
                        <li>After the dialog closes you will be asked whether the cards printed correctly. Only “Yes” marks them as Printed.</li>
                    </ul>
                </div>
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex flex-col gap-3 min-w-[260px]">
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Print</label>
                        <div className="grid grid-cols-3 rounded-lg overflow-hidden border border-gray-300">
                            {SIDES.map((s) => (
                                <button key={s.value} type="button" onClick={() => setSide(s.value)}
                                    className={`px-2 py-2 text-xs font-semibold ${side === s.value ? "bg-green-600 text-white" : "bg-white text-gray-700 hover:bg-gray-50"}`}>
                                    {s.label}
                                </button>
                            ))}
                        </div>
                    </div>
                    <button className={`${btnCls} justify-center bg-green-700 text-white hover:bg-green-800`} disabled={busy || selectedCount === 0}
                        onClick={() => startPrint(Array.from(selected))}>
                        {busy ? <RefreshCw size={16} className="animate-spin" /> : <Printer size={16} />} Print Selected IDs ({selectedCount})
                    </button>
                    <p className="text-[11px] text-gray-500 text-center">Up to {ID_CARD_BATCH_MAX} cards per print. Students without a photo are skipped.</p>
                </div>
            </div>

            {/* Students */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-gray-200 text-sm">
                    <span className="text-gray-600">
                        {list.TotalRecords || 0} student(s) · {list.WithPhoto || 0} with photo · {list.Printed || 0} printed
                        {options?.SchoolYear ? ` · S.Y. ${options.SchoolYear}` : ""}
                    </span>
                    <span className="flex items-center gap-3">
                        {selectedCount > 0 && <span className="text-green-700 font-semibold">{selectedCount} selected</span>}
                        {(list.MatchingIds?.length || 0) > 0 && selectedCount < list.MatchingIds.length && (
                            <button className="text-green-700 hover:underline" onClick={selectAllMatching}>Select all {list.MatchingIds.length} matching</button>
                        )}
                        {selectedCount > 0 && <button className="text-red-600 hover:underline" onClick={() => setSelected(new Set())}>Clear</button>}
                    </span>
                </div>
                <table className="w-full text-sm">
                    <thead className="bg-green-600 text-white text-xs uppercase">
                        <tr>
                            <th className="px-3 py-3 w-10"><input type="checkbox" className="accent-green-700" checked={allPageSelected} onChange={togglePage} aria-label="Select page" /></th>
                            <th className="px-3 py-3 text-left">Student No.</th>
                            <th className="px-3 py-3 text-left">Full Name</th>
                            <th className="px-3 py-3 text-left">Division</th>
                            <th className="px-3 py-3 text-left">Level</th>
                            <th className="px-3 py-3 text-left">Section</th>
                            <th className="px-3 py-3 text-left">Photo Status</th>
                            <th className="px-3 py-3 text-left">ID Status</th>
                            <th className="px-3 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((r) => (
                            <tr key={r.StudentId} className={`border-t border-gray-100 hover:bg-green-50 ${selected.has(r.StudentId) ? "bg-green-50/60" : ""}`}>
                                <td className="px-3 py-2 text-center"><input type="checkbox" className="accent-green-700" checked={selected.has(r.StudentId)} onChange={() => toggle(r.StudentId)} aria-label={`Select ${r.FullName}`} /></td>
                                <td className="px-3 py-2 font-mono text-xs">{r.StudentNumber || <span className="text-red-500">None</span>}</td>
                                <td className="px-3 py-2">{toTitleCase(r.FullName)}</td>
                                <td className="px-3 py-2">{r.DivisionName || "—"}</td>
                                <td className="px-3 py-2">{r.LevelName || "—"}</td>
                                <td className="px-3 py-2">{r.SectionName || "—"}</td>
                                <td className="px-3 py-2">
                                    {r.HasPhoto
                                        ? <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700" title={`Saved ${day(r.PhotoDate)}`}>Captured</span>
                                        : <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-600">Missing</span>}
                                </td>
                                <td className="px-3 py-2">
                                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusCls(r.IdStatus)}`}>{r.IdStatus}</span>
                                    {r.LastPrintedAt && <div className="text-[11px] text-gray-500 mt-0.5">{day(r.LastPrintedAt)}{r.LastPrintedBy ? ` · ${toTitleCase(r.LastPrintedBy)}` : ""}</div>}
                                </td>
                                <td className="px-3 py-2 text-right whitespace-nowrap">
                                    <button className="inline-flex items-center gap-1 text-green-700 font-semibold mr-3" onClick={() => { setCaptureKey((k) => k + 1); setCaptureFor(r); }}><Camera size={14} /> Capture Photo</button>
                                    <button className="inline-flex items-center gap-1 text-blue-700 font-semibold mr-3" onClick={() => openPreview(r)}><Eye size={14} /> Preview ID</button>
                                    <button className="inline-flex items-center gap-1 text-gray-800 font-semibold disabled:opacity-40" disabled={busy || !r.HasPhoto}
                                        title={r.HasPhoto ? "" : "Capture a photo first"} onClick={() => startPrint([r.StudentId])}><Printer size={14} /> Print ID</button>
                                </td>
                            </tr>
                        ))}
                        {!loading && rows.length === 0 && (
                            <tr><td colSpan={9} className="px-4 py-10 text-center text-gray-500">No students found. Only students assigned to a section in the selected school year are listed.</td></tr>
                        )}
                    </tbody>
                </table>
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 text-sm text-gray-600">
                    <span>{list.TotalRecords || 0} student(s)</span>
                    <div className="flex items-center gap-2">
                        <button className="px-3 py-1 rounded bg-gray-100 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
                        <span>Page {page} of {pages}</span>
                        <button className="px-3 py-1 rounded bg-gray-100 disabled:opacity-40" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
                    </div>
                </div>
            </div>

            {/* Capture photo */}
            <ModalComponent
                isOpen={!!captureFor}
                onClose={() => setCaptureFor(null)}
                title="Capture ID Photo"
                size="w-[760px] max-w-[95vw]"
                body={captureFor && (
                    <StudentIdPhotoCaptureComponent
                        key={captureKey}
                        student={captureFor}
                        calendarId={calendarId}
                        onSaved={onPhotoSaved}
                        onError={(message) => setNotice({ type: "warning", title: "Unable to save the photo", message })}
                    />
                )}
                buttons={[{ label: "Close", type: "red", onClick: () => setCaptureFor(null) }]}
            />

            {/* Preview */}
            <ModalComponent
                isOpen={!!preview}
                onClose={() => setPreview(null)}
                title="ID Card Preview"
                size="w-[720px] max-w-[95vw]"
                body={preview && (preview.loading ? (
                    <div className="py-10 flex flex-col items-center gap-2 text-gray-500"><RefreshCw className="animate-spin" /> Loading the card...</div>
                ) : (
                    <div className="space-y-4">
                        <div className="flex flex-wrap justify-center gap-6">
                            <div><p className="text-xs font-semibold text-gray-500 mb-1">Front</p><div className="shadow-lg rounded-md overflow-hidden border border-gray-200"><IdCardFront card={preview.card} schoolYear={preview.schoolYear} /></div></div>
                            <div><p className="text-xs font-semibold text-gray-500 mb-1">Back</p><div className="shadow-lg rounded-md overflow-hidden border border-gray-200"><IdCardBack card={preview.card} schoolYear={preview.schoolYear} validUntil={preview.validUntil} /></div></div>
                        </div>
                        {!preview.card.Photo && <p className="text-xs text-red-600">This student has no photo yet. Capture one before printing.</p>}
                        <div className="text-left">
                            <p className="text-xs font-semibold text-gray-700 mb-1">History</p>
                            {preview.history?.length ? (
                                <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-lg">
                                    <table className="w-full text-xs">
                                        <tbody>
                                            {preview.history.map((h) => (
                                                <tr key={h.LogId} className="border-t border-gray-100 first:border-t-0">
                                                    <td className="px-2 py-1 whitespace-nowrap text-gray-500">{dateTime(h.DatePerformed)}</td>
                                                    <td className="px-2 py-1 font-semibold">{ACTION_LABELS[h.Action] || h.Action}{h.PrintSide ? ` · ${sideLabel(h.PrintSide)}` : ""}</td>
                                                    <td className="px-2 py-1">{h.SchoolYear ? `S.Y. ${h.SchoolYear}` : ""}</td>
                                                    <td className="px-2 py-1">{h.PerformedBy ? toTitleCase(h.PerformedBy) : "—"}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : <p className="text-xs text-gray-500">No photo or print history yet.</p>}
                        </div>
                    </div>
                ))}
                buttons={[
                    { label: "Close", type: "red", onClick: () => setPreview(null) },
                    {
                        label: `Print ID (${sideLabel(side)})`, type: "green", disabled: !preview?.card?.Photo || busy,
                        onClick: () => { const id = preview?.student?.StudentId; setPreview(null); if (id) startPrint([id]); },
                    },
                ]}
            />

            {/* Did the cards print correctly? */}
            <ModalComponent
                isOpen={!!confirmJob}
                onClose={() => undefined}
                showCloseButton={false}
                title="Did the cards print correctly?"
                body={confirmJob && (
                    <div className="flex flex-col items-center gap-3 text-sm text-gray-700">
                        <IdCard size={44} className="text-green-600" />
                        <p>{confirmJob.cards.length} card(s), {sideLabel(confirmJob.side).toLowerCase()}.</p>
                        <p className="text-xs text-gray-500">Choose Yes only if every card came out clean. Choose No if the print was cancelled or failed; the cards stay Not Printed.</p>
                    </div>
                )}
                buttons={[
                    { label: "No", type: "red", onClick: () => answerPrint(false) },
                    { label: "Yes, printed", type: "green", onClick: () => answerPrint(true) },
                ]}
            />

            <ModalComponent
                isOpen={!!notice}
                onClose={() => setNotice(null)}
                title={notice?.title || ""}
                body={<div className="flex flex-col items-center gap-3">
                    {notice?.type === "success" ? <CheckCircle2 size={44} className="text-green-600" /> : <AlertTriangle size={44} className="text-yellow-500" />}
                    <p className="text-sm text-gray-700">{notice?.message}</p>
                    {notice?.lines?.length > 0 && (
                        <ul className="text-xs text-left text-gray-600 max-h-40 overflow-y-auto w-full bg-gray-50 rounded p-2 space-y-0.5">
                            {notice.lines.map((l, i) => <li key={i}>{l}</li>)}
                        </ul>
                    )}
                </div>}
                buttons={[{ label: "OK", type: notice?.type === "success" ? "green" : "yellow", onClick: () => setNotice(null) }]}
            />

            {printJob && <IdCardPrintSheet cards={printJob.cards} side={printJob.side} schoolYear={printJob.schoolYear} validUntil={printJob.validUntil} onReady={doPrint} />}
        </div>
    );
};

export default GenerateStudentId;
