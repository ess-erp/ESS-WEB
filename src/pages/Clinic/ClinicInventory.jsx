import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, History, ImageIcon, Package, Pencil, Plus, RefreshCw, Search, SlidersHorizontal } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import {
    clinicItems, clinicSaveItem, clinicItemImageBlob, clinicAdjustStock, clinicMovements, clinicTemplateBlob, clinicImport, clinicBoard, saveBlobAs,
} from "../../states/ClinicState/Action";

const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent";
const labelCls = "block text-xs font-semibold text-gray-700 mb-1";
const fmtQty = (n) => Number(n || 0).toLocaleString("en-PH", { maximumFractionDigits: 2 });
const day = (d) => (d ? new Date(d).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : "—");
const dt = (d) => (d ? new Date(d).toLocaleString("en-PH", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
const iso = (d) => (d ? String(d).slice(0, 10) : "");
const MAX_IMAGE = 5 * 1024 * 1024;

const Badge = ({ cls, children }) => <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>{children}</span>;

// Item images are private: load them with the login cookie and show them from a blob URL
const ItemThumb = ({ item, large = false }) => {
    const [url, setUrl] = useState(null);
    useEffect(() => {
        if (!item.HasImage) return undefined;
        let alive = true; let created = null;
        clinicItemImageBlob(item.ItemId).then((res) => { if (alive && res.ok) { created = URL.createObjectURL(res.blob); setUrl(created); } });
        return () => { alive = false; if (created) URL.revokeObjectURL(created); };
    }, [item.ItemId, item.HasImage]);
    const box = large ? "w-24 h-24" : "w-11 h-11";
    return url
        ? <img src={url} alt={item.ItemName} className={`${box} rounded-lg object-cover border border-gray-200`} />
        : <div className={`${box} rounded-lg bg-gray-100 flex items-center justify-center text-gray-300`}><ImageIcon size={large ? 30 : 18} /></div>;
};

const ClinicInventory = () => {
    const [data, setData] = useState({ Data: [], TotalRecords: 0, LowStockCount: 0, ExpiringCount: 0, Categories: [] });
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("");
    const [status, setStatus] = useState("");
    const [filter, setFilter] = useState("");
    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState(null);         // item being added or edited
    const [adjust, setAdjust] = useState(null);     // item for stock adjustment
    const [history, setHistory] = useState(null);   // item for stock history
    const [showImport, setShowImport] = useState(false);
    const [notice, setNotice] = useState(null);
    const [busy, setBusy] = useState(false);
    const pageSize = 15;

    useEffect(() => { document.title = "Clinic Inventory | Clinic"; }, []);

    const load = useCallback(async () => {
        setLoading(true);
        const res = await clinicItems({ page, pageSize, search: query, category, status, filter });
        if (res.ok) setData(res.data); else setNotice({ type: "warning", title: "Unable to load", message: res.message });
        setLoading(false);
    }, [page, query, category, status, filter]);
    useEffect(() => { load(); }, [load]);

    const downloadTemplate = async () => {
        setBusy(true);
        const res = await clinicTemplateBlob();
        setBusy(false);
        if (res.ok) saveBlobAs(res.blob, "ClinicItemsTemplate.xlsx"); else setNotice({ type: "warning", title: "Unable to download", message: res.message });
    };

    const done = (res, title) => {
        setNotice(res.ok ? { type: "success", title, message: res.message } : { type: "warning", title: "Unable to save", message: res.message });
        if (res.ok) load();
    };
    const pages = Math.max(1, Math.ceil((data.TotalRecords || 0) / pageSize));

    return (
        <div className="flex-1 h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4"><Breadcrumb items={[{ label: "Clinic", href: "/clinic/queue" }, { label: "Clinic Inventory", href: "/clinic/inventory" }]} /></div>
            <h2 className="text-2xl font-bold text-green-500 text-center mb-4">Clinic Inventory</h2>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                <button onClick={() => { setFilter(filter === "low" ? "" : "low"); setPage(1); }} className={`text-left bg-white rounded-xl border p-4 ${filter === "low" ? "border-orange-400" : "border-gray-200"}`}>
                    <p className="text-xs uppercase font-semibold text-gray-500">Low stock</p><p className="text-3xl font-bold text-orange-600">{data.LowStockCount}</p></button>
                <button onClick={() => { setFilter(filter === "expiring" ? "" : "expiring"); setPage(1); }} className={`text-left bg-white rounded-xl border p-4 ${filter === "expiring" ? "border-red-400" : "border-gray-200"}`}>
                    <p className="text-xs uppercase font-semibold text-gray-500">Expired or expiring in 30 days</p><p className="text-3xl font-bold text-red-600">{data.ExpiringCount}</p></button>
                <div className="bg-white rounded-xl border border-gray-200 p-4 hidden md:block"><p className="text-xs uppercase font-semibold text-gray-500">Items found</p><p className="text-3xl font-bold text-green-700">{data.TotalRecords}</p></div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex flex-wrap items-end gap-3 mb-4">
                <div className="flex-1 min-w-[200px]"><label className={labelCls}>Search</label>
                    <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input className={`${inputCls} pl-9`} placeholder="Code, name or category" value={search} onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); setQuery(search); } }} /></div></div>
                <div><label className={labelCls}>Category</label>
                    <select className={inputCls} value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}><option value="">All</option>{data.Categories.map((c) => <option key={c}>{c}</option>)}</select></div>
                <div><label className={labelCls}>Status</label>
                    <select className={inputCls} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All</option><option>Active</option><option>Inactive</option></select></div>
                <button className="flex items-center gap-2 px-3 py-2 bg-gray-100 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-200" onClick={load}><RefreshCw size={16} className={loading ? "animate-spin" : ""} /></button>
                <div className="flex gap-2 ml-auto flex-wrap">
                    <button disabled={busy} onClick={downloadTemplate} className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:bg-gray-300"><Download size={16} /> Download Template</button>
                    <button onClick={() => setShowImport(true)} className="flex items-center gap-2 px-3 py-2 bg-white border border-green-600 text-green-700 text-sm font-semibold rounded-lg hover:bg-green-50"><FileSpreadsheet size={16} /> Bulk Upload</button>
                    <button onClick={() => setForm({})} className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700"><Plus size={16} /> Add Item</button>
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto mb-6">
                <table className="w-full text-sm">
                    <thead className="bg-green-600 text-white text-xs uppercase"><tr>
                        <th className="px-4 py-3" /><th className="px-4 py-3 text-left">Code</th><th className="px-4 py-3 text-left">Item</th><th className="px-4 py-3 text-left">Category</th>
                        <th className="px-4 py-3 text-right">On hand</th><th className="px-4 py-3 text-right">Reorder at</th><th className="px-4 py-3 text-left">Expires</th><th className="px-4 py-3 text-left">Status</th><th className="px-4 py-3" /></tr></thead>
                    <tbody>
                        {data.Data.map((i) => (
                            <tr key={i.ItemId} className="border-t border-gray-100 hover:bg-green-50">
                                <td className="px-4 py-2"><ItemThumb item={i} /></td>
                                <td className="px-4 py-2 font-mono text-xs">{i.ItemCode}</td>
                                <td className="px-4 py-2"><p className="font-semibold">{i.ItemName}</p>{i.Description && <p className="text-xs text-gray-500 max-w-xs truncate">{i.Description}</p>}</td>
                                <td className="px-4 py-2">{i.Category}</td>
                                <td className="px-4 py-2 text-right"><span className={i.IsLowStock ? "text-orange-600 font-bold" : "font-semibold"}>{fmtQty(i.QuantityOnHand)}</span> <span className="text-xs text-gray-500">{i.Unit}</span>
                                    {i.IsLowStock && <div><Badge cls="bg-orange-100 text-orange-700">Low stock</Badge></div>}</td>
                                <td className="px-4 py-2 text-right">{fmtQty(i.ReorderLevel)}</td>
                                <td className="px-4 py-2">{day(i.ExpirationDate)}{i.IsExpired && <div><Badge cls="bg-red-100 text-red-700">Expired</Badge></div>}{i.IsExpiringSoon && <div><Badge cls="bg-yellow-100 text-yellow-700">Expiring soon</Badge></div>}</td>
                                <td className="px-4 py-2"><Badge cls={i.Status === "Active" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}>{i.Status}</Badge></td>
                                <td className="px-4 py-2 text-right whitespace-nowrap">
                                    <button title="Stock in / out / dispense" onClick={() => setAdjust(i)} className="text-green-700 mr-3"><SlidersHorizontal size={17} /></button>
                                    <button title="Stock history" onClick={() => setHistory(i)} className="text-blue-600 mr-3"><History size={17} /></button>
                                    <button title="Edit" onClick={() => setForm(i)} className="text-gray-600"><Pencil size={17} /></button>
                                </td>
                            </tr>
                        ))}
                        {!loading && data.Data.length === 0 && <tr><td colSpan={9} className="px-4 py-12 text-center text-gray-400"><Package className="mx-auto mb-2" />No items found</td></tr>}
                    </tbody>
                </table>
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 text-sm text-gray-600">
                    <span>{data.TotalRecords} item(s)</span>
                    <div className="flex items-center gap-2">
                        <button className="px-3 py-1 rounded bg-gray-100 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
                        <span>Page {page} of {pages}</span>
                        <button className="px-3 py-1 rounded bg-gray-100 disabled:opacity-40" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
                    </div>
                </div>
            </div>

            {form && <ItemFormModal item={form} categories={data.Categories} onClose={() => setForm(null)} onDone={(res) => { if (res.ok) setForm(null); done(res, "Item saved"); }} />}
            {adjust && <AdjustModal item={adjust} onClose={() => setAdjust(null)} onDone={(res) => { if (res.ok) setAdjust(null); done(res, "Stock updated"); }} />}
            {history && <HistoryModal item={history} onClose={() => setHistory(null)} />}
            {showImport && <ImportModal onClose={() => setShowImport(false)} onImported={(msg) => { setNotice({ type: "success", title: "Import finished", message: msg }); load(); }} />}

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

