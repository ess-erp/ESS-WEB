import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DataTable from "react-data-table-component";
import { Download, Eye, FileSpreadsheet, FileText, Search, Send } from "lucide-react";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import {
    exportArcList,
    fetchArcFilters,
    fetchArcList,
    fetchArcPdf,
    releaseArc,
} from "../../states/SruState/Action";

const formatDate = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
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

const ArcReleasingDataTable = () => {
    // Filters
    const [filters, setFilters] = useState({ SchoolYears: [], Sections: [], GradingPeriods: [] });
    const [filtersLoading, setFiltersLoading] = useState(true);
    const [year, setYear] = useState(null);
    const [section, setSection] = useState(null);
    const [period, setPeriod] = useState(null);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    // Table
    const [rows, setRows] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [counts, setCounts] = useState({ studentCount: 0, releasedCount: 0, notReleasedCount: 0 });
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [reloadKey, setReloadKey] = useState(0);
    const listRequest = useRef(0);

    // Actions: "", "excel", "pdf", "release"
    const [busy, setBusy] = useState("");
    const [viewer, setViewer] = useState({ open: false, loading: false, url: "", blob: null, fileName: "", row: null, error: "" });
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [resultModal, setResultModal] = useState({ open: false, title: "", message: "" });

    const sectionOptions = useMemo(
        () => filters.Sections.map((s) => ({ value: s.SectionId, label: [s.LevelName, s.SectionName].filter(Boolean).join(" - ") })),
        [filters.Sections]
    );

    const showError = (message) => setResultModal({ open: true, title: "Error", message });

    // School years, sections of the selected year, grading periods
    // The API returns the active school year, its sections and the School Calendar's active term
    const loadFilters = useCallback(async () => {
        setFiltersLoading(true);
        const res = await fetchArcFilters("");
        setFiltersLoading(false);
        if (!res.ok) {
            showError(res.error);
            return;
        }
        const data = res.data;
        setFilters(data);
        const selected = data.SchoolYears.find((y) => y.CalendarId === data.CalendarId);
        if (selected) setYear({ value: selected.CalendarId, label: `${selected.SchoolYear}${selected.IsActive ? " (Active)" : ""}` });
        // The ARC follows the School Calendar's active term (decided by the API)
        setPeriod({ value: data.CurrentTerm, label: data.ActiveTermLabel || `Term ${data.CurrentTerm}` });
        // Sections belong to a school year: keep the selection only when it still exists
        setSection((prev) => (prev && data.Sections.some((s) => s.SectionId === prev.value) ? prev : null));
    }, []);

    useEffect(() => {
        loadFilters();
    }, [loadFilters]);

    // Search is debounced
    useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 400);
        return () => clearTimeout(t);
    }, [search]);

    const ready = Boolean(year && section && period);

    useEffect(() => {
        if (!ready) {
            setRows([]);
            setTotalRecords(0);
            setCounts({ studentCount: 0, releasedCount: 0, notReleasedCount: 0 });
            return;
        }
        const requestId = ++listRequest.current;
        setLoading(true);
        fetchArcList({
            calendarId: year.value,
            sectionId: section.value,
            term: period.value,
            search: debouncedSearch,
            page,
            pageSize,
        }).then((res) => {
            if (requestId !== listRequest.current) return;
            setLoading(false);
            if (!res.ok) {
                setRows([]);
                setTotalRecords(0);
                showError(res.error);
                return;
            }
            setRows(res.data);
            setTotalRecords(res.totalRecords);
            setCounts({ studentCount: res.studentCount, releasedCount: res.releasedCount, notReleasedCount: res.notReleasedCount });
        });
    }, [ready, year, section, period, debouncedSearch, page, pageSize, reloadKey]);

    const handleSectionChange = (option) => {
        setSection(option);
        setPage(1);
    };

    // ---- View ARC (PDF in a modal) ----
    const closeViewer = () => {
        setViewer((v) => {
            if (v.url) URL.revokeObjectURL(v.url);
            return { open: false, loading: false, url: "", blob: null, fileName: "", row: null, error: "" };
        });
    };
    const handleView = async (row) => {
        setViewer({ open: true, loading: true, url: "", blob: null, fileName: "", row, error: "" });
        const res = await fetchArcPdf({ studentId: row.StudentId, calendarId: year.value, term: period.value });
        if (!res.ok) {
            setViewer((v) => ({ ...v, loading: false, error: res.error }));
            return;
        }
        const url = URL.createObjectURL(new Blob([res.blob], { type: "application/pdf" }));
        setViewer((v) => ({ ...v, loading: false, url, blob: res.blob, fileName: res.fileName }));
    };

    // ---- Excel / PDF of the whole filtered list ----
    const handleExport = async (format) => {
        if (!ready || busy) return;
        setBusy(format);
        const res = await exportArcList({
            calendarId: year.value,
            sectionId: section.value,
            term: period.value,
            search: debouncedSearch,
            format,
        });
        setBusy("");
        if (!res.ok) {
            showError(res.error);
            return;
        }
        saveBlob(res.blob, res.fileName);
    };

    // ---- Release ----
    const handleRelease = async () => {
        setBusy("release");
        const res = await releaseArc({ calendarId: year.value, sectionId: section.value, term: period.value });
        setBusy("");
        if (!res.ok) {
            showError(res.error);
            return;
        }
        setResultModal({
            open: true,
            title: "ARC released",
            message: `${res.releasedCount} ARC${res.releasedCount === 1 ? "" : "s"} newly released. ${res.alreadyReleasedCount} already released.`
                + (res.blockedCount > 0
                    ? ` ${res.blockedCount} not released (on hold: past-due tuition, CFW or Academic hold); the students and parents were told why and which office to contact.`
                    : ""),
        });
        setReloadKey((k) => k + 1);
    };

    const columns = [
        { name: "Student No.", selector: (r) => r.StudentNumber, sortable: false, minWidth: "130px", cell: (r) => r.StudentNumber || "-" },
        { name: "LRN", minWidth: "150px", cell: (r) => r.Lrn || "-" },
        { name: "Student Name", grow: 2, minWidth: "220px", cell: (r) => <span className="font-semibold text-gray-900">{r.StudentName || "-"}</span> },
        { name: "Level / Section", minWidth: "170px", cell: (r) => [r.LevelName, r.SectionName].filter(Boolean).join(" - ") || "-" },
        {
            name: "Grade Status",
            minWidth: "170px",
            cell: (r) => (
                <span className={`text-xs font-semibold px-2 py-1 rounded-full ${r.GradeStatus === "Finalized" ? "bg-blue-100 text-blue-700" : "bg-yellow-100 text-yellow-700"}`}>
                    {r.GradeStatus}
                </span>
            ),
        },
        {
            name: "Release Status",
            minWidth: "320px",
            wrap: true,
            cell: (r) => (
                <div className="py-1">
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${r.IsReleased ? "bg-green-100 text-green-700" : r.IsBlocked ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-600"}`}>
                        {r.IsReleased ? "Released" : r.IsBlocked ? "On hold" : "Not released"}
                    </span>
                    {r.IsReleased && <p className="text-xs text-gray-500 mt-1">{formatDate(r.DateReleased)}</p>}
                    {!r.IsReleased && r.IsBlocked && (r.HoldReasons || []).map((h, i) => (
                        <p key={i} className="text-[11px] text-red-700 mt-1" title={h.Message}>
                            <b>{h.Office === "FINANCE" ? "Finance" : h.Office === "CFW" ? "CFW" : "Academic"}:</b> {h.Message}
                        </p>
                    ))}
                </div>
            ),
        },
        {
            name: "Action",
            center: true,
            minWidth: "90px",
            cell: (r) => (
                <button
                    type="button"
                    title="View ARC"
                    aria-label={`View ARC of ${r.StudentName}`}
                    onClick={() => handleView(r)}
                    className="p-2 rounded-full text-blue-600 hover:bg-blue-50"
                >
                    <Eye size={18} />
                </button>
            ),
        },
    ];

    const btnBase = "inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed";
    const actionsDisabled = !ready || Boolean(busy);
    const sectionLabel = section?.label || "";
    const periodLabel = period?.label || "";

    return (
        <div className="flex flex-col space-y-4">
            {/* Filters */}
            <div className="bg-white border border-gray-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                    <p className="block mb-2 text-sm font-medium text-gray-900"><strong>School Year</strong></p>
                    <p className="border border-gray-200 bg-gray-50 rounded-md px-3 py-2 text-sm text-gray-800">
                        {filtersLoading ? "Loading..." : filters.SchoolYear || year?.label || "—"}
                    </p>
                </div>
                <SearchableSelect
                    label="Section"
                    options={sectionOptions}
                    value={section}
                    onChange={handleSectionChange}
                    placeholder="Select section"
                    isLoading={filtersLoading}
                    isDisabled={!year}
                    noOptionsMessage="No sections for this school year"
                />
                <div>
                    <p className="block mb-2 text-sm font-medium text-gray-900"><strong>Active Term</strong></p>
                    <p className="border border-green-200 bg-green-50 rounded-md px-3 py-2 text-sm text-green-800" title="From the School Calendar">
                        {filtersLoading ? "Loading..." : periodLabel || "—"}
                    </p>
                    {!filtersLoading && filters.ActiveTermActivity && (
                        <p className="text-xs text-gray-500 mt-1">
                            {filters.ActiveTermActivity}
                            {filters.ActiveTermStartDate && ` · ${new Date(filters.ActiveTermStartDate).toLocaleDateString("en-PH")} – ${filters.ActiveTermEndDate ? new Date(filters.ActiveTermEndDate).toLocaleDateString("en-PH") : ""}`}
                            {filters.IsTermOngoing === false && " (ended; latest term)"}
                        </p>
                    )}
                </div>                <div>
                    <label htmlFor="arc-search" className="block mb-2 text-sm font-medium text-gray-900"><strong>Search</strong></label>
                    <div className="relative">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            id="arc-search"
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Name, student no. or LRN"
                            className="w-full border border-gray-300 rounded-md pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                        />
                    </div>
                </div>
            </div>

            {/* Summary chips */}
            {ready && (
                <div className="flex flex-wrap gap-2 text-sm">
                    <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-700 font-semibold">Total: {counts.studentCount}</span>
                    <span className="px-3 py-1 rounded-full bg-green-100 text-green-700 font-semibold">Released: {counts.releasedCount}</span>
                    <span className="px-3 py-1 rounded-full bg-yellow-100 text-yellow-700 font-semibold">Not released: {counts.notReleasedCount}</span>
                    {rows.some((r) => r.IsBlocked && !r.IsReleased) && (
                        <span className="px-3 py-1 rounded-full bg-red-100 text-red-700 font-semibold">On hold (this page): {rows.filter((r) => r.IsBlocked && !r.IsReleased).length}</span>
                    )}
                </div>
            )}

            {/* Table */}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <DataTable
                    columns={columns}
                    data={rows}
                    progressPending={loading}
                    pagination
                    paginationServer
                    paginationTotalRows={totalRecords}
                    paginationPerPage={pageSize}
                    paginationDefaultPage={page}
                    onChangePage={(p) => setPage(p)}
                    onChangeRowsPerPage={(n, p) => { setPageSize(n); setPage(p); }}
                    highlightOnHover
                    noDataComponent={
                        <div className="py-6 text-sm text-gray-500">
                            {ready ? "No students found." : "Select a school year, section and grading period to list the students."}
                        </div>
                    }
                />

                {/* Buttons at the bottom of the table */}
                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-gray-200 bg-gray-50 px-4 py-3">
                    <button
                        type="button"
                        onClick={() => handleExport("excel")}
                        disabled={actionsDisabled}
                        className={`${btnBase} bg-emerald-600 hover:bg-emerald-700`}
                    >
                        <FileSpreadsheet size={16} />
                        {busy === "excel" ? "Downloading..." : "Download Excel"}
                    </button>
                    <button
                        type="button"
                        onClick={() => handleExport("pdf")}
                        disabled={actionsDisabled}
                        className={`${btnBase} bg-red-600 hover:bg-red-700`}
                    >
                        <FileText size={16} />
                        {busy === "pdf" ? "Downloading..." : "Download PDF"}
                    </button>
                    <button
                        type="button"
                        onClick={() => setConfirmOpen(true)}
                        disabled={actionsDisabled || counts.studentCount === 0}
                        className={`${btnBase} bg-green-600 hover:bg-green-700`}
                    >
                        <Send size={16} />
                        {busy === "release" ? "Releasing..." : "Release ARC"}
                    </button>
                </div>
            </div>

            {/* View ARC */}
            <ModalComponent
                isOpen={viewer.open}
                onClose={closeViewer}
                title={viewer.row ? `ARC - ${viewer.row.StudentName}` : "ARC"}
                size="w-[900px] max-w-[95vw]"
                body={
                    <div className="mt-2">
                        {viewer.loading && <p className="text-sm text-gray-500 py-10 text-center">Generating the ARC...</p>}
                        {viewer.error && <p className="text-sm text-red-600 py-10 text-center">{viewer.error}</p>}
                        {viewer.url && <iframe src={viewer.url} title="ARC PDF" className="w-full h-[70vh] border border-gray-200 rounded" />}
                    </div>
                }
                buttons={[
                    {
                        label: <span className="inline-flex items-center gap-2"><Download size={14} /> Download</span>,
                        type: "green",
                        disabled: !viewer.blob,
                        closeOnClick: false,
                        onClick: () => viewer.blob && saveBlob(viewer.blob, viewer.fileName || "ARC.pdf"),
                    },
                    { label: "Close", type: "blue", onClick: closeViewer },
                ]}
            />

            {/* Confirm release */}
            <ModalComponent
                isOpen={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                title="Release ARC"
                body={
                    <p className="text-sm text-gray-700 mt-2">
                        Release the ARC of {counts.studentCount} student{counts.studentCount === 1 ? "" : "s"} of {sectionLabel}, {periodLabel}? Students and parents will be able to view it.
                        {" "}Students with past-due tuition or an active CFW / Academic hold are not released; they and their parents are told why and which office to contact.
                    </p>
                }
                buttons={[
                    { label: "Cancel", type: "red", onClick: () => setConfirmOpen(false) },
                    { label: "Release", type: "green", onClick: () => { setConfirmOpen(false); handleRelease(); } },
                ]}
            />

            {/* Success / error */}
            <ModalComponent
                isOpen={resultModal.open}
                onClose={() => setResultModal((m) => ({ ...m, open: false }))}
                title={resultModal.title}
                body={<p className="text-sm text-gray-700 mt-2">{resultModal.message}</p>}
                buttons={[{ label: "OK", type: resultModal.title === "Error" ? "red" : "green", onClick: () => setResultModal((m) => ({ ...m, open: false })) }]}
            />
        </div>
    );
};

export default ArcReleasingDataTable;