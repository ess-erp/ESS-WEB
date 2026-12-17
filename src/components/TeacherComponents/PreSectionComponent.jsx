import { useCallback, useEffect, useMemo, useState } from "react";
import DataTable from "react-data-table-component";
import { Lock, Save, Search } from "lucide-react";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import { fetchAdviserPreSection, fetchPreSectionStatus, saveAdviserPreSection } from "../../states/SruState/Action";

const formatDate = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-PH", { month: "short", day: "2-digit", year: "numeric" });
};
const sectionLabel = (s) => [s.LevelName, s.SectionName].filter(Boolean).join(" - ");

// Adviser Teacher: assigns the target section of next school year to each student of the advisory section.
// Open only while the "Pre-Section" School Calendar activity is active (the API answers 403 otherwise).
const PreSectionComponent = () => {
    const [status, setStatus] = useState(null);
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState({ AdvisorySections: [], TargetSections: [], Students: [] });
    // StudentId -> TargetSectionId (null = no assignment)
    const [draft, setDraft] = useState({});
    const [search, setSearch] = useState("");
    const [saving, setSaving] = useState(false);
    const [resultModal, setResultModal] = useState({ open: false, title: "", message: "" });

    const showResult = (title, message) => setResultModal({ open: true, title, message });

    const load = useCallback(async () => {
        setLoading(true);
        const st = await fetchPreSectionStatus();
        if (!st.ok) {
            setLoading(false);
            showResult("Error", st.error);
            return;
        }
        setStatus(st.data);
        if (!st.data?.IsOpen) {
            setLoading(false);
            return;
        }
        const res = await fetchAdviserPreSection();
        setLoading(false);
        if (!res.ok) {
            // 403: the period closed between the two calls
            if (res.status === 403) setStatus((s) => ({ ...s, IsOpen: false, Message: res.error }));
            else showResult("Error", res.error);
            return;
        }
        setData(res.data);
        setDraft(Object.fromEntries(res.data.Students.map((s) => [s.StudentId, s.TargetSectionId ?? null])));
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const targetOptions = useMemo(
        () => data.TargetSections.map((s) => ({ value: s.SectionId, label: sectionLabel(s) })),
        [data.TargetSections]
    );
    const optionById = useMemo(() => Object.fromEntries(targetOptions.map((o) => [o.value, o])), [targetOptions]);

    const changed = useMemo(
        () => data.Students.filter((s) => s.Source !== "SRU" && (draft[s.StudentId] ?? null) !== (s.TargetSectionId ?? null)),
        [data.Students, draft]
    );

    const rows = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return data.Students;
        return data.Students.filter((s) =>
            [s.Fullname, s.StudentNumber, s.CurrentSectionName].some((v) => (v || "").toLowerCase().includes(term))
        );
    }, [data.Students, search]);

    const assignedCount = data.Students.filter((s) => draft[s.StudentId] != null).length;

    const handleSave = async () => {
        if (changed.length === 0 || saving) return;
        setSaving(true);
        const res = await saveAdviserPreSection(
            changed.map((s) => ({ StudentId: s.StudentId, TargetSectionId: draft[s.StudentId] ?? null }))
        );
        setSaving(false);
        if (!res.ok) {
            if (res.status === 403 && /closed/i.test(res.error || "")) setStatus((s) => ({ ...s, IsOpen: false, Message: res.error }));
            showResult("Error", res.error);
            return;
        }
        showResult("Saved", res.message || "Pre-section assignments saved.");
        load();
    };

    const columns = [
        { name: "Student No.", minWidth: "130px", cell: (r) => r.StudentNumber || "-" },
        { name: "Student Name", grow: 2, minWidth: "220px", cell: (r) => <span className="font-semibold text-gray-900">{r.Fullname || "-"}</span> },
        { name: "Gender", minWidth: "90px", cell: (r) => r.Gender || "-" },
        { name: "Current Section", minWidth: "170px", cell: (r) => [r.CurrentLevelName, r.CurrentSectionName].filter(Boolean).join(" - ") || "-" },
        {
            name: "Target Section",
            grow: 2,
            minWidth: "260px",
            cell: (r) =>
                r.Source === "SRU" ? (
                    <span className="text-sm text-gray-700" title="Placed by SRU">
                        {r.TargetSectionName || "-"} <span className="text-xs text-blue-600">(set by SRU)</span>
                    </span>
                ) : (
                    <div className="w-full py-1">
                        <SearchableSelect
                            options={targetOptions}
                            value={optionById[draft[r.StudentId]] || null}
                            onChange={(o) => setDraft((d) => ({ ...d, [r.StudentId]: o ? o.value : null }))}
                            placeholder="Select target section"
                            showSearchIcon={false}
                            isClearable
                            isDisabled={saving}
                        />
                    </div>
                ),
        },
        { name: "Last Updated", minWidth: "130px", cell: (r) => formatDate(r.UpdatedAt) || "-" },
    ];

    if (loading && !status) {
        return <p className="text-sm text-gray-500 py-10 text-center">Loading...</p>;
    }

    if (status && !status.IsOpen) {
        return (
            <div className="bg-white border border-gray-200 rounded-lg p-10 flex flex-col items-center text-center gap-3">
                <Lock size={40} className="text-gray-400" />
                <p className="text-lg font-semibold text-gray-800">{status.Message || "Pre-Sectioning period is currently closed."}</p>
                <p className="text-sm text-gray-500">
                    Pre-sectioning opens when the &quot;Pre-Section&quot; activity of the School Calendar is active.
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col space-y-4">
            <div className="bg-white border border-gray-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                <div>
                    <p className="font-medium text-gray-900 mb-1"><strong>Current School Year</strong></p>
                    <p className="text-gray-700">{status?.CurrentSchoolYear || "—"}</p>
                </div>
                <div>
                    <p className="font-medium text-gray-900 mb-1"><strong>Target School Year</strong></p>
                    <p className="text-green-700 font-semibold">{status?.TargetSchoolYear || "—"}</p>
                </div>
                <div>
                    <p className="font-medium text-gray-900 mb-1"><strong>Pre-Sectioning Period</strong></p>
                    <p className="text-gray-700">{formatDate(status?.StartDate)} – {formatDate(status?.EndDate)}</p>
                </div>
                <div>
                    <label htmlFor="ps-search" className="block font-medium text-gray-900 mb-1"><strong>Search</strong></label>
                    <div className="relative">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            id="ps-search"
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Name or student no."
                            className="w-full border border-gray-300 rounded-md pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                        />
                    </div>
                </div>
            </div>

            <div className="flex flex-wrap gap-2 text-sm">
                <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-700 font-semibold">
                    Advisory: {data.AdvisorySections.map(sectionLabel).join(", ") || "—"}
                </span>
                <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-700 font-semibold">Students: {data.Students.length}</span>
                <span className="px-3 py-1 rounded-full bg-green-100 text-green-700 font-semibold">Assigned: {assignedCount}</span>
                <span className="px-3 py-1 rounded-full bg-yellow-100 text-yellow-700 font-semibold">Not assigned: {data.Students.length - assignedCount}</span>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <DataTable
                    columns={columns}
                    data={rows}
                    progressPending={loading}
                    keyField="StudentId"
                    pagination
                    paginationPerPage={25}
                    paginationRowsPerPageOptions={[25, 50, 100]}
                    highlightOnHover
                    noDataComponent={
                        <div className="py-6 text-sm text-gray-500">
                            {data.AdvisorySections.length === 0 ? "You have no advisory section this school year." : "No students found."}
                        </div>
                    }
                />
                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-gray-200 bg-gray-50 px-4 py-3">
                    {changed.length > 0 && <span className="text-sm text-gray-600">{changed.length} unsaved change{changed.length === 1 ? "" : "s"}</span>}
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={changed.length === 0 || saving}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Save size={16} />
                        {saving ? "Saving..." : "Save"}
                    </button>
                </div>
            </div>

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

export default PreSectionComponent;
