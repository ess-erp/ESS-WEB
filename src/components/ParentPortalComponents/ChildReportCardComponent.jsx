import { useCallback, useEffect, useState } from "react";
import DataTable from "react-data-table-component";
import { Download, Eye } from "lucide-react";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import { fetchChildArcPdf, fetchChildrenArc, fetchChildrenArcHolds } from "../../states/ParentState/Action";

const formatDate = (value) => {
    const d = value ? new Date(value) : null;
    if (!d || Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("en-US", { month: "short", day: "2-digit", year: "numeric", hour: "numeric", minute: "2-digit" });
};

const saveBlob = (blob, fileName) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const ChildReportCardComponent = () => {
    const [rows, setRows] = useState([]);
    const [holds, setHolds] = useState([]);   // children whose ARC is on hold, with the reasons
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [viewer, setViewer] = useState({ open: false, loading: false, url: "", blob: null, fileName: "", row: null, error: "" });

    const load = useCallback(async () => {
        setLoading(true);
        const [res, holdRes] = await Promise.all([fetchChildrenArc(), fetchChildrenArcHolds()]);
        setHolds(holdRes.ok ? holdRes.data : []);
        setLoading(false);
        if (res.ok) {
            setRows(res.data);
            setError("");
        } else {
            setRows([]);
            setError(res.error);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const query = (row, download = false) => ({ studentId: row.StudentId, calendarId: row.CalendarId, term: row.Term, download });

    const closeViewer = () => {
        setViewer((v) => {
            if (v.url) URL.revokeObjectURL(v.url);
            return { open: false, loading: false, url: "", blob: null, fileName: "", row: null, error: "" };
        });
    };
    const handleView = async (row) => {
        setViewer({ open: true, loading: true, url: "", blob: null, fileName: "", row, error: "" });
        const res = await fetchChildArcPdf(query(row));
        if (!res.ok) {
            setViewer((v) => ({ ...v, loading: false, error: res.error }));
            return;
        }
        const url = URL.createObjectURL(new Blob([res.blob], { type: "application/pdf" }));
        setViewer((v) => ({ ...v, loading: false, url, blob: res.blob, fileName: res.fileName }));
    };
    const handleDownload = async (row) => {
        const res = await fetchChildArcPdf(query(row, true));
        if (res.ok) saveBlob(res.blob, res.fileName);
        else setViewer({ open: true, loading: false, url: "", blob: null, fileName: "", row, error: res.error });
    };

    const columns = [
        { name: "Student", grow: 2, minWidth: "220px", cell: (r) => <span className="font-semibold text-gray-900">{r.StudentName}</span> },
        { name: "School Year", minWidth: "130px", cell: (r) => r.SchoolYear || "-" },
        { name: "Grading Period", minWidth: "150px", cell: (r) => r.GradingPeriod },
        { name: "Date Released", minWidth: "190px", cell: (r) => formatDate(r.DateReleased) },
        {
            name: "Action",
            center: true,
            minWidth: "130px",
            cell: (r) => (
                <div className="flex items-center gap-1">
                    <button type="button" title="View" aria-label={`View report card of ${r.StudentName}`} onClick={() => handleView(r)} className="p-2 rounded-full text-blue-600 hover:bg-blue-50">
                        <Eye size={18} />
                    </button>
                    <button type="button" title="Download" aria-label={`Download report card of ${r.StudentName}`} onClick={() => handleDownload(r)} className="p-2 rounded-full text-green-600 hover:bg-green-50">
                        <Download size={18} />
                    </button>
                </div>
            ),
        },
    ];

    return (
        <div className="flex flex-col space-y-4">
            {holds.map((h) => (
                <div key={h.StudentId} className="bg-red-50 border border-red-300 text-red-800 px-4 py-3 rounded-lg text-sm space-y-1" role="status">
                    <p className="font-bold">The report card (ARC) of {h.StudentName} for S.Y. {h.SchoolYear} is on hold</p>
                    {(h.Reasons || []).map((r, i) => (
                        <p key={i}><b>{r.Title}:</b> {r.Message}</p>
                    ))}
                </div>
            ))}
            {error && (
                <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-sm" role="alert">{error}</div>
            )}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <DataTable
                    columns={columns}
                    data={rows}
                    progressPending={loading}
                    pagination
                    highlightOnHover
                    noDataComponent={<div className="py-6 text-sm text-gray-500">No report card has been released yet.</div>}
                />
            </div>
            <ModalComponent
                isOpen={viewer.open}
                onClose={closeViewer}
                title={viewer.row ? `Report Card - ${viewer.row.StudentName}, ${viewer.row.GradingPeriod}` : "Report Card"}
                size="w-[900px] max-w-[95vw]"
                body={
                    <div className="mt-2">
                        {viewer.loading && <p className="text-sm text-gray-500 py-10 text-center">Loading the report card...</p>}
                        {viewer.error && <p className="text-sm text-red-600 py-10 text-center">{viewer.error}</p>}
                        {viewer.url && <iframe src={viewer.url} title="ARC PDF" className="w-full h-[70vh] border border-gray-200 rounded" />}
                    </div>
                }
                buttons={[
                    { label: "Download", type: "green", disabled: !viewer.blob, closeOnClick: false, onClick: () => viewer.blob && saveBlob(viewer.blob, viewer.fileName || "ARC.pdf") },
                    { label: "Close", type: "blue", onClick: closeViewer },
                ]}
            />
        </div>
    );
};

export default ChildReportCardComponent;