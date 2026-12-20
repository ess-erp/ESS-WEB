import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, Eye, FileText, Plus, Search, Trash2 } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import {
    clinicSearchStudents, clinicStudentProfile, clinicDocuments, clinicUploadDocument, clinicDocumentBlob, clinicDeleteDocument, saveBlobAs,
} from "../../states/ClinicState/Action";

const DOCUMENT_TYPES = ["Medical Certificate", "Health Clearance", "Immunization Record", "Doctor's Note", "Other"];
const MAX_BYTES = 10 * 1024 * 1024;
const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent";
const labelCls = "block text-xs font-semibold text-gray-700 mb-1";
const day = (d) => (d ? new Date(d).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : "—");
const size = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

const ClinicDocuments = () => {
    const [search, setSearch] = useState("");
    const [results, setResults] = useState([]);
    const [profile, setProfile] = useState(null);
    const [docs, setDocs] = useState([]);
    const [showUpload, setShowUpload] = useState(false);
    const [viewer, setViewer] = useState(null);          // { doc, url }
    const [confirmDelete, setConfirmDelete] = useState(null);
    const [notice, setNotice] = useState(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => { document.title = "Student Documents | Clinic"; }, []);

    useEffect(() => {
        if (search.trim().length < 2) { setResults([]); return undefined; }
        const t = setTimeout(async () => { const res = await clinicSearchStudents(search.trim()); if (res.ok) setResults(res.data || []); }, 300);
        return () => clearTimeout(t);
    }, [search]);

    const loadDocs = useCallback(async (studentId) => {
        const res = await clinicDocuments(studentId);
        if (res.ok) setDocs(res.data || []); else setNotice({ type: "warning", title: "Unable to load", message: res.message });
    }, []);

    const pick = async (s) => {
        setResults([]); setSearch("");
        const res = await clinicStudentProfile(s.StudentId);
        if (!res.ok) { setNotice({ type: "warning", title: "Unable to load student", message: res.message }); return; }
        setProfile(res.data);
        loadDocs(s.StudentId);
    };

    const openDoc = async (d) => {
        setBusy(true);
        const res = await clinicDocumentBlob(d.DocumentId);
        setBusy(false);
        if (!res.ok) { setNotice({ type: "warning", title: "Unable to open", message: res.message }); return; }
        setViewer({ doc: d, url: URL.createObjectURL(res.blob) });
    };
    const closeViewer = () => { if (viewer) URL.revokeObjectURL(viewer.url); setViewer(null); };

    const download = async (d) => {
        setBusy(true);
        const res = await clinicDocumentBlob(d.DocumentId, true);
        setBusy(false);
        if (!res.ok) setNotice({ type: "warning", title: "Unable to download", message: res.message });
        else saveBlobAs(res.blob, d.FileName);
    };

    const remove = async () => {
        const d = confirmDelete;
        setConfirmDelete(null);
        setBusy(true);
        const res = await clinicDeleteDocument(d.DocumentId);
        setBusy(false);
        setNotice(res.ok ? { type: "success", title: "Document deleted", message: res.message } : { type: "warning", title: "Unable to delete", message: res.message });
        if (res.ok) { loadDocs(profile.StudentId); setProfile((p) => ({ ...p, DocumentCount: Math.max(0, (p.DocumentCount || 1) - 1) })); }
    };

    return (
        <div className="flex-1 h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4"><Breadcrumb items={[{ label: "Clinic", href: "/clinic/queue" }, { label: "Student Documents", href: "/clinic/documents" }]} /></div>
            <h2 className="text-2xl font-bold text-green-500 text-center mb-4">Student Clinic Documents</h2>
            <div className="bg-green-50 border border-green-400 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">
                <strong>Confidential: </strong>these documents are visible only to Clinic staff. Every upload, view, download and delete is logged.
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 mb-4 relative">
                <label className={labelCls}>Find a student</label>
                <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input className={`${inputCls} pl-9`} placeholder="Student number, LRN or name (at least 2 characters)" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
                {results.length > 0 && (
                    <div className="absolute left-4 right-4 mt-1 z-20 bg-white border border-gray-200 rounded-lg shadow-lg max-h-72 overflow-y-auto divide-y divide-gray-100">
                        {results.map((s) => (
                            <button key={s.StudentId} onClick={() => pick(s)} className="w-full text-left px-4 py-2 hover:bg-green-50 text-sm">
                                <span className="font-semibold">{s.FullName}</span> <span className="font-mono text-xs text-gray-500">{s.StudentNumber}</span>
                                <span className="block text-xs text-gray-500">{[s.LevelName, s.SectionName].filter(Boolean).join(" · ")}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {profile && (
                <>
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div className="col-span-2"><p className="text-xs text-gray-500">Student</p><p className="text-lg font-bold">{profile.FullName}</p><p className="font-mono text-xs text-gray-500">{profile.StudentNumber}</p></div>
                        <div><p className="text-xs text-gray-500">Grade / Section</p><p className="font-semibold">{[profile.LevelName, profile.SectionName].filter(Boolean).join(" · ") || "—"}</p></div>
                        <div><p className="text-xs text-gray-500">Gender / Birth date</p><p className="font-semibold">{profile.Gender || "—"} · {day(profile.DateOfBirth)}</p></div>
                        <div className="col-span-2"><p className="text-xs text-gray-500">Guardian</p><p className="font-semibold">{profile.GuardianName || "—"}{profile.GuardianRelationship ? ` (${profile.GuardianRelationship})` : ""}</p></div>
                        <div><p className="text-xs text-gray-500">Guardian mobile</p><p className="font-semibold">{profile.GuardianMobile || "—"}</p></div>
                        <div><p className="text-xs text-gray-500">Guardian email</p><p className="font-semibold break-all">{profile.GuardianEmail || "—"}</p></div>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-6">
                        <div className="px-4 py-3 bg-green-600 text-white font-bold text-sm flex items-center">
                            Documents ({docs.length})
                            <button onClick={() => setShowUpload(true)} className="ml-auto flex items-center gap-1 bg-white text-green-700 px-3 py-1 rounded-lg text-xs font-semibold"><Plus size={14} /> Upload document</button>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-gray-100 text-xs uppercase text-gray-600"><tr>
                                    <th className="px-4 py-2 text-left">Type</th><th className="px-4 py-2 text-left">Title</th><th className="px-4 py-2 text-left">Date</th>
                                    <th className="px-4 py-2 text-left">Expires</th><th className="px-4 py-2 text-left">File</th><th className="px-4 py-2 text-left">Uploaded</th><th /></tr></thead>
                                <tbody>
                                    {docs.map((d) => (
                                        <tr key={d.DocumentId} className="border-t border-gray-100">
                                            <td className="px-4 py-2">{d.DocumentType}</td>
                                            <td className="px-4 py-2"><p className="font-medium">{d.Title}</p>{d.Description && <p className="text-xs text-gray-500">{d.Description}</p>}</td>
                                            <td className="px-4 py-2">{day(d.DocumentDate)}</td>
                                            <td className="px-4 py-2">{d.ExpiryDate ? <span className={d.IsExpired ? "text-red-600 font-semibold" : ""}>{day(d.ExpiryDate)}{d.IsExpired ? " (expired)" : ""}</span> : "—"}</td>
                                            <td className="px-4 py-2 text-xs"><FileText size={14} className="inline mr-1 text-gray-400" />{d.FileName} · {size(d.FileSize)}</td>
                                            <td className="px-4 py-2 text-xs">{d.UploadedBy || "—"}<br />{day(d.DateUploaded)}</td>
                                            <td className="px-4 py-2 text-right whitespace-nowrap">
                                                <button disabled={busy} title="View" onClick={() => openDoc(d)} className="text-green-700 mr-3"><Eye size={17} /></button>
                                                <button disabled={busy} title="Download" onClick={() => download(d)} className="text-blue-600 mr-3"><Download size={17} /></button>
                                                <button disabled={busy} title="Delete" onClick={() => setConfirmDelete(d)} className="text-red-500"><Trash2 size={17} /></button>
                                            </td>
                                        </tr>
                                    ))}
                                    {docs.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-400">No documents uploaded for this student yet</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {showUpload && profile && (
                <UploadModal student={profile} onClose={() => setShowUpload(false)} onDone={(res) => {
                    setShowUpload(false);
                    setNotice(res.ok ? { type: "success", title: "Document uploaded", message: res.message } : { type: "warning", title: "Unable to upload", message: res.message });
                    if (res.ok) { loadDocs(profile.StudentId); setProfile((p) => ({ ...p, DocumentCount: (p.DocumentCount || 0) + 1 })); }
                }} />
            )}

            <ModalComponent
                isOpen={!!viewer} onClose={closeViewer} title={viewer?.doc.Title || ""} size="w-full max-w-4xl" maxHeight="92vh"
                body={viewer && (viewer.doc.ContentType === "application/pdf"
                    ? <iframe title={viewer.doc.Title} src={viewer.url} className="w-full" style={{ height: "68vh" }} />
                    : <img src={viewer.url} alt={viewer.doc.Title} className="max-w-full max-h-[68vh] mx-auto" />)}
                buttons={[{ label: "Close", type: "blue", onClick: closeViewer }]}
            />
            <ModalComponent
                isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete this document?"
                body={<div className="flex flex-col items-center gap-3"><AlertTriangle size={44} className="text-yellow-500" />
                    <p className="text-sm text-gray-700">“{confirmDelete?.Title}” will be removed from the student's list. The deletion is logged.</p></div>}
                buttons={[{ label: "Cancel", type: "blue", onClick: () => setConfirmDelete(null) }, { label: "Delete", type: "red", onClick: remove }]}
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

const UploadModal = ({ student, onClose, onDone }) => {
    const [f, setF] = useState({ type: DOCUMENT_TYPES[0], title: "", description: "", docDate: "", expiry: "", file: null });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const pickFile = (file) => {
        setError("");
        if (!file) { setF({ ...f, file: null }); return; }
        if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) { setError("Only PDF, JPG or PNG files are allowed."); return; }
        if (file.size > MAX_BYTES) { setError("The file must be 10 MB or smaller."); return; }
        setF({ ...f, file });
    };

    const submit = async () => {
        if (busy) return;
        if (!f.file) { setError("Choose a file to upload."); return; }
        const form = new FormData();
        form.append("StudentId", student.StudentId);
        form.append("DocumentType", f.type);
        form.append("Title", f.title.trim() || f.type);
        form.append("Description", f.description.trim());
        if (f.docDate) form.append("DocumentDate", f.docDate);
        if (f.expiry) form.append("ExpiryDate", f.expiry);
        form.append("File", f.file);
        setBusy(true);
        const res = await clinicUploadDocument(form);
        setBusy(false);
        onDone(res);
    };

    return (
        <ModalComponent
            isOpen onClose={onClose} title="Upload Clinic Document" size="w-full max-w-lg"
            body={
                <div className="text-left space-y-3 text-sm">
                    <p className="bg-gray-50 rounded-lg p-2 text-xs"><b>{student.FullName}</b> · {student.StudentNumber}</p>
                    <div><label className={labelCls}>Document type</label>
                        <select className={inputCls} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{DOCUMENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
                    <div><label className={labelCls}>Title</label><input className={inputCls} maxLength={150} placeholder={f.type} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
                    <div><label className={labelCls}>Notes (optional)</label><input className={inputCls} maxLength={500} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
                    <div className="grid grid-cols-2 gap-3">
                        <div><label className={labelCls}>Document date</label><input type="date" className={inputCls} value={f.docDate} onChange={(e) => setF({ ...f, docDate: e.target.value })} /></div>
                        <div><label className={labelCls}>Expiry date</label><input type="date" className={inputCls} min={f.docDate || undefined} value={f.expiry} onChange={(e) => setF({ ...f, expiry: e.target.value })} /></div>
                    </div>
                    <div><label className={labelCls}>File (PDF, JPG or PNG, up to 10 MB)</label>
                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => pickFile(e.target.files?.[0])} className="text-sm" /></div>
                    {error && <p className="text-xs text-red-600">{error}</p>}
                </div>
            }
            buttons={[
                { label: "Cancel", type: "red", onClick: onClose },
                { label: busy ? "Uploading..." : "Upload", type: "green", onClick: submit },
            ]}
        />
    );
};

export default ClinicDocuments;
