import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, IdCard, RefreshCw, Search } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import { sruStudentRfidList, sruAssignRfid, sruUnassignRfid } from "../../states/ClinicState/Action";

const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent";
const day = (d) => (d ? new Date(d).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : "—");

const StudentRfid = () => {
    const [rows, setRows] = useState([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("");
    const [loading, setLoading] = useState(false);
    const [busy, setBusy] = useState(false);
    const [assign, setAssign] = useState(null);        // { student, tag }
    const [unassign, setUnassign] = useState(null);    // student
    const [notice, setNotice] = useState(null);        // { type, title, message }
    const tagRef = useRef(null);
    const pageSize = 15;

    useEffect(() => { document.title = "Student RFID | SRU"; }, []);

    const load = useCallback(async () => {
        setLoading(true);
        const res = await sruStudentRfidList({ page, pageSize, search: query, filter });
        if (res.ok) { setRows(res.data?.Data || []); setTotal(res.data?.TotalRecords || 0); }
        else setNotice({ type: "warning", title: "Unable to load", message: res.message });
        setLoading(false);
    }, [page, query, filter]);

    useEffect(() => { load(); }, [load]);
    useEffect(() => { if (assign) setTimeout(() => tagRef.current?.focus(), 150); }, [assign]);

    const submitAssign = async () => {
        if (busy || !assign?.tag.trim()) return;
        setBusy(true);
        const res = await sruAssignRfid(assign.student.StudentId, assign.tag.trim());
        setBusy(false);
        if (res.ok) { setAssign(null); setNotice({ type: "success", title: "RFID saved", message: res.message || "The card was assigned." }); load(); }
        else setNotice({ type: "warning", title: "Unable to assign", message: res.message });
    };

    const submitUnassign = async () => {
        if (busy) return;
        setBusy(true);
        const res = await sruUnassignRfid(unassign.StudentId);
        setBusy(false);
        setUnassign(null);
        setNotice(res.ok ? { type: "success", title: "RFID removed", message: res.message } : { type: "warning", title: "Unable to unassign", message: res.message });
        if (res.ok) load();
    };

    const pages = Math.max(1, Math.ceil(total / pageSize));

    return (
        <div className="flex-1 h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4">
                <Breadcrumb items={[{ label: "Dashboard", href: "/sru/dashboard" }, { label: "Student RFID", href: "/sru/student-rfid" }]} />
                <h2 className="text-sm font-bold text-black mt-2">Student RFID</h2>
            </div>
            <hr className="border-t border-gray-400 my-2" />
            <h2 className="text-2xl font-bold text-green-500 text-center mb-4">Student RFID Assignment</h2>
            <div className="bg-green-50 border border-green-400 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">
                <strong>How it works: </strong>click Assign, tap the student's ID card on the scanner, then save. The Clinic uses this tag to add students to its queue.
                One card belongs to one student; assigning a new card replaces the old one.
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex flex-wrap items-end gap-3 mb-4">
                <div className="flex-1 min-w-[220px]">
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Search</label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input
                            className={`${inputCls} pl-9`} placeholder="Student number, name or RFID tag" value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); setQuery(search); } }}
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Show</label>
                    <select className={inputCls} value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }}>
                        <option value="">All students</option><option value="without">Without a card</option><option value="with">With a card</option>
                    </select>
                </div>
                <button className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700" onClick={() => { setPage(1); setQuery(search); }}>
                    <Search size={16} /> Search
                </button>
                <button className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-200" onClick={load}>
                    <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
                </button>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="bg-green-600 text-white text-xs uppercase">
                        <tr>
                            <th className="px-4 py-3 text-left">Student No.</th><th className="px-4 py-3 text-left">Name</th><th className="px-4 py-3 text-left">Level</th>
                            <th className="px-4 py-3 text-left">RFID Tag</th><th className="px-4 py-3 text-left">Assigned</th><th className="px-4 py-3" />
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((r) => (
                            <tr key={r.StudentId} className="border-t border-gray-100 hover:bg-green-50">
                                <td className="px-4 py-3 font-mono text-xs">{r.StudentNumber}</td>
                                <td className="px-4 py-3">{r.FullName}</td>
                                <td className="px-4 py-3">{r.LevelName || "—"}</td>
                                <td className="px-4 py-3 font-mono text-xs">{r.RfidTag || <span className="text-gray-400">Not assigned</span>}</td>
                                <td className="px-4 py-3">{day(r.DateAssigned)}</td>
                                <td className="px-4 py-3 text-right whitespace-nowrap">
                                    <button className="text-green-700 font-semibold mr-3" onClick={() => setAssign({ student: r, tag: "" })}>{r.RfidTag ? "Replace" : "Assign"}</button>
                                    {r.RfidTag && <button className="text-red-600 font-semibold" onClick={() => setUnassign(r)}>Unassign</button>}
                                </td>
                            </tr>
                        ))}
                        {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-500">No students found</td></tr>}
                    </tbody>
                </table>
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 text-sm text-gray-600">
                    <span>{total} student(s)</span>
                    <div className="flex items-center gap-2">
                        <button className="px-3 py-1 rounded bg-gray-100 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
                        <span>Page {page} of {pages}</span>
                        <button className="px-3 py-1 rounded bg-gray-100 disabled:opacity-40" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
                    </div>
                </div>
            </div>

            <ModalComponent
                isOpen={!!assign}
                onClose={() => setAssign(null)}
                title="Assign RFID Card"
                body={assign && (
                    <div className="space-y-3 text-left text-sm">
                        <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-3"><IdCard className="text-green-700" size={28} />
                            <div><p className="font-semibold">{assign.student.FullName}</p><p className="text-xs text-gray-500">{assign.student.StudentNumber} · {assign.student.LevelName || "—"}</p></div>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Tap the card on the scanner</label>
                            <input
                                ref={tagRef} className={inputCls} value={assign.tag} autoComplete="off" placeholder="RFID tag"
                                onChange={(e) => setAssign({ ...assign, tag: e.target.value })}
                                onKeyDown={(e) => { if (e.key === "Enter") submitAssign(); }}
                            />
                        </div>
                        {assign.student.RfidTag && <p className="text-xs text-orange-600">This replaces the current card ({assign.student.RfidTag}).</p>}
                    </div>
                )}
                buttons={[
                    { label: "Cancel", type: "red", onClick: () => setAssign(null) },
                    { label: busy ? "Saving..." : "Save", type: "green", onClick: submitAssign },
                ]}
            />

            <ModalComponent
                isOpen={!!unassign}
                onClose={() => setUnassign(null)}
                title="Unassign card?"
                body={<div className="flex flex-col items-center gap-3"><AlertTriangle size={44} className="text-yellow-500" />
                    <p className="text-sm text-gray-700">{unassign?.FullName} will no longer be able to tap in at the clinic with this card.</p></div>}
                buttons={[{ label: "Cancel", type: "red", onClick: () => setUnassign(null) }, { label: busy ? "Please wait..." : "Unassign", type: "green", onClick: submitUnassign }]}
            />

            <ModalComponent
                isOpen={!!notice}
                onClose={() => setNotice(null)}
                title={notice?.title || ""}
                body={<div className="flex flex-col items-center gap-3">
                    {notice?.type === "success" ? <CheckCircle2 size={44} className="text-green-600" /> : <AlertTriangle size={44} className="text-yellow-500" />}
                    <p className="text-sm text-gray-700">{notice?.message}</p></div>}
                buttons={[{ label: "OK", type: notice?.type === "success" ? "green" : "yellow", onClick: () => setNotice(null) }]}
            />
        </div>
    );
};

export default StudentRfid;
