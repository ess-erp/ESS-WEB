import { useEffect, useMemo, useRef, useState } from "react";
import DataTable from "react-data-table-component";
import { FileSpreadsheet, Search, Trash2, UserPlus } from "lucide-react";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import {
    addPreSectionStudent,
    exportPreSection,
    fetchPreSectionFilters,
    fetchPreSectionList,
    removePreSection,
    searchPreSectionStudents,
} from "../../states/SruState/Action";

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
const sectionLabel = (s) => [s.LevelName, s.SectionName].filter(Boolean).join(" - ");
const CLASSIFICATIONS = ["OLD", "NEW", "RETURNEE"];
const classificationOptions = CLASSIFICATIONS.map((c) => ({ value: c, label: c }));
const enrollmentOptions = [
    { value: "Enrolled", label: "Enrolled" },
    { value: "NotEnrolled", label: "Not Enrolled" },
];
const emptySummary = { Old: 0, New: 0, Returnee: 0, TotalEnrolled: 0, TotalPreSectioned: 0, NotEnrolled: 0, TargetCalendarExists: true };
const emptyAdd = { open: false, search: "", results: [], searching: false, student: null, section: null, classification: null, remarks: "", saving: false, error: "" };

const SummaryCard = ({ label, value, color }) => (
    <div className={`rounded-lg border p-4 ${color}`}>
        <p className="text-xs font-semibold uppercase tracking-wide">{label}</p>
        <p className="text-3xl font-bold mt-1">{value}</p>
    </div>
);

