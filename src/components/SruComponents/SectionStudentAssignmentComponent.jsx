import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import { X, ArrowRight, ArrowLeft, Save } from "lucide-react";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import {
    fetchGetEnrolledStudentData,
    fetchStudentsInSection,
    updateStudentSection,
} from "../../states/AcademicState/Action";

// Students of the section's level are loaded in one request so they can be split by gender locally
const MAX_STUDENTS_PER_LEVEL = 1000;

const getGender = (student) => {
    const g = String(student?.Gender ?? student?.gender ?? "").trim().toLowerCase();
    if (g.startsWith("m")) return "male";
    if (g.startsWith("f")) return "female";
    return "unspecified";
};

const getFullName = (s) =>
    s.FullName || s.fullName || [s.Fname, s.Mname, s.Lname].filter(Boolean).join(" ");

const getStudentId = (s) => s.StudentId ?? s.studentId;

const matchesSearch = (s, search) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return getFullName(s).toLowerCase().includes(q) || String(s.StudentNumber ?? "").toLowerCase().includes(q);
};

const splitByGender = (list, search) => {
    const filtered = list.filter((s) => matchesSearch(s, search));
    return {
        male: filtered.filter((s) => getGender(s) === "male"),
        female: filtered.filter((s) => getGender(s) === "female"),
        other: filtered.filter((s) => getGender(s) === "unspecified"),
    };
};

const studentColumns = [
    { name: "Student Number", selector: (row) => row.StudentNumber, sortable: true },
    { name: "Full Name", selector: (row) => getFullName(row), sortable: true, grow: 2 },
];

// One gender list: a selectable table with a header and count
const GenderTable = ({ title, color, students, onSelect, clearToggle, loading }) => (
    <div className="border border-gray-200 rounded">
        <div className={`px-3 py-2 border-b text-sm font-semibold flex justify-between ${color}`}>
            <span>{title}</span>
            <span>{students.length}</span>
        </div>
        <DataTable
            columns={studentColumns}
            data={students}
            keyField="StudentId"
            progressPending={loading}
            selectableRows
            selectableRowsHighlight
            clearSelectedRows={clearToggle}
            onSelectedRowsChange={({ selectedRows }) => onSelect(selectedRows)}
            pagination
            paginationPerPage={10}
            dense
            responsive
            noDataComponent={<div className="py-4 text-sm text-gray-500">No students</div>}
        />
    </div>
);

