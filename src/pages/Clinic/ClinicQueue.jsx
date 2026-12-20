import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Play, Plus, Radio, Search, UserCheck, X } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import { clinicAddToQueue, clinicBoard, clinicQueueAction, clinicSearchStudents, clinicTap } from "../../states/ClinicState/Action";

const timeOf = (d) => (d ? new Date(d).toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" }) : "—");
const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent";

const ClinicQueue = () => {
    const [board, setBoard] = useState({ Waiting: [], Ongoing: [], RecentlyDone: [], CompletedToday: 0, CancelledToday: 0 });
    const [offset, setOffset] = useState(0);      // server clock minus this computer's clock
    const [, setTick] = useState(0);
    const [tag, setTag] = useState("");
    const [banner, setBanner] = useState(null);   // last tap: { type: 'added', message }
    const [notice, setNotice] = useState(null);   // Warning / Success modal
    const [confirmCancel, setConfirmCancel] = useState(null);
    const [acting, setActing] = useState(null);   // queueId of the action in flight
    const [showAdd, setShowAdd] = useState(false);
    const inputRef = useRef(null);
    const pending = useRef([]);
    const draining = useRef(false);
    const modalOpen = useRef(false);
    modalOpen.current = !!notice || !!confirmCancel || showAdd;

    useEffect(() => { document.title = "Queue | Clinic"; }, []);

    const loadBoard = useCallback(async () => {
        const res = await clinicBoard();
        if (res.ok && res.data) {
            setBoard(res.data);
            setOffset(new Date(res.data.ServerTime).getTime() - Date.now());
        }
    }, []);

    // The board refreshes by itself; the clock tick updates the waiting minutes
    useEffect(() => {
        loadBoard();
        const poll = setInterval(() => { if (!document.hidden) loadBoard(); }, 5000);
        const clock = setInterval(() => setTick((t) => t + 1), 30000);
        return () => { clearInterval(poll); clearInterval(clock); };
    }, [loadBoard]);

    const focusScanner = () => { if (!modalOpen.current) inputRef.current?.focus(); };
    useEffect(() => { focusScanner(); });

    // Taps are handled one after another, so a fast second scan is never dropped
    const drain = async () => {
        if (draining.current) return;
        draining.current = true;
        while (pending.current.length) {
            const rfid = pending.current.shift();
            const res = await clinicTap(rfid);
            if (!res.ok) {
                setBanner(null);
                setNotice({ type: "warning", title: "Cannot add to queue", message: res.message });
            } else if (res.data?.AlreadyQueued) {
                setBanner(null);
                setNotice({ type: "warning", title: "Already in the queue", message: res.data.Message });
            } else {
                setBanner({ message: res.data?.Message, entry: res.data?.Entry });
            }
            await loadBoard();
        }
        draining.current = false;
    };

    const onScan = (e) => {
        if (e.key !== "Enter") return;
        const value = tag.trim();
        setTag("");
        if (!value) return;
        pending.current.push(value);
        drain();
    };

    const act = async (entry, action) => {
        if (acting) return;
        setActing(entry.QueueId);
        const res = await clinicQueueAction(entry.QueueId, action);
        setActing(null);
        if (!res.ok) setNotice({ type: "warning", title: "Unable to update", message: res.message });
        await loadBoard();
    };

    const waitMinutes = (d) => Math.max(0, Math.floor((Date.now() + offset - new Date(d).getTime()) / 60000));

    const Card = ({ e, ongoing }) => (
        <div className={`rounded-xl border p-4 flex flex-wrap items-center gap-3 ${ongoing ? "border-blue-300 bg-blue-50" : "border-gray-200 bg-white"}`}>
            <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold ${ongoing ? "bg-blue-600 text-white" : "bg-green-100 text-green-700"}`}>{e.QueueNo}</div>
            <div className="flex-1 min-w-[180px]">
                <p className="font-mono text-xs text-gray-500">{e.StudentNumber}</p>
                <p className="font-bold text-gray-900">{e.FullName}</p>
                <p className="text-xs text-gray-500">{[e.LevelName, e.SectionName].filter(Boolean).join(" · ") || "—"}</p>
                <p className="text-xs text-gray-600 mt-1 flex items-center gap-1">
                    <Clock size={12} /> Tapped {timeOf(e.TimeTapped)}
                    {ongoing ? ` · started ${timeOf(e.TimeStarted)}` : ` · waiting ${waitMinutes(e.TimeTapped)} min`}
                </p>
            </div>
            <div className="flex gap-2">
                {!ongoing && (
                    <button disabled={!!acting} onClick={() => act(e, "start")}
                        className="flex items-center gap-1 px-3 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 disabled:bg-gray-300">
                        <Play size={14} /> Start Checkup
                    </button>
                )}
                {ongoing && (
                    <button disabled={!!acting} onClick={() => act(e, "complete")}
                        className="flex items-center gap-1 px-3 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:bg-gray-300">
                        <CheckCircle2 size={14} /> Complete
                    </button>
                )}
                <button disabled={!!acting} onClick={() => setConfirmCancel(e)}
                    className="flex items-center gap-1 px-3 py-2 bg-gray-100 text-red-600 text-sm font-semibold rounded-lg hover:bg-red-50 disabled:opacity-50">
                    <X size={14} /> Cancel
                </button>
            </div>
        </div>
    );

    return (
        <div className="flex-1 h-screen bg-gray-50 px-6 py-4 overflow-y-auto" onClick={focusScanner}>
            <div className="mb-4">
                <Breadcrumb items={[{ label: "Clinic", href: "/clinic/queue" }, { label: "Queue", href: "/clinic/queue" }]} />
            </div>

            {/* Tap to queue */}
            <div className="bg-green-600 text-white rounded-2xl p-6 mb-4">
                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex-1 min-w-[260px]">
                        <h2 className="text-xl font-bold flex items-center gap-2"><Radio size={22} /> Tap your ID to join the queue</h2>
                        <p className="text-green-100 text-sm mt-1">The scanner types the card number here. Keep this page open.</p>
                    </div>
                    <input
                        ref={inputRef} value={tag} autoComplete="off" placeholder="Waiting for ID card..."
                        onChange={(e) => setTag(e.target.value)} onKeyDown={onScan} onBlur={() => setTimeout(focusScanner, 100)}
                        className="w-72 px-4 py-3 rounded-xl text-gray-900 text-lg focus:outline-none focus:ring-4 focus:ring-green-300"
                    />
                    <button onClick={(e) => { e.stopPropagation(); setShowAdd(true); }} className="flex items-center gap-2 px-4 py-3 bg-white text-green-700 font-semibold rounded-xl hover:bg-green-50">
                        <Plus size={16} /> Add manually
                    </button>
                </div>
                {banner && (
                    <div className="mt-4 bg-white text-gray-900 rounded-xl p-4 flex items-center gap-3">
                        <UserCheck className="text-green-600" size={28} />
                        <div>
                            <p className="font-bold">{banner.entry?.FullName} <span className="font-mono text-xs text-gray-500">{banner.entry?.StudentNumber}</span></p>
                            <p className="text-sm text-gray-600">{banner.message}</p>
                        </div>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                {[["Waiting", board.Waiting.length, "text-green-700"], ["Ongoing", board.Ongoing.length, "text-blue-700"],
                  ["Completed today", board.CompletedToday, "text-gray-700"], ["Cancelled today", board.CancelledToday, "text-gray-500"]].map(([label, value, cls]) => (
                    <div key={label} className="bg-white rounded-xl border border-gray-200 p-4"><p className="text-xs uppercase font-semibold text-gray-500">{label}</p><p className={`text-3xl font-bold ${cls}`}>{value}</p></div>
                ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 pb-6">
                <section>
                    <h3 className="font-bold text-green-700 mb-2">Waiting ({board.Waiting.length})</h3>
                    <div className="space-y-3">
                        {board.Waiting.map((e) => <Card key={e.QueueId} e={e} />)}
                        {board.Waiting.length === 0 && <p className="text-sm text-gray-400 bg-white border border-dashed border-gray-300 rounded-xl p-6 text-center">No one is waiting</p>}
                    </div>
                </section>
                <section>
                    <h3 className="font-bold text-blue-700 mb-2">Ongoing checkup ({board.Ongoing.length})</h3>
                    <div className="space-y-3">
                        {board.Ongoing.map((e) => <Card key={e.QueueId} e={e} ongoing />)}
                        {board.Ongoing.length === 0 && <p className="text-sm text-gray-400 bg-white border border-dashed border-gray-300 rounded-xl p-6 text-center">No checkup in progress</p>}
                    </div>
                    {board.RecentlyDone.length > 0 && (
                        <div className="mt-6">
                            <h3 className="font-bold text-gray-600 mb-2 text-sm">Recently completed</h3>
                            <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
                                {board.RecentlyDone.map((e) => (
                                    <div key={e.QueueId} className="px-4 py-2 text-sm flex justify-between"><span>{e.FullName} <span className="font-mono text-xs text-gray-400">{e.StudentNumber}</span></span><span className="text-gray-500">{timeOf(e.TimeCompleted)}</span></div>
                                ))}
                            </div>
                        </div>
                    )}
                </section>
            </div>

            {showAdd && <AddManuallyModal onClose={() => setShowAdd(false)} onAdded={async (res) => {
                setShowAdd(false);
                if (!res.ok) setNotice({ type: "warning", title: "Cannot add to queue", message: res.message });
                else if (res.data?.AlreadyQueued) setNotice({ type: "warning", title: "Already in the queue", message: res.data.Message });
                else setBanner({ message: res.data?.Message, entry: res.data?.Entry });
                await loadBoard();
            }} />}

            <ModalComponent
                isOpen={!!confirmCancel}
                onClose={() => setConfirmCancel(null)}
                title="Cancel this queue entry?"
                body={<div className="flex flex-col items-center gap-3"><AlertTriangle size={44} className="text-yellow-500" />
                    <p className="text-sm text-gray-700">{confirmCancel?.FullName} will be removed from the queue.</p></div>}
                buttons={[
                    { label: "Keep", type: "blue", onClick: () => setConfirmCancel(null) },
                    { label: "Cancel entry", type: "red", onClick: () => { const e = confirmCancel; setConfirmCancel(null); act(e, "cancel"); } },
                ]}
            />
            <ModalComponent
                isOpen={!!notice}
                onClose={() => setNotice(null)}
                title={notice?.title || ""}
                body={<div className="flex flex-col items-center gap-3">
                    {notice?.type === "success" ? <CheckCircle2 size={44} className="text-green-600" /> : <AlertTriangle size={44} className="text-yellow-500" />}
                    <p className="text-sm text-gray-700">{notice?.message}</p></div>}
                buttons={[{ label: "OK", type: "yellow", onClick: () => setNotice(null) }]}
            />
        </div>
    );
};

// Fallback when a card is lost or not yet assigned: find the student and add them by hand
const AddManuallyModal = ({ onClose, onAdded }) => {
    const [search, setSearch] = useState("");
    const [results, setResults] = useState([]);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (search.trim().length < 2) { setResults([]); return undefined; }
        const t = setTimeout(async () => { const res = await clinicSearchStudents(search.trim()); if (res.ok) setResults(res.data || []); }, 300);
        return () => clearTimeout(t);
    }, [search]);

    const add = async (s) => {
        if (busy) return;
        setBusy(true);
        const res = await clinicAddToQueue(s.StudentId);
        setBusy(false);
        onAdded(res);
    };

    return (
        <ModalComponent
            isOpen onClose={onClose} title="Add student to queue" size="w-full max-w-lg"
            body={
                <div className="text-left space-y-3">
                    <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input autoFocus className={`${inputCls} pl-9`} placeholder="Student number or name" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-gray-100 border border-gray-200 rounded-lg">
                        {results.map((s) => (
                            <div key={s.StudentId} className="px-3 py-2 flex items-center gap-3 text-sm">
                                <div className="flex-1"><p className="font-semibold">{s.FullName}</p><p className="text-xs text-gray-500">{s.StudentNumber} · {[s.LevelName, s.SectionName].filter(Boolean).join(" · ")}</p></div>
                                <button disabled={busy} onClick={() => add(s)} className="px-3 py-1 bg-green-600 text-white rounded-lg text-xs font-semibold disabled:bg-gray-300">Add</button>
                            </div>
                        ))}
                        {search.trim().length >= 2 && results.length === 0 && <p className="p-4 text-center text-sm text-gray-400">No students found</p>}
                    </div>
                </div>
            }
            buttons={[{ label: "Close", type: "blue", onClick: onClose }]}
        />
    );
};

export default ClinicQueue;
