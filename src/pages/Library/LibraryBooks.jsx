import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, History, Layers, Pencil, Plus, RefreshCw, Search } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import { libraryBooks, librarySaveBook, libraryStockAction, libraryStockLog } from "../../states/LibraryState/Action";

const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent";
const labelCls = "block text-xs font-semibold text-gray-700 mb-1";
const dt = (d) => (d ? new Date(d).toLocaleString("en-PH", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
const Badge = ({ cls, children }) => <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>{children}</span>;
const CONDITIONS = ["Good", "Fair", "Poor", "Damaged"];

const LibraryBooks = () => {
    const [data, setData] = useState({ Data: [], TotalRecords: 0, Categories: [] });
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("");
    const [status, setStatus] = useState("Active");
    const [availableOnly, setAvailableOnly] = useState(false);
    const [loading, setLoading] = useState(false);
    const [edit, setEdit] = useState(null);
    const [stock, setStock] = useState(null);
    const [history, setHistory] = useState(null);
    const [notice, setNotice] = useState(null);
    const pageSize = 20;

    useEffect(() => { document.title = "Books | Library"; }, []);

    const load = useCallback(async () => {
        setLoading(true);
        const res = await libraryBooks({ page, pageSize, search: query, category, status, availableOnly });
        if (res.ok) setData(res.data); else setNotice({ type: "warning", title: "Unable to load", message: res.message });
        setLoading(false);
    }, [page, query, category, status, availableOnly]);
    useEffect(() => { load(); }, [load]);

    const done = (res, title) => {
        setNotice(res.ok ? { type: "success", title, message: res.message } : { type: "warning", title: "Unable to save", message: res.message });
        if (res.ok) load();
    };
    const pages = Math.max(1, Math.ceil((data.TotalRecords || 0) / pageSize));

    return (
        <div className="flex-1 h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4"><Breadcrumb items={[{ label: "Library", href: "/library/circulation" }, { label: "Books", href: "/library/books" }]} /></div>
            <h2 className="text-2xl font-bold text-green-500 text-center mb-4">Book Inventory</h2>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex flex-wrap items-end gap-3 mb-4">
                <div className="flex-1 min-w-[220px]"><label className={labelCls}>Search</label>
                    <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input className={`${inputCls} pl-9`} placeholder="Title, author, ISBN, accession no. or category" value={search}
                            onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); setQuery(search); } }} /></div></div>
                <div><label className={labelCls}>Category</label>
                    <select className={inputCls} value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}><option value="">All</option>{data.Categories.map((c) => <option key={c}>{c}</option>)}</select></div>
                <div><label className={labelCls}>Status</label>
                    <select className={inputCls} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All</option><option>Active</option><option>Archived</option></select></div>
                <label className="flex items-center gap-2 text-sm text-gray-700 pb-2"><input type="checkbox" checked={availableOnly} onChange={(e) => { setAvailableOnly(e.target.checked); setPage(1); }} /> Available only</label>
                <button onClick={() => { setPage(1); setQuery(search); }} className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700"><Search size={16} /> Search</button>
                <button onClick={load} className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200"><RefreshCw size={16} className={loading ? "animate-spin" : ""} /></button>
                <button onClick={() => setEdit({})} className="ml-auto flex items-center gap-2 px-3 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700"><Plus size={16} /> Add Book</button>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto mb-6">
                <table className="w-full text-sm">
                    <thead className="bg-green-600 text-white text-xs uppercase"><tr>
                        <th className="px-3 py-3 text-left">Accession</th><th className="px-3 py-3 text-left">Title / Author</th><th className="px-3 py-3 text-left">Category</th><th className="px-3 py-3 text-left">ISBN</th>
                        <th className="px-3 py-3 text-left">Shelf</th><th className="px-3 py-3 text-right">Available</th><th className="px-3 py-3 text-left">Condition</th><th className="px-3 py-3 text-left">Status</th><th className="px-3 py-3" /></tr></thead>
                    <tbody>
                        {data.Data.map((b) => (
                            <tr key={b.BookId} className="border-t border-gray-100 hover:bg-green-50">
                                <td className="px-3 py-2 font-mono text-xs">{b.AccessionNo}</td>
                                <td className="px-3 py-2"><p className="font-semibold">{b.Title}</p><p className="text-xs text-gray-500">{b.Author || "—"}{b.Publisher ? ` · ${b.Publisher}` : ""}{b.PublicationYear ? ` · ${b.PublicationYear}` : ""}</p></td>
                                <td className="px-3 py-2">{b.Category}</td>
                                <td className="px-3 py-2 font-mono text-xs">{b.Isbn || "—"}</td>
                                <td className="px-3 py-2">{b.ShelfLocation || "—"}</td>
                                <td className="px-3 py-2 text-right whitespace-nowrap"><span className={`font-bold ${b.AvailableCopies === 0 ? "text-red-600" : "text-green-700"}`}>{b.AvailableCopies}</span><span className="text-gray-500"> / {b.TotalCopies}</span>
                                    {b.BorrowedCopies > 0 && <p className="text-xs text-gray-500">{b.BorrowedCopies} borrowed</p>}</td>
                                <td className="px-3 py-2">{b.Condition}</td>
                                <td className="px-3 py-2"><Badge cls={b.Status === "Active" ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-600"}>{b.Status}</Badge></td>
                                <td className="px-3 py-2 text-right whitespace-nowrap">
                                    <button title="Copies (add, lost, damaged, archive)" onClick={() => setStock(b)} className="text-green-700 mr-3"><Layers size={17} /></button>
                                    <button title="History" onClick={() => setHistory(b)} className="text-blue-600 mr-3"><History size={17} /></button>
                                    <button title="Edit details" onClick={() => setEdit(b)} className="text-gray-600"><Pencil size={17} /></button>
                                </td>
                            </tr>
                        ))}
                        {!loading && data.Data.length === 0 && <tr><td colSpan={9} className="px-4 py-12 text-center text-gray-400">No books found</td></tr>}
                    </tbody>
                </table>
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 text-sm text-gray-600">
                    <span>{data.TotalRecords} book(s)</span>
                    <div className="flex items-center gap-2">
                        <button className="px-3 py-1 rounded bg-gray-100 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
                        <span>Page {page} of {pages}</span>
                        <button className="px-3 py-1 rounded bg-gray-100 disabled:opacity-40" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
                    </div>
                </div>
            </div>

            {edit && <BookModal book={edit} categories={data.Categories} onClose={() => setEdit(null)} onDone={(res) => { setEdit(null); done(res, "Book saved"); }} />}
            {stock && <StockModal book={stock} onClose={() => setStock(null)} onDone={(res) => { setStock(null); done(res, "Copies updated"); }} />}
            {history && <HistoryModal book={history} onClose={() => setHistory(null)} />}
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

const BookModal = ({ book, categories, onClose, onDone }) => {
    const isNew = !book.BookId;
    const [f, setF] = useState({
        AccessionNo: book.AccessionNo || "", Isbn: book.Isbn || "", Title: book.Title || "", Author: book.Author || "", Category: book.Category || "",
        Publisher: book.Publisher || "", PublicationYear: book.PublicationYear ?? "", ShelfLocation: book.ShelfLocation || "", TotalCopies: 1,
        Condition: book.Condition || "Good", Remarks: book.Remarks || "",
    });
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const submit = async () => {
        if (busy) return;
        const missing = [["AccessionNo", "Accession No."], ["Title", "Title"], ["Category", "Category"]].filter(([k]) => !String(f[k]).trim()).map(([, l]) => l);
        if (missing.length) { setError(`Required: ${missing.join(", ")}.`); return; }
        if (isNew && !(Number(f.TotalCopies) >= 1)) { setError("Number of copies must be at least 1."); return; }
        setBusy(true);
        const res = await librarySaveBook({
            BookId: book.BookId || null, AccessionNo: f.AccessionNo.trim(), Isbn: f.Isbn.trim(), Title: f.Title.trim(), Author: f.Author.trim(), Category: f.Category.trim(),
            Publisher: f.Publisher.trim(), PublicationYear: f.PublicationYear === "" ? null : Number(f.PublicationYear), ShelfLocation: f.ShelfLocation.trim(),
            TotalCopies: Number(f.TotalCopies), Condition: f.Condition, Remarks: f.Remarks.trim(),
        });
        setBusy(false);
        if (!res.ok) { setError(res.message); return; }
        onDone({ ok: true, message: res.data?.Message });
    };
    const field = (key, label, props = {}) => (
        <div className={props.wide ? "col-span-2" : ""}><label className={labelCls}>{label}</label>
            <input className={inputCls} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} {...props.input} /></div>
    );
    return (
        <ModalComponent
            isOpen onClose={onClose} title={isNew ? "Add Book" : "Edit Book"} size="w-full max-w-2xl"
            body={
                <div className="text-left text-sm space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        {field("AccessionNo", "Accession No. / Book code *", { input: { maxLength: 50 } })}
                        {field("Isbn", "ISBN", { input: { maxLength: 30 } })}
                        {field("Title", "Title *", { wide: true, input: { maxLength: 250 } })}
                        {field("Author", "Author", { input: { maxLength: 200 } })}
                        <div><label className={labelCls}>Category / Genre *</label><input className={inputCls} list="lib-categories" maxLength={80} value={f.Category} onChange={(e) => setF({ ...f, Category: e.target.value })} />
                            <datalist id="lib-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist></div>
                        {field("Publisher", "Publisher", { input: { maxLength: 150 } })}
                        {field("PublicationYear", "Publication year", { input: { type: "number", min: 1500, max: new Date().getFullYear() + 1 } })}
                        {field("ShelfLocation", "Shelf location", { input: { maxLength: 60 } })}
                        {isNew && field("TotalCopies", "Number of copies *", { input: { type: "number", min: 1, max: 1000 } })}
                        <div><label className={labelCls}>Condition</label><select className={inputCls} value={f.Condition} onChange={(e) => setF({ ...f, Condition: e.target.value })}>{CONDITIONS.map((c) => <option key={c}>{c}</option>)}</select></div>
                        {field("Remarks", "Remarks", { wide: true, input: { maxLength: 300 } })}
                    </div>
                    {!isNew && <p className="text-xs text-gray-500">Copies are changed with the Copies button so every change is logged.</p>}
                    {error && <p className="text-xs text-red-600">{error}</p>}
                </div>
            }
            buttons={[{ label: "Cancel", type: "red", onClick: onClose }, { label: busy ? "Saving..." : "Save", type: "green", onClick: submit }]}
        />
    );
};