// ── Add / edit item ────────────────────────────────────────────────────────────
const ItemFormModal = ({ item, categories, onClose, onDone }) => {
    const isNew = !item.ItemId;
    const [f, setF] = useState({
        ItemCode: item.ItemCode || "", ItemName: item.ItemName || "", Category: item.Category || "", Description: item.Description || "", Unit: item.Unit || "",
        QuantityOnHand: "", ReorderLevel: item.ReorderLevel ?? "", ExpirationDate: iso(item.ExpirationDate), Status: item.Status || "Active",
    });
    const [image, setImage] = useState(null);
    const [preview, setPreview] = useState(null);
    const [removeImage, setRemoveImage] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

    const pick = (file) => {
        setError("");
        if (!file) return;
        if (!/\.(jpe?g|png|gif)$/i.test(file.name)) { setError("Only JPG, PNG or GIF images are allowed."); return; }
        if (file.size > MAX_IMAGE) { setError("The image must be 5 MB or smaller."); return; }
        setImage(file); setRemoveImage(false); setPreview(URL.createObjectURL(file));
    };

    const submit = async () => {
        if (busy) return;
        const missing = ["ItemCode", "ItemName", "Category", "Unit"].filter((k) => !String(f[k]).trim());
        if (missing.length) { setError(`Required: ${missing.join(", ")}.`); return; }
        if (Number(f.ReorderLevel || 0) < 0 || (isNew && Number(f.QuantityOnHand || 0) < 0)) { setError("Quantities cannot be negative."); return; }
        const form = new FormData();
        if (!isNew) form.append("ItemId", item.ItemId);
        Object.entries({ ItemCode: f.ItemCode.trim(), ItemName: f.ItemName.trim(), Category: f.Category.trim(), Description: f.Description.trim(), Unit: f.Unit.trim(),
            ReorderLevel: f.ReorderLevel || 0, Status: f.Status }).forEach(([k, v]) => form.append(k, v));
        if (isNew) form.append("QuantityOnHand", f.QuantityOnHand || 0);
        if (f.ExpirationDate) form.append("ExpirationDate", f.ExpirationDate);
        if (image) form.append("Image", image);
        form.append("RemoveImage", removeImage ? "true" : "false");
        setBusy(true);
        const res = await clinicSaveItem(form);
        setBusy(false);
        if (!res.ok) setError(res.message); else onDone(res);
    };

    return (
        <ModalComponent
            isOpen onClose={onClose} title={isNew ? "Add Item" : "Edit Item"} size="w-full max-w-2xl"
            body={
                <div className="text-left text-sm space-y-3">
                    <div className="flex items-center gap-4">
                        {preview ? <img src={preview} alt="preview" className="w-24 h-24 rounded-lg object-cover border border-gray-200" />
                            : removeImage ? <div className="w-24 h-24 rounded-lg bg-gray-100 flex items-center justify-center text-gray-300"><ImageIcon size={30} /></div>
                                : <ItemThumb item={item} large />}
                        <div className="space-y-1">
                            <label className={labelCls}>Item image (JPG, PNG or GIF, up to 5 MB)</label>
                            <input type="file" accept=".jpg,.jpeg,.png,.gif" onChange={(e) => pick(e.target.files?.[0])} className="text-sm" />
                            {!isNew && item.HasImage && <label className="flex items-center gap-2 text-xs text-gray-600"><input type="checkbox" checked={removeImage} onChange={(e) => { setRemoveImage(e.target.checked); if (e.target.checked) { setImage(null); setPreview(null); } }} /> Remove the current image</label>}
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div><label className={labelCls}>Item code *</label><input className={inputCls} maxLength={50} value={f.ItemCode} onChange={(e) => setF({ ...f, ItemCode: e.target.value })} /></div>
                        <div><label className={labelCls}>Item name *</label><input className={inputCls} maxLength={150} value={f.ItemName} onChange={(e) => setF({ ...f, ItemName: e.target.value })} /></div>
                        <div><label className={labelCls}>Category *</label><input className={inputCls} maxLength={60} list="clinic-categories" value={f.Category} onChange={(e) => setF({ ...f, Category: e.target.value })} />
                            <datalist id="clinic-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist></div>
                        <div><label className={labelCls}>Unit *</label><input className={inputCls} maxLength={30} placeholder="tablet, box, piece..." value={f.Unit} onChange={(e) => setF({ ...f, Unit: e.target.value })} /></div>
                        {isNew && <div><label className={labelCls}>Opening quantity</label><input type="number" min="0" step="any" className={inputCls} value={f.QuantityOnHand} onChange={(e) => setF({ ...f, QuantityOnHand: e.target.value })} /></div>}
                        <div><label className={labelCls}>Reorder level</label><input type="number" min="0" step="any" className={inputCls} value={f.ReorderLevel} onChange={(e) => setF({ ...f, ReorderLevel: e.target.value })} /></div>
                        <div><label className={labelCls}>Expiration date</label><input type="date" className={inputCls} value={f.ExpirationDate} onChange={(e) => setF({ ...f, ExpirationDate: e.target.value })} /></div>
                        <div><label className={labelCls}>Status</label><select className={inputCls} value={f.Status} onChange={(e) => setF({ ...f, Status: e.target.value })}><option>Active</option><option>Inactive</option></select></div>
                        <div className="col-span-2"><label className={labelCls}>Description</label><input className={inputCls} maxLength={500} value={f.Description} onChange={(e) => setF({ ...f, Description: e.target.value })} /></div>
                    </div>
                    {!isNew && <p className="text-xs text-gray-500">To change the quantity, use Stock in / out / dispense so the change is logged.</p>}
                    {error && <p className="text-xs text-red-600">{error}</p>}
                </div>
            }
            buttons={[{ label: "Cancel", type: "red", onClick: onClose }, { label: busy ? "Saving..." : "Save", type: "green", onClick: submit }]}
        />
    );
};