// SRU: pre-section list of next school year with enrollment status, summary, breakdown and Excel report
const PreSectionDataTable = () => {
    const [filters, setFilters] = useState({ TargetSchoolYears: [], Levels: [], Strands: [], Advisers: [], Sections: [] });
    const [filtersLoading, setFiltersLoading] = useState(true);
    const [schoolYear, setSchoolYear] = useState(null);
    const [level, setLevel] = useState(null);
    const [strand, setStrand] = useState(null);
    const [adviser, setAdviser] = useState(null);
    const [section, setSection] = useState(null);
    const [enrollment, setEnrollment] = useState(null);
    const [classification, setClassification] = useState(null);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    const [rows, setRows] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [summary, setSummary] = useState(emptySummary);
    const [breakdown, setBreakdown] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [reloadKey, setReloadKey] = useState(0);
    const listRequest = useRef(0);

    const [downloading, setDownloading] = useState(false);
    const [addModal, setAddModal] = useState(emptyAdd);
    const [removeTarget, setRemoveTarget] = useState(null);
    const [resultModal, setResultModal] = useState({ open: false, title: "", message: "" });
    const showResult = (title, message) => setResultModal({ open: true, title, message });

    useEffect(() => {
        (async () => {
            setFiltersLoading(true);
            const res = await fetchPreSectionFilters();
            setFiltersLoading(false);
            if (!res.ok) {
                showResult("Error", res.error);
                return;
            }
            setFilters(res.data);
            if (res.data.DefaultTargetSchoolYear) setSchoolYear({ value: res.data.DefaultTargetSchoolYear, label: res.data.DefaultTargetSchoolYear });
        })();
    }, []);

    useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 400);
        return () => clearTimeout(t);
    }, [search]);

    const yearOptions = useMemo(() => filters.TargetSchoolYears.map((y) => ({ value: y, label: y })), [filters.TargetSchoolYears]);
    const levelOptions = useMemo(() => filters.Levels.map((l) => ({ value: l.LevelId, label: l.LevelName })), [filters.Levels]);
    const strandOptions = useMemo(
        () => filters.Strands.filter((s) => !level || s.LevelId == null || s.LevelId === level.value).map((s) => ({ value: s.StrandId, label: s.StrandName })),
        [filters.Strands, level]
    );
    const adviserOptions = useMemo(() => filters.Advisers.map((a) => ({ value: a.UserId, label: a.Name })), [filters.Advisers]);
    const allSectionOptions = useMemo(() => filters.Sections.map((s) => ({ value: s.SectionId, label: sectionLabel(s), levelId: s.LevelId })), [filters.Sections]);
    const sectionOptions = useMemo(
        () => allSectionOptions.filter((s) => !level || s.levelId === level.value),
        [allSectionOptions, level]
    );

    const query = useMemo(() => ({
        TargetSchoolYear: schoolYear?.value,
        LevelId: level?.value,
        StrandId: strand?.value,
        AdviserUserId: adviser?.value,
        TargetSectionId: section?.value,
        Enrollment: enrollment?.value,
        Classification: classification?.value,
        Search: debouncedSearch,
    }), [schoolYear, level, strand, adviser, section, enrollment, classification, debouncedSearch]);

    useEffect(() => {
        if (!schoolYear) {
            setRows([]);
            setTotalRecords(0);
            setSummary(emptySummary);
            setBreakdown([]);
            return;
        }
        const requestId = ++listRequest.current;
        setLoading(true);
        fetchPreSectionList({ ...query, Page: page, PageSize: pageSize }).then((res) => {
            if (requestId !== listRequest.current) return;
            setLoading(false);
            if (!res.ok) {
                setRows([]);
                setTotalRecords(0);
                showResult("Error", res.error);
                return;
            }
            setRows(res.data.Rows || []);
            setTotalRecords(res.data.TotalRecords || 0);
            setSummary(res.data.Summary || emptySummary);
            setBreakdown(res.data.Breakdown || []);
        });
    }, [schoolYear, query, page, pageSize, reloadKey]);

    // Changing a filter returns to page 1
    const onFilter = (setter) => (option) => {
        setter(option);
        setPage(1);
    };
    const onLevel = (option) => {
        setLevel(option);
        setStrand(null);
        setSection((s) => (s && option && allSectionOptions.find((x) => x.value === s.value)?.levelId !== option.value ? null : s));
        setPage(1);
    };

    const handleDownload = async () => {
        if (!schoolYear || downloading) return;
        setDownloading(true);
        const res = await exportPreSection(query);
        setDownloading(false);
        if (!res.ok) {
            showResult("Error", res.error);
            return;
        }
        saveBlob(res.blob, res.fileName);
    };

    // ---- Add Student modal ----
    const addSearchRequest = useRef(0);
    useEffect(() => {
        if (!addModal.open) return;
        const term = addModal.search.trim();
        if (term.length < 2) {
            setAddModal((m) => ({ ...m, results: [], searching: false }));
            return;
        }
        const requestId = ++addSearchRequest.current;
        setAddModal((m) => ({ ...m, searching: true }));
        const t = setTimeout(async () => {
            const res = await searchPreSectionStudents(term, schoolYear?.value);
            if (requestId !== addSearchRequest.current) return;
            setAddModal((m) => ({ ...m, searching: false, results: res.ok ? res.data || [] : [], error: res.ok ? "" : res.error }));
        }, 400);
        return () => clearTimeout(t);
    }, [addModal.open, addModal.search, schoolYear]);

    const pickStudent = (s) =>
        setAddModal((m) => ({
            ...m,
            student: s,
            classification: classificationOptions.find((c) => c.value === s.SuggestedClassification) || classificationOptions[0],
            error: "",
        }));

    const handleAdd = async () => {
        const m = addModal;
        if (!m.student || !m.section) {
            setAddModal((x) => ({ ...x, error: "Select a student and a target section." }));
            return;
        }
        setAddModal((x) => ({ ...x, saving: true, error: "" }));
        const res = await addPreSectionStudent({
            StudentId: m.student.StudentId,
            TargetSectionId: m.section.value,
            TargetSchoolYear: schoolYear?.value,
            Classification: m.classification?.value,
            Remarks: m.remarks.trim() || null,
        });
        if (!res.ok) {
            setAddModal((x) => ({ ...x, saving: false, error: res.error }));
            return;
        }
        setAddModal(emptyAdd);
        showResult("Saved", res.message || "Student added.");
        setReloadKey((k) => k + 1);
    };

    const handleRemove = async () => {
        const row = removeTarget;
        setRemoveTarget(null);
        if (!row) return;
        const res = await removePreSection(row.PreSectionId);
        if (!res.ok) {
            showResult("Error", res.error);
            return;
        }
        showResult("Removed", res.message || "Student removed from the pre-section list.");
        setReloadKey((k) => k + 1);
    };

    const columns = [
        { name: "Student No.", minWidth: "120px", cell: (r) => r.StudentNumber || "-" },
        { name: "Student Name", grow: 2, minWidth: "200px", cell: (r) => <span className="font-semibold text-gray-900">{r.Fullname || "-"}</span> },
        { name: "Current Section", minWidth: "150px", cell: (r) => r.CurrentSectionName || "-" },
        { name: "Target Section", minWidth: "170px", cell: (r) => [r.TargetLevelName, r.TargetSectionName].filter(Boolean).join(" - ") || "-" },
        { name: "Strand", minWidth: "110px", cell: (r) => r.StrandName || "-" },
        { name: "Adviser", minWidth: "160px", cell: (r) => r.AdviserName || (r.Source === "SRU" ? "SRU" : "-") },
        {
            name: "Type",
            minWidth: "110px",
            cell: (r) => (
                <span className={`text-xs font-semibold px-2 py-1 rounded-full ${r.Classification === "NEW" ? "bg-blue-100 text-blue-700" : r.Classification === "RETURNEE" ? "bg-purple-100 text-purple-700" : "bg-gray-100 text-gray-700"}`}>
                    {r.Classification}
                </span>
            ),
        },
        {
            name: "Enrollment",
            minWidth: "130px",
            cell: (r) => (
                <span className={`text-xs font-semibold px-2 py-1 rounded-full ${r.IsEnrolled ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                    {r.EnrollmentStatus}
                </span>
            ),
        },
        { name: "Source", minWidth: "90px", cell: (r) => r.Source },
        {
            name: "Action",
            center: true,
            minWidth: "80px",
            cell: (r) => (
                <button
                    type="button"
                    title="Remove"
                    aria-label={`Remove ${r.Fullname}`}
                    onClick={() => setRemoveTarget(r)}
                    className="p-2 rounded-full text-red-600 hover:bg-red-50"
                >
                    <Trash2 size={18} />
                </button>
            ),
        },
    ];

    const breakdownColumns = [
        { name: "Target Section", grow: 2, minWidth: "200px", cell: (r) => [r.LevelName, r.SectionName].filter(Boolean).join(" - ") || "-" },
        { name: "OLD", center: true, cell: (r) => r.Old },
        { name: "NEW", center: true, cell: (r) => r.New },
        { name: "RETURNEE", center: true, cell: (r) => r.Returnee },
        { name: "Total Enrolled", center: true, cell: (r) => <span className="font-semibold text-green-700">{r.TotalEnrolled}</span> },
        { name: "Pre-Sectioned", center: true, cell: (r) => r.TotalStudents },
    ];

    const btnBase = "inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed";

    return (
        <div className="flex flex-col space-y-4">
            {/* Filters */}
            <div className="bg-white border border-gray-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-4 gap-4">
                <SearchableSelect label="Target School Year" options={yearOptions} value={schoolYear} onChange={onFilter(setSchoolYear)} placeholder="Select school year" isLoading={filtersLoading} noOptionsMessage="No school years" />
                <SearchableSelect label="Grade Level" options={levelOptions} value={level} onChange={onLevel} placeholder="All levels" isLoading={filtersLoading} isClearable />
                <SearchableSelect label="Strand" options={strandOptions} value={strand} onChange={onFilter(setStrand)} placeholder="All strands" isLoading={filtersLoading} isClearable />
                <SearchableSelect label="Adviser" options={adviserOptions} value={adviser} onChange={onFilter(setAdviser)} placeholder="All advisers" isLoading={filtersLoading} isClearable noOptionsMessage="No advisers yet" />
                <SearchableSelect label="Target Section" options={sectionOptions} value={section} onChange={onFilter(setSection)} placeholder="All sections" isLoading={filtersLoading} isClearable />
                <SearchableSelect label="Enrollment" options={enrollmentOptions} value={enrollment} onChange={onFilter(setEnrollment)} placeholder="All" isClearable showSearchIcon={false} />
                <SearchableSelect label="Type" options={classificationOptions} value={classification} onChange={onFilter(setClassification)} placeholder="All" isClearable showSearchIcon={false} />
                <div>
                    <label htmlFor="ps-sru-search" className="block mb-2 text-sm font-medium text-gray-900"><strong>Search</strong></label>
                    <div className="relative">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            id="ps-sru-search"
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Name or student no."
                            className="w-full border border-gray-300 rounded-md pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                        />
                    </div>
                </div>
            </div>

            {/* Summary (enrolled = assessment plan of the target school year paid) */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                <SummaryCard label="Old (Enrolled)" value={summary.Old} color="bg-gray-50 border-gray-200 text-gray-800" />
                <SummaryCard label="New (Enrolled)" value={summary.New} color="bg-blue-50 border-blue-200 text-blue-800" />
                <SummaryCard label="Returnee (Enrolled)" value={summary.Returnee} color="bg-purple-50 border-purple-200 text-purple-800" />
                <SummaryCard label="Total Enrolled" value={summary.TotalEnrolled} color="bg-green-50 border-green-200 text-green-800" />
                <SummaryCard label="Not Enrolled" value={summary.NotEnrolled} color="bg-yellow-50 border-yellow-200 text-yellow-800" />
                <SummaryCard label="Total Pre-Sectioned" value={summary.TotalPreSectioned} color="bg-white border-gray-200 text-gray-800" />
            </div>
            {schoolYear && summary.TargetCalendarExists === false && (
                <div className="bg-yellow-50 border border-yellow-400 text-yellow-800 px-4 py-3 rounded text-sm">
                    School year {schoolYear.value} is not in the School Calendar yet, so no student can be counted as enrolled.
                </div>
            )}

            {/* Student list */}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
                    <h3 className="text-sm font-bold text-gray-800">Pre-Sectioned Students</h3>
                    <div className="flex flex-wrap gap-3">
                        <button type="button" onClick={() => setAddModal({ ...emptyAdd, open: true })} disabled={!schoolYear} className={`${btnBase} bg-blue-600 hover:bg-blue-700`}>
                            <UserPlus size={16} /> Add Student
                        </button>
                        <button type="button" onClick={handleDownload} disabled={!schoolYear || downloading} className={`${btnBase} bg-emerald-600 hover:bg-emerald-700`}>
                            <FileSpreadsheet size={16} /> {downloading ? "Downloading..." : "Download Report"}
                        </button>
                    </div>
                </div>
                <DataTable
                    columns={columns}
                    data={rows}
                    keyField="PreSectionId"
                    progressPending={loading}
                    pagination
                    paginationServer
                    paginationTotalRows={totalRecords}
                    paginationPerPage={pageSize}
                    paginationDefaultPage={page}
                    onChangePage={(p) => setPage(p)}
                    onChangeRowsPerPage={(n, p) => { setPageSize(n); setPage(p); }}
                    highlightOnHover
                    noDataComponent={<div className="py-6 text-sm text-gray-500">{schoolYear ? "No pre-sectioned students found." : "Select a target school year."}</div>}
                />
            </div>

            {/* Per-section breakdown */}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <h3 className="text-sm font-bold text-gray-800 border-b border-gray-200 px-4 py-3">Enrolled per Section</h3>
                <DataTable
                    columns={breakdownColumns}
                    data={breakdown}
                    keyField="TargetSectionId"
                    progressPending={loading}
                    dense
                    noDataComponent={<div className="py-6 text-sm text-gray-500">No sections to show.</div>}
                />
            </div>

            {/* Add Student */}
            <ModalComponent
                isOpen={addModal.open}
                onClose={() => setAddModal(emptyAdd)}
                title={`Add Student to Pre-Section (${schoolYear?.value || ""})`}
                size="w-[700px] max-w-[95vw]"
                body={
                    <div className="mt-2 flex flex-col gap-4 text-sm">
                        {!addModal.student ? (
                            <div>
                                <label htmlFor="ps-add-search" className="block mb-2 font-medium text-gray-900"><strong>Find student</strong></label>
                                <input
                                    id="ps-add-search"
                                    type="text"
                                    autoFocus
                                    value={addModal.search}
                                    onChange={(e) => setAddModal((m) => ({ ...m, search: e.target.value }))}
                                    placeholder="Type at least 2 letters of the name, student no. or LRN"
                                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                                />
                                <div className="mt-2 max-h-72 overflow-y-auto border border-gray-200 rounded-md divide-y">
                                    {addModal.searching && <p className="p-3 text-gray-500">Searching...</p>}
                                    {!addModal.searching && addModal.search.trim().length >= 2 && addModal.results.length === 0 && (
                                        <p className="p-3 text-gray-500">No students found.</p>
                                    )}
                                    {!addModal.searching && addModal.results.map((s) => (
                                        <button
                                            key={s.StudentId}
                                            type="button"
                                            onClick={() => pickStudent(s)}
                                            className="w-full text-left p-3 hover:bg-green-50"
                                        >
                                            <p className="font-semibold text-gray-900">{s.Fullname} <span className="text-gray-500 font-normal">{s.StudentNumber}</span></p>
                                            <p className="text-xs text-gray-500">
                                                {[s.LevelName, s.StudentType].filter(Boolean).join(" · ")}
                                                {s.CurrentTargetSectionName && <span className="text-orange-600"> · already in {s.CurrentTargetSectionName} (will be moved)</span>}
                                            </p>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="flex items-start justify-between bg-gray-50 border border-gray-200 rounded-md p-3">
                                    <div>
                                        <p className="font-semibold text-gray-900">{addModal.student.Fullname}</p>
                                        <p className="text-xs text-gray-500">{[addModal.student.StudentNumber, addModal.student.LevelName].filter(Boolean).join(" · ")}</p>
                                        {addModal.student.CurrentTargetSectionName && (
                                            <p className="text-xs text-orange-600 mt-1">Already pre-sectioned in {addModal.student.CurrentTargetSectionName}. Saving moves the student.</p>
                                        )}
                                    </div>
                                    <button type="button" className="text-blue-600 text-xs hover:underline" onClick={() => setAddModal((m) => ({ ...m, student: null, error: "" }))}>
                                        Change
                                    </button>
                                </div>
                                <SearchableSelect label="Target Section" required options={allSectionOptions} value={addModal.section} onChange={(o) => setAddModal((m) => ({ ...m, section: o }))} placeholder="Select target section" />
                                <SearchableSelect label="Type" options={classificationOptions} value={addModal.classification} onChange={(o) => setAddModal((m) => ({ ...m, classification: o }))} showSearchIcon={false} />
                                <div>
                                    <label htmlFor="ps-add-remarks" className="block mb-2 font-medium text-gray-900"><strong>Remarks</strong></label>
                                    <textarea
                                        id="ps-add-remarks"
                                        rows={2}
                                        maxLength={500}
                                        value={addModal.remarks}
                                        onChange={(e) => setAddModal((m) => ({ ...m, remarks: e.target.value }))}
                                        className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                                    />
                                </div>
                            </>
                        )}
                        {addModal.error && <p className="text-red-600">{addModal.error}</p>}
                    </div>
                }
                buttons={[
                    { label: "Cancel", type: "red", onClick: () => setAddModal(emptyAdd) },
                    {
                        label: addModal.saving ? "Saving..." : "Add",
                        type: "green",
                        closeOnClick: false,
                        disabled: !addModal.student || !addModal.section || addModal.saving,
                        onClick: handleAdd,
                    },
                ]}
            />

            {/* Confirm remove */}
            <ModalComponent
                isOpen={Boolean(removeTarget)}
                onClose={() => setRemoveTarget(null)}
                title="Remove Student"
                body={<p className="text-sm text-gray-700 mt-2">Remove {removeTarget?.Fullname} from {removeTarget?.TargetSectionName} for {removeTarget?.TargetSchoolYear}?</p>}
                buttons={[
                    { label: "Cancel", type: "blue", onClick: () => setRemoveTarget(null) },
                    { label: "Remove", type: "red", closeOnClick: false, onClick: handleRemove },
                ]}
            />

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

export default PreSectionDataTable;