const StockModal = ({ book, onClose, onDone }) => {
    const actions = [["ADD", "Add copies"], ["LOST", "Mark lost"], ["DAMAGED", "Mark damaged"], ["CORRECTION", "Correct total"],
        book.Status === "Active" ? ["ARCHIVE", "Archive"] : ["RESTORE", "Restore"]];
    const [action, setAction] = useState("ADD");
    const [copies, setCopies] = useState("");
    const [remarks, setRemarks] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const needsCopies = ["ADD", "LOST", "DAMAGED", "CORRECTION"].includes(action);
    const submit = async () => {
        if (busy) return;
        if (needsCopies && copies === "") { setError(action === "CORRECTION" ? "Enter the counted total." : "Enter the number of copies."); return; }
        setBusy(true);
        const res = await libraryStockAction(book.BookId, { Action: action, Copies: needsCopies ? Number(copies) : 0, Remarks: remarks.trim() });
        setBusy(false);
        if (!res.ok) { setError(res.message); return; }
        onDone({ ok: true, message: res.data?.Message });
    };
    const hint = {
        ADD: "New copies go on the shelf (total and available both increase).",
        LOST: "Copies on the shelf that are missing. A borrowed copy is marked lost when it is returned.",
        DAMAGED: "Copies on the shelf that can no longer be lent.",
        CORRECTION: "Set the total after a physical count. It cannot be lower than the copies borrowed right now.",
        ARCHIVE: "The book disappears from borrowing and the catalog. All copies must be returned first.",
        RESTORE: "The book can be borrowed again.",
    }[action];
    return (
        <ModalComponent
            isOpen onClose={onClose} title="Book Copies" size="w-full max-w-lg"
            body={
                <div className="text-left text-sm space-y-3">
                    <div className="bg-gray-50 rounded-lg p-3"><p className="font-semibold">{book.Title}</p><p className="text-xs text-gray-500">{book.AccessionNo} · {book.AvailableCopies} of {book.TotalCopies} available · {book.Status}</p></div>
                    <div className="grid grid-cols-5 gap-2">{actions.map(([v, l]) => (
                        <button key={v} onClick={() => { setAction(v); setError(""); }} className={`py-2 rounded-lg text-xs font-semibold border ${action === v ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-700 border-gray-300"}`}>{l}</button>
                    ))}</div>
                    <p className="text-xs text-gray-600">{hint}</p>
                    {needsCopies && <div><label className={labelCls}>{action === "CORRECTION" ? "Counted total" : "Number of copies"}</label><input type="number" min="0" className={inputCls} value={copies} onChange={(e) => setCopies(e.target.value)} /></div>}
                    <div><label className={labelCls}>Remarks{["LOST", "DAMAGED", "CORRECTION"].includes(action) ? " *" : ""}</label><input className={inputCls} maxLength={300} value={remarks} onChange={(e) => setRemarks(e.target.value)} /></div>
                    {error && <p className="text-xs text-red-600">{error}</p>}
                </div>
            }
            buttons={[{ label: "Cancel", type: "red", onClick: onClose }, { label: busy ? "Saving..." : "Save", type: "green", onClick: submit }]}
        />
    );
};