const SectionStudentAssignmentComponent = ({ section, onClose, onSaved }) => {
    const dispatch = useDispatch();
    const [user] = useState(() => JSON.parse(localStorage.getItem("userData") || "null"));
    const saving = useSelector((state) => state.academic?.updateStudentSectionState?.loading || false);

    const sectionId = section?.SectionId;
    const levelId = section?.LevelId;

    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [available, setAvailable] = useState([]);   // level students not in this section
    const [assigned, setAssigned] = useState([]);     // students in this section
    const [originalIds, setOriginalIds] = useState([]);
    const [search, setSearch] = useState("");

    // Selections per table, and toggles that clear them after a move
    const [selected, setSelected] = useState({ availMale: [], availFemale: [], availOther: [], asgMale: [], asgFemale: [], asgOther: [] });
    const [clearAvailable, setClearAvailable] = useState(false);
    const [clearAssigned, setClearAssigned] = useState(false);

    const [confirmOpen, setConfirmOpen] = useState(false);
    const [resultModal, setResultModal] = useState({ isOpen: false, ok: true, message: "" });

    // ── Load level students and current section students ─────────────────────
    useEffect(() => {
        if (!sectionId) return;
        if (!levelId) {
            setLoadError("This section has no level, so its students can't be loaded.");
            return;
        }

        let cancelled = false;
        const load = async () => {
            setLoading(true);
            setLoadError("");
            const [levelRes, sectionRes] = await Promise.all([
                dispatch(fetchGetEnrolledStudentData(levelId, 1, MAX_STUDENTS_PER_LEVEL, "")),
                dispatch(fetchStudentsInSection(sectionId)),
            ]);
            if (cancelled) return;

            if (!levelRes.ok || !sectionRes.ok) {
                setLoadError("Failed to load students. Please try again.");
                setLoading(false);
                return;
            }

            const inSection = Array.isArray(sectionRes.data) ? sectionRes.data : [];
            const inSectionIds = new Set(inSection.map(getStudentId));
            const levelStudents = Array.isArray(levelRes.data) ? levelRes.data : [];

            setAssigned(inSection);
            setOriginalIds([...inSectionIds]);
            setAvailable(levelStudents.filter((s) => !inSectionIds.has(getStudentId(s))));
            setLoading(false);
        };
        load();
        return () => { cancelled = true; };
    }, [sectionId, levelId, dispatch]);

    // ── Split by gender (after search) ───────────────────────────────────────
    const availableByGender = useMemo(() => splitByGender(available, search), [available, search]);
    const assignedByGender = useMemo(() => splitByGender(assigned, search), [assigned, search]);

    const selectedAvailable = [...selected.availMale, ...selected.availFemale, ...selected.availOther];
    const selectedAssigned = [...selected.asgMale, ...selected.asgFemale, ...selected.asgOther];

    const setSel = (key) => (rows) => setSelected((prev) => ({ ...prev, [key]: rows }));

    // ── Move students between lists ──────────────────────────────────────────
    const handleAdd = () => {
        const ids = new Set(selectedAvailable.map(getStudentId));
        setAssigned((prev) => [...prev, ...selectedAvailable]);
        setAvailable((prev) => prev.filter((s) => !ids.has(getStudentId(s))));
        setSelected((prev) => ({ ...prev, availMale: [], availFemale: [], availOther: [] }));
        setClearAvailable((t) => !t);
    };

    const handleRemove = () => {
        const ids = new Set(selectedAssigned.map(getStudentId));
        setAvailable((prev) => [...prev, ...selectedAssigned]);
        setAssigned((prev) => prev.filter((s) => !ids.has(getStudentId(s))));
        setSelected((prev) => ({ ...prev, asgMale: [], asgFemale: [], asgOther: [] }));
        setClearAssigned((t) => !t);
    };

    const currentIds = assigned.map(getStudentId);
    const addedCount = currentIds.filter((id) => !originalIds.includes(id)).length;
    const removedCount = originalIds.filter((id) => !currentIds.includes(id)).length;
    const hasChanges = addedCount > 0 || removedCount > 0;

    // ── Save ─────────────────────────────────────────────────────────────────
    const handleSave = async () => {
        setConfirmOpen(false);
        const payload = {
            SectionId: sectionId,
            UpdatedByUserId: user?.UserId ?? null,
            SectionListChildDtos: assigned.map((s) => ({
                StudentId: getStudentId(s),
                StudentNumber: s.StudentNumber,
            })),
        };

        const res = await dispatch(updateStudentSection(payload));
        if (res.ok) {
            setOriginalIds(currentIds);
            setResultModal({ isOpen: true, ok: true, message: res.message || `Students saved for section ${section.SectionName}.` });
            onSaved && onSaved();
        } else {
            setResultModal({ isOpen: true, ok: false, message: res.error || "Failed to save students. Please try again." });
        }
    };

    if (!section) return null;

    return (
        <div id="section-assignment" className="mt-6 bg-white rounded-lg shadow border border-gray-200 scroll-mt-4">
            {/* Header */}
            <div className="px-4 py-3 border-b flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-bold text-green-700">
                        Manage Students – {section.SectionName}
                    </h3>
                    <p className="text-xs text-gray-600">
                        {section.LevelName} {section.CampusName ? `· ${section.CampusName}` : ""} {section.SchoolYear ? `· ${section.SchoolYear}` : ""}
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <input
                        type="text"
                        placeholder="Search name or student no..."
                        className="px-3 py-2 border border-gray-300 rounded w-64 text-sm"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded"
                        title="Close"
                    >
                        <X size={18} />
                    </button>
                </div>
            </div>

            {loadError ? (
                <p className="p-6 text-sm text-red-600">{loadError}</p>
            ) : (
                <div className="p-4 grid grid-cols-1 xl:grid-cols-[1fr_auto_1fr] gap-4 items-start">
                    {/* Available students of the level */}
                    <div className="space-y-3">
                        <h4 className="font-semibold text-red-600">
                            Available Students ({available.length})
                        </h4>
                        <GenderTable title="Male" color="bg-blue-50 text-blue-700" students={availableByGender.male}
                            onSelect={setSel("availMale")} clearToggle={clearAvailable} loading={loading} />
                        <GenderTable title="Female" color="bg-pink-50 text-pink-700" students={availableByGender.female}
                            onSelect={setSel("availFemale")} clearToggle={clearAvailable} loading={loading} />
                        {availableByGender.other.length > 0 && (
                            <GenderTable title="Gender Not Set" color="bg-gray-50 text-gray-700" students={availableByGender.other}
                                onSelect={setSel("availOther")} clearToggle={clearAvailable} loading={loading} />
                        )}
                    </div>

                    {/* Move buttons */}
                    <div className="flex xl:flex-col gap-2 justify-center xl:pt-24">
                        <button
                            type="button"
                            onClick={handleAdd}
                            disabled={!selectedAvailable.length}
                            className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded bg-green-600 text-white text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Add <ArrowRight size={16} />
                        </button>
                        <button
                            type="button"
                            onClick={handleRemove}
                            disabled={!selectedAssigned.length}
                            className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded bg-red-600 text-white text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <ArrowLeft size={16} /> Remove
                        </button>
                    </div>

                    {/* Students in the section */}
                    <div className="space-y-3">
                        <h4 className="font-semibold text-green-700">
                            Students in {section.SectionName} ({assigned.length})
                        </h4>
                        <GenderTable title="Male" color="bg-blue-50 text-blue-700" students={assignedByGender.male}
                            onSelect={setSel("asgMale")} clearToggle={clearAssigned} loading={loading} />
                        <GenderTable title="Female" color="bg-pink-50 text-pink-700" students={assignedByGender.female}
                            onSelect={setSel("asgFemale")} clearToggle={clearAssigned} loading={loading} />
                        {assignedByGender.other.length > 0 && (
                            <GenderTable title="Gender Not Set" color="bg-gray-50 text-gray-700" students={assignedByGender.other}
                                onSelect={setSel("asgOther")} clearToggle={clearAssigned} loading={loading} />
                        )}
                    </div>
                </div>
            )}

            {/* Footer */}
            {!loadError && (
                <div className="px-4 py-3 border-t flex items-center justify-between">
                    <p className="text-sm text-gray-600">
                        {hasChanges ? `${addedCount} to add, ${removedCount} to remove` : "No unsaved changes"}
                    </p>
                    <button
                        type="button"
                        onClick={() => setConfirmOpen(true)}
                        disabled={!hasChanges || saving}
                        className="inline-flex items-center gap-2 bg-green-600 text-white px-6 py-2 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Save size={16} /> {saving ? "Saving..." : "Save Students"}
                    </button>
                </div>
            )}

            <ModalComponent
                isOpen={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                title={<span className="text-yellow-600">Confirm Changes</span>}
                body={`Save ${addedCount} added and ${removedCount} removed student(s) for section ${section.SectionName}?`}
                buttons={[
                    { label: "Yes, Save", type: "green", onClick: handleSave, closeOnClick: false },
                    { label: "Cancel", type: "red" },
                ]}
            />

            <ModalComponent
                isOpen={resultModal.isOpen}
                onClose={() => setResultModal((prev) => ({ ...prev, isOpen: false }))}
                title={<span className={resultModal.ok ? "text-green-700" : "text-red-600"}>{resultModal.ok ? "Success" : "Failed"}</span>}
                body={resultModal.message}
                buttons={[{ label: "OK", type: resultModal.ok ? "green" : "red" }]}
            />
        </div>
    );
};

export default SectionStudentAssignmentComponent;