// ── Stock in / out / dispense / adjust ─────────────────────────────────────────
const AdjustModal = ({ item, onClose, onDone }) => {
    const [type, setType] = useState("DISPENSE");
    const [qty, setQty] = useState("");
    const [remarks, setRemarks] = useState("");
    const [visit, setVisit] = useState("");
    const [visits, setVisits] = useState([]);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    // Today's visits, so a dispensed item can be tied to the student who received it
    useEffect(() => {
        clinicBoard().then((res) => {
            if (res.ok) setVisits([...(res.data.Ongoing || []), ...(res.data.Waiting || []), ...(res.data.RecentlyDone || [])]);
        });
    }, []);

    const submit = async () => {
        if (busy) return;
        const q = Number(qty);
        if (type === "ADJUST" ? qty === "" || q < 0 : !(q > 0)) { setError(type === "ADJUST" ? "Enter the counted quantity (0 or more)." : "Enter a quantity greater than zero."); return; }
        if (type === "ADJUST" && !remarks.trim()) { setError("Explain the adjustment in the remarks."); return; }
        setBusy(true);
        const res = await clinicAdjustStock(item.ItemId, { MovementType: type, Quantity: q, Remarks: remarks.trim(), QueueId: type === "DISPENSE" && visit ? Number(visit) : null });
        setBusy(false);
        if (!res.ok) setError(res.message); else onDone(res);
    };

    const types = [["DISPENSE", "Dispense"], ["IN", "Stock in"], ["OUT", "Stock out"], ["ADJUST", "Adjust count"]];
    return (
        <ModalComponent
            isOpen onClose={onClose} title="Stock Movement" size="w-full max-w-lg"
            body={
                <div className="text-left text-sm space-y-3">
                    <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-3"><ItemThumb item={item} />
                        <div><p className="font-semibold">{item.ItemName}</p><p className="text-xs text-gray-500">{item.ItemCode} · on hand <b>{fmtQty(item.QuantityOnHand)}</b> {item.Unit}</p></div></div>
                    <div className="grid grid-cols-4 gap-2">
                        {types.map(([v, l]) => <button key={v} onClick={() => { setType(v); setError(""); }} className={`py-2 rounded-lg text-xs font-semibold border ${type === v ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-700 border-gray-300"}`}>{l}</button>)}
                    </div>
                    <div><label className={labelCls}>{type === "ADJUST" ? `Counted quantity (${item.Unit})` : `Quantity (${item.Unit})`}</label>
                        <input type="number" min="0" step="any" className={inputCls} value={qty} onChange={(e) => setQty(e.target.value)} /></div>
                    {type === "DISPENSE" && (
                        <div><label className={labelCls}>Given to (today's visit, optional)</label>
                            <select className={inputCls} value={visit} onChange={(e) => setVisit(e.target.value)}>
                                <option value="">Not linked to a visit</option>
                                {visits.map((v) => <option key={v.QueueId} value={v.QueueId}>#{v.QueueNo} {v.FullName} ({v.StudentNumber}) · {v.Status}</option>)}
                            </select></div>
                    )}
                    <div><label className={labelCls}>Remarks{type === "ADJUST" ? " *" : ""}</label><input className={inputCls} maxLength={300} value={remarks} onChange={(e) => setRemarks(e.target.value)} /></div>
                    {error && <p className="text-xs text-red-600">{error}</p>}
                </div>
            }
            buttons={[{ label: "Cancel", type: "red", onClick: onClose }, { label: busy ? "Saving..." : "Save", type: "green", onClick: submit }]}
        />
    );
};

// ── Stock history ──────────────────────────────────────────────────────────────
const HistoryModal = ({ item, onClose }) => {
    const [rows, setRows] = useState(null);
    useEffect(() => { clinicMovements(item.ItemId).then((res) => setRows(res.ok ? res.data : [])); }, [item.ItemId]);
    const typeLabel = { IN: "Stock in", OUT: "Stock out", DISPENSE: "Dispensed", ADJUST: "Adjusted", IMPORT: "Excel upload" };
    return (
        <ModalComponent
            isOpen onClose={onClose} title={`Stock history · ${item.ItemName}`} size="w-full max-w-3xl" maxHeight="90vh"
            body={
                <div className="text-left">
                    {rows === null ? <p className="text-center text-sm text-gray-500 py-6">Loading...</p> : (
                        <table className="w-full text-xs">
                            <thead className="bg-gray-100 uppercase text-gray-600"><tr><th className="p-2 text-left">When</th><th className="p-2 text-left">Type</th><th className="p-2 text-right">Change</th><th className="p-2 text-right">Balance</th><th className="p-2 text-left">Details</th><th className="p-2 text-left">By</th></tr></thead>
                            <tbody>
                                {rows.map((m) => (
                                    <tr key={m.MovementId} className="border-t border-gray-100">
                                        <td className="p-2 whitespace-nowrap">{dt(m.DatePerformed)}</td><td className="p-2">{typeLabel[m.MovementType] || m.MovementType}</td>
                                        <td className={`p-2 text-right font-semibold ${m.QuantityChange < 0 ? "text-red-600" : "text-green-700"}`}>{m.QuantityChange > 0 ? "+" : ""}{fmtQty(m.QuantityChange)}</td>
                                        <td className="p-2 text-right">{fmtQty(m.QuantityAfter)}</td>
                                        <td className="p-2">{m.StudentName ? <b>{m.StudentName}</b> : null}{m.StudentName && m.Remarks ? " · " : ""}{m.Remarks}</td>
                                        <td className="p-2">{m.PerformedBy || "—"}</td>
                                    </tr>
                                ))}
                                {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-400">No movements yet</td></tr>}
                            </tbody>
                        </table>
                    )}
                </div>
            }
            buttons={[{ label: "Close", type: "blue", onClick: onClose }]}
        />
    );
};

// ── Excel bulk upload: preview first, then import ──────────────────────────────
const ImportModal = ({ onClose, onImported }) => {
    const [file, setFile] = useState(null);
    const [update, setUpdate] = useState(false);
    const [result, setResult] = useState(null);     // preview result
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const pick = (f) => { setFile(f || null); setResult(null); setError(""); };

    const run = async (commit) => {
        if (busy || !file) return;
        setBusy(true); setError("");
        const res = await clinicImport(file, commit, update);
        setBusy(false);
        if (!res.ok) { setError(res.message); return; }
        if (res.data.FileError) { setResult(null); setError(res.data.FileError); return; }
        if (commit) {
            const d = res.data;
            onImported(`${d.Inserted} item(s) added, ${d.Updated} updated, ${d.ErrorRows} row(s) failed.`);
            if (d.ErrorRows === 0) onClose(); else setResult(d);
        } else setResult(res.data);
    };

    const canImport = result && !result.Imported && result.ValidRows > 0;
    return (
        <ModalComponent
            isOpen onClose={onClose} title="Bulk Upload Items" size="w-full max-w-4xl" maxHeight="92vh"
            body={
                <div className="text-left text-sm space-y-3">
                    <p className="text-xs text-gray-600">Use the downloaded template. Preview checks every row without saving. Rows with errors are skipped; valid rows are still imported.</p>
                    <div className="flex flex-wrap items-center gap-4">
                        <input type="file" accept=".xlsx" onChange={(e) => pick(e.target.files?.[0])} className="text-sm" />
                        <label className="flex items-center gap-2 text-xs text-gray-700"><input type="checkbox" checked={update} onChange={(e) => { setUpdate(e.target.checked); setResult(null); }} />
                            Update existing items (the file's quantity is added as stock-in)</label>
                    </div>
                    {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg p-2">{error}</p>}
                    {result && (
                        <>
                            <div className="grid grid-cols-3 gap-3 text-center">
                                <div className="bg-gray-50 rounded-lg p-2"><p className="text-xs text-gray-500">Rows</p><p className="text-xl font-bold">{result.TotalRows}</p></div>
                                <div className="bg-green-50 rounded-lg p-2"><p className="text-xs text-gray-500">{result.Imported ? "Imported" : "Ready to import"}</p><p className="text-xl font-bold text-green-700">{result.ValidRows}</p></div>
                                <div className="bg-red-50 rounded-lg p-2"><p className="text-xs text-gray-500">With errors</p><p className="text-xl font-bold text-red-600">{result.ErrorRows}</p></div>
                            </div>
                            <div className="max-h-72 overflow-auto border border-gray-200 rounded-lg">
                                <table className="w-full text-xs">
                                    <thead className="bg-gray-100 sticky top-0 uppercase text-gray-600"><tr><th className="p-2 text-left">Row</th><th className="p-2 text-left">Code</th><th className="p-2 text-left">Name</th><th className="p-2 text-right">Qty</th><th className="p-2 text-left">Result</th></tr></thead>
                                    <tbody>
                                        {result.Rows.map((r) => (
                                            <tr key={r.RowNumber} className={`border-t border-gray-100 ${r.Valid ? "" : "bg-red-50"}`}>
                                                <td className="p-2">{r.RowNumber}</td><td className="p-2 font-mono">{r.ItemCode}</td><td className="p-2">{r.ItemName}</td><td className="p-2 text-right">{r.QuantityOnHand ?? ""}</td>
                                                <td className="p-2">{r.Valid ? <Badge cls="bg-green-100 text-green-700">{result.Imported ? (r.Action === "Insert" ? "Added" : "Updated") : (r.Action === "Insert" ? "Will add" : "Will update")}</Badge>
                                                    : <span className="text-red-600">{r.Errors.join(" ")}</span>}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>
            }
            buttons={[
                { label: "Close", type: "blue", onClick: onClose },
                { label: busy ? "Please wait..." : "Preview", type: "yellow", onClick: () => run(false) },
                { label: busy ? "Please wait..." : `Import ${canImport ? result.ValidRows : ""} valid row(s)`.trim(), type: "green", onClick: () => { if (canImport) run(true); } },
            ]}
        />
    );
};

export default ClinicInventory;
