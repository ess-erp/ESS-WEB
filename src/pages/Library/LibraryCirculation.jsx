import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, BellRing, BookOpen, CheckCircle2, RefreshCw, RotateCcw, Search, Settings, Trash2, UserSearch, X } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import {
    libraryDashboard, libraryBooks, libraryLookupStudent, libraryBorrow, libraryReturn, libraryBorrows,
    libraryRemindOne, libraryRemindAll, librarySettings, librarySaveSettings,
} from "../../states/LibraryState/Action";

const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent";
const labelCls = "block text-xs font-semibold text-gray-700 mb-1";
const day = (d) => (d ? new Date(d).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : "—");
const dt = (d) => (d ? new Date(d).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
const Badge = ({ cls, children }) => <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>{children}</span>;

const statusBadge = (b) => {
    if (b.Status === "Overdue") return <Badge cls="bg-red-100 text-red-700">Overdue · {b.DaysOverdue}d</Badge>;
    if (b.Status === "Borrowed" && b.DueToday) return <Badge cls="bg-yellow-100 text-yellow-700">Due today</Badge>;
    if (b.Status === "Borrowed") return <Badge cls="bg-blue-100 text-blue-700">Borrowed</Badge>;
    if (b.Status === "Lost") return <Badge cls="bg-gray-200 text-gray-700">Lost</Badge>;
    return <Badge cls="bg-green-100 text-green-700">Returned{b.ReturnCondition === "Damaged" ? " (damaged)" : ""}</Badge>;
};

const Notice = ({ notice, onClose }) => (
    <ModalComponent
        isOpen={!!notice} onClose={onClose} title={notice?.title || ""}
        body={<div className="flex flex-col items-center gap-3">
            {notice?.type === "success" ? <CheckCircle2 size={44} className="text-green-600" /> : <AlertTriangle size={44} className="text-yellow-500" />}
            <p className="text-sm text-gray-700">{notice?.message}</p></div>}
        buttons={[{ label: "OK", type: notice?.type === "success" ? "green" : "yellow", onClick: onClose }]}
    />
);

const LibraryCirculation = () => {
    const [dash, setDash] = useState(null);
    const [notice, setNotice] = useState(null);
    const [listKey, setListKey] = useState(0);        // bumped to reload the borrowed list
    const [showSettings, setShowSettings] = useState(false);
    const [busy, setBusy] = useState(false);

    useEffect(() => { document.title = "Circulation | Library"; }, []);

    const loadDash = useCallback(async () => {
        const res = await libraryDashboard();
        if (res.ok) setDash(res.data);
    }, []);
    useEffect(() => { loadDash(); }, [loadDash, listKey]);

    const refreshAll = () => setListKey((k) => k + 1);

    const remindAll = async () => {
        if (busy) return;
        setBusy(true);
        const res = await libraryRemindAll();
        setBusy(false);
        setNotice(res.ok ? { type: "success", title: "Overdue reminders", message: res.data?.Message } : { type: "warning", title: "Unable to send", message: res.message });
        refreshAll();
    };

    const cards = dash ? [
        ["Titles", dash.Titles, "text-gray-800"], ["Copies available", `${dash.AvailableCopies} / ${dash.TotalCopies}`, "text-green-700"],
        ["Borrowed now", dash.BorrowedNow, "text-blue-700"], ["Due today", dash.DueToday, "text-yellow-600"],
        ["Overdue", dash.OverdueNow, "text-red-600"], ["Reminded today", dash.RemindersSentToday, "text-gray-600"],
    ] : [];

    return (
        <div className="flex-1 h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4 flex items-center">
                <Breadcrumb items={[{ label: "Library", href: "/library/circulation" }, { label: "Circulation", href: "/library/circulation" }]} />
                <button onClick={() => setShowSettings(true)} className="ml-auto flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-50"><Settings size={16} /> Library settings</button>
            </div>
            <h2 className="text-2xl font-bold text-green-500 text-center mb-4">Library Circulation</h2>

            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-4">
                {cards.map(([label, value, cls]) => (
                    <div key={label} className="bg-white rounded-xl border border-gray-200 p-4"><p className="text-xs uppercase font-semibold text-gray-500">{label}</p><p className={`text-2xl font-bold ${cls}`}>{value}</p></div>
                ))}
            </div>

            <BorrowPanel onDone={(res) => { setNotice(res); refreshAll(); }} />

            <BorrowedList reloadKey={listKey} onNotice={setNotice} onChanged={refreshAll} remindAll={remindAll} remindBusy={busy} overdueCount={dash?.OverdueNow || 0} />

            {showSettings && <SettingsModal onClose={() => setShowSettings(false)} onSaved={(msg) => { setShowSettings(false); setNotice({ type: "success", title: "Settings saved", message: msg }); }} />}
            <Notice notice={notice} onClose={() => setNotice(null)} />
        </div>
    );
};

// ── Borrow: enter Student Number, confirm, pick available books ──────────────────
const BorrowPanel = ({ onDone }) => {
    const [number, setNumber] = useState("");
    const [student, setStudent] = useState(null);
    const [lookupError, setLookupError] = useState("");
    const [search, setSearch] = useState("");
    const [books, setBooks] = useState([]);
    const [picked, setPicked] = useState([]);
    const [busy, setBusy] = useState(false);
    const [confirm, setConfirm] = useState(false);
    const numberRef = useRef(null);

    const lookup = async () => {
        const n = number.trim();
        if (!n || busy) return;
        setBusy(true); setLookupError(""); setPicked([]);
        const res = await libraryLookupStudent(n);
        setBusy(false);
        if (res.ok) setStudent(res.data); else { setStudent(null); setLookupError(res.message); }
    };

    // Only books with an available copy can be picked
    useEffect(() => {
        if (!student) { setBooks([]); return undefined; }
        const t = setTimeout(async () => {
            const res = await libraryBooks({ page: 1, pageSize: 20, search: search.trim(), availableOnly: true });
            if (res.ok) setBooks(res.data?.Data || []);
        }, 250);
        return () => clearTimeout(t);
    }, [search, student]);

    const reset = () => { setStudent(null); setNumber(""); setPicked([]); setSearch(""); setLookupError(""); setTimeout(() => numberRef.current?.focus(), 50); };

    const heldIds = new Set((student?.ActiveBorrows || []).map((b) => b.BookId));
    const toggle = (b) => {
        if (picked.some((p) => p.BookId === b.BookId)) setPicked(picked.filter((p) => p.BookId !== b.BookId));
        else if (picked.length < (student?.RemainingSlots || 0)) setPicked([...picked, b]);
    };

    const save = async () => {
        setConfirm(false);
        if (busy || picked.length === 0) return;
        setBusy(true);
        const res = await libraryBorrow(student.StudentNumber, picked.map((p) => p.BookId));
        setBusy(false);
        if (res.ok) { onDone({ type: "success", title: "Books lent", message: res.data?.Message }); reset(); }
        else { onDone({ type: "warning", title: "Unable to lend", message: res.message }); lookup(); }
    };

    const dueDate = student ? new Date(Date.now() + student.LoanDays * 86400000) : null;

    return (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm mb-4 overflow-hidden">
            <div className="px-4 py-3 bg-green-600 text-white font-bold text-sm flex items-center gap-2"><BookOpen size={16} /> Borrow books</div>
            <div className="p-4 space-y-4">
                <div className="flex flex-wrap items-end gap-3">
                    <div className="w-72"><label className={labelCls}>Student Number</label>
                        <input ref={numberRef} autoFocus className={inputCls} value={number} placeholder="Type or scan the Student Number"
                            onChange={(e) => setNumber(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") lookup(); }} disabled={!!student} /></div>
                    {!student
                        ? <button disabled={busy || !number.trim()} onClick={lookup} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 disabled:bg-gray-300"><UserSearch size={16} /> {busy ? "Looking up..." : "Find student"}</button>
                        : <button onClick={reset} className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-200"><X size={16} /> Different student</button>}
                    {lookupError && <p className="text-sm text-red-600">{lookupError}</p>}
                </div>

                {student && (
                    <>
                        <div className={`rounded-xl border p-4 grid grid-cols-2 md:grid-cols-5 gap-3 text-sm ${student.CanBorrow ? "border-green-300 bg-green-50" : "border-red-300 bg-red-50"}`}>
                            <div className="col-span-2"><p className="text-xs text-gray-500">Student</p><p className="text-lg font-bold">{student.FullName}</p><p className="font-mono text-xs text-gray-500">{student.StudentNumber}</p></div>
                            <div><p className="text-xs text-gray-500">Grade / Year</p><p className="font-semibold">{student.LevelName || "—"}</p></div>
                            <div><p className="text-xs text-gray-500">Section</p><p className="font-semibold">{student.SectionName || "—"}</p></div>
                            <div><p className="text-xs text-gray-500">Borrowed</p><p className="font-semibold">{student.ActiveCount} of {student.MaxBooks}{student.OverdueCount > 0 && <span className="text-red-600"> · {student.OverdueCount} overdue</span>}</p></div>
                            {!student.CanBorrow && <p className="col-span-full text-red-700 font-semibold flex items-center gap-2"><AlertTriangle size={16} /> {student.BlockReason}</p>}
                        </div>

                        {student.ActiveBorrows.length > 0 && (
                            <div className="text-xs text-gray-600">
                                <p className="font-semibold mb-1">Currently borrowed:</p>
                                <ul className="space-y-1">{student.ActiveBorrows.map((b) => <li key={b.BorrowId} className="flex items-center gap-2">{statusBadge(b)} {b.Title} · due {day(b.DueDate)}</li>)}</ul>
                            </div>
                        )}

                        {student.CanBorrow && (
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                                <div className="lg:col-span-2">
                                    <div className="relative mb-2"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                        <input className={`${inputCls} pl-9`} placeholder="Search available books by title, author, ISBN, accession no. or category" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
                                    <div className="border border-gray-200 rounded-lg max-h-72 overflow-y-auto">
                                        <table className="w-full text-xs">
                                            <thead className="bg-gray-100 sticky top-0 uppercase text-gray-600"><tr><th className="p-2" /><th className="p-2 text-left">Accession</th><th className="p-2 text-left">Title</th><th className="p-2 text-left">Author</th><th className="p-2 text-left">Shelf</th><th className="p-2 text-right">Available</th></tr></thead>
                                            <tbody>
                                                {books.map((b) => {
                                                    const sel = picked.some((p) => p.BookId === b.BookId);
                                                    const held = heldIds.has(b.BookId);
                                                    const full = !sel && picked.length >= student.RemainingSlots;
                                                    return (
                                                        <tr key={b.BookId} className={`border-t border-gray-100 ${sel ? "bg-green-50" : ""} ${held || full ? "opacity-50" : "cursor-pointer hover:bg-green-50"}`} onClick={() => { if (!held && !full) toggle(b); }}>
                                                            <td className="p-2"><input type="checkbox" readOnly checked={sel} disabled={held || full} /></td>
                                                            <td className="p-2 font-mono">{b.AccessionNo}</td><td className="p-2 font-semibold">{b.Title}{held && <span className="text-orange-600 font-normal"> (already borrowed)</span>}</td>
                                                            <td className="p-2">{b.Author || "—"}</td><td className="p-2">{b.ShelfLocation || "—"}</td><td className="p-2 text-right font-semibold text-green-700">{b.AvailableCopies}</td>
                                                        </tr>
                                                    );
                                                })}
                                                {books.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-400">No available books match</td></tr>}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                                <div className="bg-gray-50 rounded-xl p-4 text-sm flex flex-col">
                                    <p className="font-semibold mb-2">Selected ({picked.length} of {student.RemainingSlots} allowed)</p>
                                    <ul className="space-y-1 flex-1">{picked.map((p) => <li key={p.BookId} className="flex items-center gap-2"><button onClick={() => toggle(p)} className="text-red-500"><Trash2 size={14} /></button>{p.Title}</li>)}</ul>
                                    <p className="text-xs text-gray-600 mt-3">Due date: <b>{dueDate ? day(dueDate) : "—"}</b> ({student.LoanDays} days)</p>
                                    <button disabled={busy || picked.length === 0} onClick={() => setConfirm(true)} className="mt-3 px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 disabled:bg-gray-300">{busy ? "Saving..." : "Lend selected books"}</button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
            <ModalComponent
                isOpen={confirm} onClose={() => setConfirm(false)} title="Lend these books?"
                body={<div className="text-left text-sm space-y-2"><p>{student?.FullName} ({student?.StudentNumber})</p>
                    <ul className="list-disc pl-5">{picked.map((p) => <li key={p.BookId}>{p.Title}</li>)}</ul>
                    <p>Due on <b>{dueDate ? day(dueDate) : ""}</b>.</p></div>}
                buttons={[{ label: "Cancel", type: "red", onClick: () => setConfirm(false) }, { label: "Lend", type: "green", onClick: save }]}
            />
        </div>
    );
};

// ── Borrowed / overdue / returned list with Return and Remind ───────────────────
const BorrowedList = ({ reloadKey, onNotice, onChanged, remindAll, remindBusy, overdueCount }) => {
    const [status, setStatus] = useState("active");
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);
    const [data, setData] = useState({ Data: [], TotalRecords: 0 });
    const [loading, setLoading] = useState(false);
    const [returning, setReturning] = useState(null);
    const [acting, setActing] = useState(null);
    const pageSize = 15;

    const load = useCallback(async () => {
        setLoading(true);
        const res = await libraryBorrows({ page, pageSize, search: query, status });
        if (res.ok) setData(res.data); else onNotice({ type: "warning", title: "Unable to load", message: res.message });
        setLoading(false);
    }, [page, query, status, onNotice]);
    useEffect(() => { load(); }, [load, reloadKey]);

    const remind = async (b) => {
        if (acting) return;
        setActing(b.BorrowId);
        const res = await libraryRemindOne(b.BorrowId);
        setActing(null);
        onNotice(res.ok ? { type: res.data?.Sent ? "success" : "warning", title: "Reminder", message: res.data?.Message } : { type: "warning", title: "Unable to send", message: res.message });
        load();
    };

    const tabs = [["active", "Borrowed now"], ["overdue", "Overdue"], ["duetoday", "Due today"], ["returned", "Returned"], ["lost", "Lost"], ["all", "All"]];
    const pages = Math.max(1, Math.ceil((data.TotalRecords || 0) / pageSize));

    return (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-6">
            <div className="px-4 py-3 border-b border-gray-200 flex flex-wrap items-center gap-2">
                {tabs.map(([v, l]) => (
                    <button key={v} onClick={() => { setStatus(v); setPage(1); }} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${status === v ? "bg-green-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>
                        {l}{v === "overdue" && overdueCount > 0 ? ` (${overdueCount})` : ""}</button>
                ))}
                <div className="relative ml-auto w-64"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                    <input className={`${inputCls} pl-8 py-1.5`} placeholder="Student no., name, title" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); setQuery(search); } }} /></div>
                <button onClick={load} className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200"><RefreshCw size={14} className={loading ? "animate-spin" : ""} /></button>
                <button disabled={remindBusy || overdueCount === 0} onClick={remindAll} className="flex items-center gap-1 px-3 py-1.5 bg-red-600 text-white text-xs font-semibold rounded-lg hover:bg-red-700 disabled:bg-gray-300"><BellRing size={14} /> {remindBusy ? "Sending..." : "Remind all overdue"}</button>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="bg-green-600 text-white text-xs uppercase"><tr>
                        <th className="px-3 py-2 text-left">Student</th><th className="px-3 py-2 text-left">Book</th><th className="px-3 py-2 text-left">Borrowed</th><th className="px-3 py-2 text-left">Due</th>
                        <th className="px-3 py-2 text-left">Returned</th><th className="px-3 py-2 text-left">Status</th><th className="px-3 py-2 text-left">Last reminder</th><th className="px-3 py-2" /></tr></thead>
                    <tbody>
                        {data.Data.map((b) => (
                            <tr key={b.BorrowId} className={`border-t border-gray-100 ${b.Status === "Overdue" ? "bg-red-50" : ""}`}>
                                <td className="px-3 py-2"><p className="font-semibold">{b.StudentName}</p><p className="text-xs text-gray-500"><span className="font-mono">{b.StudentNumber}</span>{b.LevelName ? ` · ${b.LevelName}` : ""}{b.SectionName ? ` · ${b.SectionName}` : ""}</p></td>
                                <td className="px-3 py-2"><p className="font-medium">{b.Title}</p><p className="text-xs text-gray-500 font-mono">{b.AccessionNo}</p></td>
                                <td className="px-3 py-2 whitespace-nowrap">{day(b.BorrowDate)}</td>
                                <td className={`px-3 py-2 whitespace-nowrap ${b.Status === "Overdue" ? "text-red-700 font-semibold" : ""}`}>{day(b.DueDate)}</td>
                                <td className="px-3 py-2 whitespace-nowrap">{day(b.ReturnDate)}{b.ReturnRemarks && <p className="text-xs text-gray-500 max-w-[160px] truncate" title={b.ReturnRemarks}>{b.ReturnRemarks}</p>}</td>
                                <td className="px-3 py-2">{statusBadge(b)}</td>
                                <td className="px-3 py-2 text-xs whitespace-nowrap">{b.LastReminderAt ? dt(b.LastReminderAt) : "—"}</td>
                                <td className="px-3 py-2 text-right whitespace-nowrap">
                                    {(b.Status === "Borrowed" || b.Status === "Overdue") && (
                                        <button onClick={() => setReturning(b)} className="inline-flex items-center gap-1 px-2 py-1 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700 mr-2"><RotateCcw size={12} /> Return</button>
                                    )}
                                    {b.Status === "Overdue" && (
                                        <button disabled={!!acting || b.RemindedToday} title={b.RemindedToday ? "Already reminded today" : "Send reminder now"} onClick={() => remind(b)}
                                            className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-red-300 text-red-600 text-xs font-semibold rounded-lg hover:bg-red-50 disabled:opacity-40"><BellRing size={12} /> {b.RemindedToday ? "Reminded" : "Remind"}</button>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {!loading && data.Data.length === 0 && <tr><td colSpan={8} className="px-4 py-10 text-center text-gray-400">Nothing to show</td></tr>}
                    </tbody>
                </table>
            </div>
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 text-sm text-gray-600">
                <span>{data.TotalRecords} record(s)</span>
                <div className="flex items-center gap-2">
                    <button className="px-3 py-1 rounded bg-gray-100 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
                    <span>Page {page} of {pages}</span>
                    <button className="px-3 py-1 rounded bg-gray-100 disabled:opacity-40" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
                </div>
            </div>
            {returning && <ReturnModal borrow={returning} onClose={() => setReturning(null)} onDone={(res) => {
                setReturning(null);
                onNotice(res.ok ? { type: "success", title: "Book returned", message: res.message } : { type: "warning", title: "Unable to return", message: res.message });
                if (res.ok) onChanged();
            }} />}
        </div>
    );
};

const ReturnModal = ({ borrow, onClose, onDone }) => {
    const [condition, setCondition] = useState("Good");
    const [remove, setRemove] = useState(false);
    const [remarks, setRemarks] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const submit = async () => {
        if (busy) return;
        if (condition !== "Good" && !remarks.trim()) { setError("Describe the damage or loss in the remarks."); return; }
        setBusy(true);
        const res = await libraryReturn(borrow.BorrowId, { Condition: condition, RemoveFromCirculation: condition === "Damaged" && remove, Remarks: remarks.trim() });
        setBusy(false);
        if (!res.ok) { setError(res.message); return; }
        onDone({ ok: true, message: res.data?.Message });
    };

    return (
        <ModalComponent
            isOpen onClose={onClose} title="Return Book" size="w-full max-w-lg"
            body={
                <div className="text-left text-sm space-y-3">
                    <div className="bg-gray-50 rounded-lg p-3"><p className="font-semibold">{borrow.Title}</p>
                        <p className="text-xs text-gray-500">{borrow.StudentName} · {borrow.StudentNumber} · due {day(borrow.DueDate)}{borrow.DaysOverdue > 0 && <span className="text-red-600 font-semibold"> · {borrow.DaysOverdue} day(s) overdue</span>}</p></div>
                    <div className="grid grid-cols-3 gap-2">
                        {[["Good", "Good condition"], ["Damaged", "Damaged"], ["Lost", "Lost"]].map(([v, l]) => (
                            <button key={v} onClick={() => { setCondition(v); setError(""); }} className={`py-2 rounded-lg text-xs font-semibold border ${condition === v ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-700 border-gray-300"}`}>{l}</button>
                        ))}
                    </div>
                    {condition === "Damaged" && (
                        <label className="flex items-center gap-2 text-xs text-gray-700"><input type="checkbox" checked={remove} onChange={(e) => setRemove(e.target.checked)} /> Too damaged to lend again (remove this copy from the collection)</label>
                    )}
                    {condition === "Lost" && <p className="text-xs text-orange-700 bg-orange-50 rounded-lg p-2">The copy is removed from the collection (total copies go down by 1).</p>}
                    <div><label className={labelCls}>Remarks{condition !== "Good" ? " *" : ""}</label><input className={inputCls} maxLength={300} value={remarks} onChange={(e) => setRemarks(e.target.value)} /></div>
                    {error && <p className="text-xs text-red-600">{error}</p>}
                </div>
            }
            buttons={[{ label: "Cancel", type: "red", onClick: onClose }, { label: busy ? "Saving..." : "Confirm return", type: "green", onClick: submit }]}
        />
    );
};

// ── Settings ─────────────────────────────────────────────────────────────────────
const SETTING_LABELS = {
    LoanDays: "Borrowing period (days)", MaxBooksPerStudent: "Max books per student", BlockIfOverdue: "Block borrowing when a book is overdue",
    ReminderHour: "Daily reminder hour (0-23)", ReminderInApp: "Send in-app notification to the student", ReminderEmail: "Email the student", ReminderGuardianEmail: "Also email the guardian",
};
const SettingsModal = ({ onClose, onSaved }) => {
    const [rows, setRows] = useState([]);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    useEffect(() => { librarySettings().then((res) => { if (res.ok) setRows(res.data || []); else setError(res.message); }); }, []);
    const set = (key, value) => setRows(rows.map((r) => (r.SettingKey === key ? { ...r, SettingValue: value } : r)));
    const save = async () => {
        if (busy) return;
        setBusy(true); setError("");
        const res = await librarySaveSettings(rows.map((r) => ({ SettingKey: r.SettingKey, SettingValue: String(r.SettingValue) })));
        setBusy(false);
        if (res.ok) onSaved(res.data?.Message || "Saved."); else setError(res.message);
    };
    return (
        <ModalComponent
            isOpen onClose={onClose} title="Library Settings" size="w-full max-w-lg"
            body={
                <div className="text-left text-sm space-y-3">
                    {rows.map((r) => (
                        <div key={r.SettingKey} className="flex items-center gap-3">
                            <label className="flex-1 text-gray-700">{SETTING_LABELS[r.SettingKey] || r.SettingKey}</label>
                            {r.SettingValue === "Y" || r.SettingValue === "N"
                                ? <input type="checkbox" checked={r.SettingValue === "Y"} onChange={(e) => set(r.SettingKey, e.target.checked ? "Y" : "N")} />
                                : <input type="number" className="w-24 px-2 py-1 border border-gray-300 rounded-lg" value={r.SettingValue} onChange={(e) => set(r.SettingKey, e.target.value)} />}
                        </div>
                    ))}
                    <p className="text-xs text-gray-500">The due date is the borrow date plus the borrowing period, counted in calendar days. Each overdue book is reminded at most once a day per channel.</p>
                    {error && <p className="text-xs text-red-600">{error}</p>}
                </div>
            }
            buttons={[{ label: "Cancel", type: "red", onClick: onClose }, { label: busy ? "Saving..." : "Save", type: "green", onClick: save }]}
        />
    );
};

export default LibraryCirculation;