const HistoryModal = ({ book, onClose }) => {
    const [rows, setRows] = useState(null);
    useEffect(() => { libraryStockLog(book.BookId).then((res) => setRows(res.ok ? res.data : [])); }, [book.BookId]);
    const label = { ADD: "Copies added", LOST: "Lost", DAMAGED: "Damaged", ARCHIVE: "Archived", RESTORE: "Restored", CORRECTION: "Count corrected", BORROW: "Borrowed", RETURN: "Returned" };
    return (
        <ModalComponent
            isOpen onClose={onClose} title={`History · ${book.Title}`} size="w-full max-w-3xl" maxHeight="90vh"
            body={rows === null ? <p className="text-sm text-gray-500 py-6">Loading...</p> : (
                <table className="w-full text-xs text-left">
                    <thead className="bg-gray-100 uppercase text-gray-600"><tr><th className="p-2">When</th><th className="p-2">Change</th><th className="p-2 text-right">Copies</th><th className="p-2 text-right">Available / total after</th><th className="p-2">Remarks</th><th className="p-2">By</th></tr></thead>
                    <tbody>
                        {rows.map((r) => (
                            <tr key={r.LogId} className="border-t border-gray-100">
                                <td className="p-2 whitespace-nowrap">{dt(r.DatePerformed)}</td><td className="p-2">{label[r.ChangeType] || r.ChangeType}</td>
                                <td className={`p-2 text-right ${r.CopiesChange < 0 ? "text-red-600" : r.CopiesChange > 0 ? "text-green-700" : ""}`}>{r.CopiesChange > 0 ? "+" : ""}{r.CopiesChange || ""}</td>
                                <td className="p-2 text-right">{r.AvailableAfter} / {r.TotalAfter}</td><td className="p-2">{r.Remarks}</td><td className="p-2">{r.PerformedBy || "—"}</td>
                            </tr>
                        ))}
                        {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-400">No history yet</td></tr>}
                    </tbody>
                </table>
            )}
            buttons={[{ label: "Close", type: "blue", onClick: onClose }]}
        />
    );
};

export default LibraryBooks;
