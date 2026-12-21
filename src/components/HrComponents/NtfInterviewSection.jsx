import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FaTable, FaUserTie } from "react-icons/fa";
import DataTable from "react-data-table-component";
import RHFListbox from "../ButtonsComponents/RHFListbox";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import { saveNtfDepartmentHeadRatingData, fetchAllEmployees, updateDepartmentTemplateChildData, notifyNtfInterviewer } from "../../states/HumanResourcesState/Action";

// Recommendations for NTF / Staff applicants (HR Head and Department Head ratings)
export const NTF_RECOMMENDATIONS = [
    { RecommendationId: 1, RecommendationName: "Recommended for Hiring" },
    { RecommendationId: 2, RecommendationName: "Recommended with reservations" },
    { RecommendationId: 3, RecommendationName: "Not Recommended" },
];

const RATING_LABELS = [
    { value: "1", label: "Poor (1)" },
    { value: "2", label: "Marginal (2)" },
    { value: "3", label: "Good (3)" },
    { value: "4", label: "Excellent (4)" },
];

const tableStyles = {
    headRow: { style: { backgroundColor: "#027407", color: "#ffffff", fontWeight: "bold", fontSize: "14px" } },
    headCells: { style: { color: "#ffffff" } },
};

// One rating table: criteria items x Poor..Excellent radio buttons
const RatingTable = ({ items, ratings, onChange, editable, groupKey }) => {
    const columns = [
        { name: "Criteria Name", selector: (row) => row.CriteriaName, wrap: true, width: "40%" },
        ...RATING_LABELS.map((r) => ({
            name: r.label,
            center: true,
            width: "15%",
            cell: (row) => (
                <input
                    type="radio"
                    name={`${groupKey}-${row.CriteriaChildId}`}
                    value={r.value}
                    checked={String(ratings[row.CriteriaChildId] ?? "") === r.value}
                    onChange={() => onChange(row.CriteriaChildId, r.value)}
                    disabled={!editable}
                    className="cursor-pointer w-4 h-4"
                />
            ),
        })),
    ];
    return <DataTable columns={columns} data={items} highlightOnHover responsive customStyles={tableStyles} noDataComponent="No criteria items." />;
};

const ReadOnlyResult = ({ set }) => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Recommendation</label>
            <div className="p-2 bg-gray-50 border border-gray-300 rounded text-sm">{set?.Recommendation || "Not yet provided"}</div>
        </div>
        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
            <div className="p-2 bg-gray-50 border border-gray-300 rounded text-sm">{set?.Remarks || "No remarks"}</div>
        </div>
    </div>
);

const RaterBadge = ({ label, set, fallbackName }) => (
    <div className="bg-blue-50 border-l-4 border-blue-500 p-3 rounded mb-3 text-sm">
        <span className="font-semibold text-gray-700">{label}:</span>{" "}
        <span className="text-gray-900">{set?.RaterName || fallbackName || "Not yet rated"}</span>
        {set?.DateRated && (
            <span className="ml-3 text-gray-600 text-xs">({new Date(set.DateRated).toLocaleString()})</span>
        )}
    </div>
);

/**
 * NTF / Staff interview: HR rates the HR Head templates; the Department Head rates the templates assigned to their own user role.
 * - HR Head part uses the parent's form (Recommendation, Remarks) and ratings; it is saved by the parent's
 *   "Submit Interview" (hr/update-employee-screening).
 * - Department Head part is edited here and saved with hr/save-ntf-department-head-rating, only when the
 *   logged-in user is the Department Head of the applicant's department (data.CanRateAsDepartmentHead).
 */
const NtfInterviewSection = ({
    data,
    loading,
    error,
    employeeAppId,
    hrEditable,
    hrRatings,
    onHrRatingChange,
    control,
    register,
    errors,
    onSaved,
    departmentHeadName,
    depChildId,
}) => {
    const dispatch = useDispatch();
    const saveState = useSelector((s) => s.hr.saveNtfDepartmentHeadRatingState);
    const hrCriteria = data?.HrCriteria || [];             // HR Head templates, rated by HR
    const headCriteria = data?.DepartmentHeadCriteria || []; // templates of the Department Head's user roles
    const canRateAsHead = Boolean(data?.CanRateAsDepartmentHead);
    const headName = data?.DepartmentHeadName || departmentHeadName;

    // Department Head rating state, filled from the saved rating set
    const [headRatings, setHeadRatings] = useState({});
    const [headRecommendation, setHeadRecommendation] = useState(null);
    const [headRemarks, setHeadRemarks] = useState("");
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [result, setResult] = useState({ open: false, success: true, message: "" });
    const isSubmitting = useRef(false);

    // HR Head assigns the next interviewer (the Department Head of the applicant's department)
    const employeesState = useSelector((s) => s.hr.allEmployeesState?.data || []);
    const employeeOptions = (Array.isArray(employeesState) ? employeesState : employeesState?.data || []).map((e) => ({
        value: e.EmployeeId,
        label: e.Fullname || e.FullName || e.Name || "",
    }));
    const [assignee, setAssignee] = useState(null);
    const [assigning, setAssigning] = useState(false);

    useEffect(() => {
        if (hrEditable) dispatch(fetchAllEmployees());
    }, [dispatch, hrEditable]);

    const handleAssign = async () => {
        if (!assignee || !depChildId) {
            return setResult({ open: true, success: false, message: "Please select a department first." });
        }
        setAssigning(true);
        const res = await dispatch(updateDepartmentTemplateChildData(depChildId, { DepartmentHeadId: assignee.value }));
        // The new interviewer gets a notification when the applicant is already waiting for the Department Head
        if (res.ok && employeeAppId) await notifyNtfInterviewer(Number(employeeAppId));
        setAssigning(false);
        setResult({
            open: true,
            success: res.ok,
            message: res.ok ? `${assignee.label} is now the interviewer.` : (res.error || "Could not assign the interviewer."),
        });
        if (res.ok) { setAssignee(null); onSaved?.(); }
    };

    useEffect(() => {
        const merged = {};
        let saved = null;
        headCriteria.forEach((c) => {
            Object.assign(merged, c.Rating?.Ratings || {});
            if (!saved && (c.Rating?.Recommendation || c.Rating?.Remarks)) saved = c.Rating;
        });
        setHeadRatings(merged);
        const rec = NTF_RECOMMENDATIONS.find((r) => r.RecommendationName === saved?.Recommendation);
        setHeadRecommendation(rec ? { value: rec.RecommendationName, label: rec.RecommendationName } : null);
        setHeadRemarks(saved?.Remarks || "");
    }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

    const validateHead = () => {
        if (!headCriteria.length) return "No criteria template is assigned to your user role. Ask HR to add one in HR Templates.";
        const missing = [];
        headCriteria.forEach((c) => (c.CriteriaChildTableDtos || []).forEach((i) => {
            if (!headRatings[i.CriteriaChildId]) missing.push(i.CriteriaName);
        }));
        if (missing.length) return `Please rate every criteria. Missing: ${missing.join(", ")}`;
        if (!headRecommendation) return "Please select a recommendation.";
        return null;
    };

    const handleSaveClick = () => {
        const problem = validateHead();
        if (problem) return setResult({ open: true, success: false, message: problem });
        setConfirmOpen(true);
    };

    const handleConfirmSave = async () => {
        if (isSubmitting.current) return;
        isSubmitting.current = true;
        const payload = {
            EmployeeAppId: Number(employeeAppId),
            Recommendation: headRecommendation.value,
            Remarks: headRemarks.trim(),
            CriteriaRatingDtos: headCriteria.flatMap((c) => (c.CriteriaChildTableDtos || []).map((i) => ({
                CriteriaId: c.CriteriaId,
                CriteriaChildId: i.CriteriaChildId,
                Rating: String(headRatings[i.CriteriaChildId]),
            }))),
        };
        const res = await dispatch(saveNtfDepartmentHeadRatingData(payload));
        isSubmitting.current = false;
        setConfirmOpen(false);
        setResult({
            open: true,
            success: res.ok,
            message: res.ok ? (res.message || "Department Head rating saved.") : (res.error || "Could not save the rating."),
        });
        if (res.ok) onSaved?.();
    };

    if (loading && !data) return <div className="bg-white rounded-lg shadow p-4 text-sm text-gray-500">Loading interview criteria...</div>;
    if (error) return <div className="bg-white rounded-lg shadow p-4 text-sm text-red-600">{error}</div>;
    const sectionHeader = (title) => (
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 px-4 py-2 border-b border-gray-200 rounded-t-lg">
            <div className="flex items-center gap-2">
                <div className="bg-indigo-600 p-1.5 rounded"><FaTable className="text-white text-sm" /></div>
                <h2 className="text-base font-bold text-gray-800">{title}</h2>
            </div>
        </div>
    );

    return (
        <div className="space-y-4">
            {/* HR Head: the HR Head templates, saved by the parent's "Submit Interview" */}
            {!hrCriteria.length ? (
                <div className="bg-white rounded-lg shadow p-4 text-sm text-gray-600">
                    No interview criteria template is set up for the HR Head. Add one in HR Templates (assigned to the HR Head role).
                </div>
            ) : hrCriteria.map((c, index) => (
                <div key={`hr-${c.CriteriaId}`} className="bg-white rounded-lg shadow">
                    {sectionHeader(`${index + 1}. ${c.CriteriaTempName} (HR Head)`)}
                    <div className="p-4">
                        <RaterBadge label="Rated by" set={c.Rating} />
                        <RatingTable
                            items={c.CriteriaChildTableDtos || []}
                            ratings={hrRatings}
                            onChange={onHrRatingChange}
                            editable={hrEditable}
                            groupKey={`hr-${c.CriteriaId}`}
                        />
                        {hrEditable && index === 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                <RHFListbox
                                    name="Recommendation"
                                    control={control}
                                    list={NTF_RECOMMENDATIONS}
                                    label="Recommendation"
                                    labelKey="RecommendationName"
                                    isEditing={false}
                                    divClassName=""
                                    required
                                    error={errors?.Recommendation}
                                />
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-gray-900"><strong>Remarks</strong></label>
                                    <textarea
                                        {...register("Remarks")}
                                        rows={3}
                                        maxLength={500}
                                        placeholder="Enter remarks"
                                        className="w-full mt-2 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>
                        ) : (
                            <ReadOnlyResult set={c.Rating} />
                        )}
                    </div>
                </div>
            ))}

            {/* Department Head: the templates assigned to the head's user roles (e.g. SRU Head) */}
            <div className="bg-white rounded-lg shadow">
                <div className="bg-gradient-to-r from-indigo-50 to-purple-50 px-4 py-2 border-b border-gray-200 rounded-t-lg">
                    <div className="flex items-center gap-2">
                        <div className="bg-indigo-600 p-1.5 rounded"><FaUserTie className="text-white text-sm" /></div>
                        <h2 className="text-base font-bold text-gray-800">
                            Department Head Rating{data?.DepartmentName ? ` (${data.DepartmentName})` : ""}
                        </h2>
                    </div>
                </div>
                <div className="p-4 space-y-6">
                    <div>
                        <RaterBadge label="Department Head" set={headCriteria[0]?.Rating} fallbackName={headName || "No Department Head assigned"} />
                        {hrEditable && (
                            <div className="flex flex-col md:flex-row md:items-end gap-2">
                                <div className="w-full md:w-96">
                                    <SearchableSelect
                                        label="Assign next interviewer"
                                        options={employeeOptions}
                                        value={assignee}
                                        onChange={setAssignee}
                                        placeholder="Search employee"
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={handleAssign}
                                    disabled={!assignee || assigning}
                                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg disabled:opacity-60"
                                >
                                    {assigning ? "Assigning..." : "Assign"}
                                </button>
                            </div>
                        )}
                    </div>

                    {!headCriteria.length ? (
                        <p className="text-sm text-gray-600">
                            {headName
                                ? "No criteria template is assigned to the Department Head's user role. Add one in HR Templates (Assign to that role)."
                                : "Assign a Department Head to show their criteria template."}
                        </p>
                    ) : headCriteria.map((c, index) => (
                        <div key={`head-${c.CriteriaId}`} className={index > 0 ? "border-t border-gray-200 pt-6" : ""}>
                            <h3 className="text-sm font-bold text-gray-800 mb-2">{index + 1}. {c.CriteriaTempName}</h3>
                            <RatingTable
                                items={c.CriteriaChildTableDtos || []}
                                ratings={canRateAsHead ? headRatings : (c.Rating?.Ratings || {})}
                                onChange={(id, v) => setHeadRatings((p) => ({ ...p, [id]: v }))}
                                editable={canRateAsHead}
                                groupKey={`head-${c.CriteriaId}`}
                            />
                            {index === headCriteria.length - 1 && (canRateAsHead ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                    <SearchableSelect
                                        label="Recommendation"
                                        required
                                        options={NTF_RECOMMENDATIONS.map((r) => ({ value: r.RecommendationName, label: r.RecommendationName }))}
                                        value={headRecommendation}
                                        onChange={setHeadRecommendation}
                                        placeholder="Select recommendation"
                                        showSearchIcon={false}
                                    />
                                    <div>
                                        <label className="block mb-2 text-sm font-medium text-gray-900"><strong>Remarks</strong></label>
                                        <textarea
                                            value={headRemarks}
                                            onChange={(e) => setHeadRemarks(e.target.value)}
                                            rows={3}
                                            maxLength={500}
                                            placeholder="Enter remarks"
                                            className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                </div>
                            ) : (
                                <ReadOnlyResult set={c.Rating} />
                            ))}
                        </div>
                    ))}
                </div>
            </div>
            {canRateAsHead && headCriteria.length > 0 && (
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={handleSaveClick}
                        disabled={saveState?.loading}
                        className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold rounded-lg shadow-md transition-all duration-200 disabled:opacity-60"
                    >
                        {saveState?.loading ? "Saving..." : "Save Department Head Rating"}
                    </button>
                </div>
            )}

            <ModalComponent
                isOpen={confirmOpen}
                onClose={() => { if (!saveState?.loading) setConfirmOpen(false); }}
                title={<span className="font-bold text-lg text-red-700">Warning</span>}
                body={`Save your rating for this applicant? Recommendation: ${headRecommendation?.label || ""}`}
                buttons={[
                    { label: saveState?.loading ? "Saving..." : "Yes", type: "green", onClick: handleConfirmSave, closeOnClick: false },
                    { label: "No", type: "red", onClick: () => { if (!saveState?.loading) setConfirmOpen(false); }, closeOnClick: false },
                ]}
            />
            <ModalComponent
                isOpen={result.open}
                onClose={() => setResult((r) => ({ ...r, open: false }))}
                title={<span className={`font-bold text-lg ${result.success ? "text-green-700" : "text-red-700"}`}>{result.success ? "Success" : "Error"}</span>}
                body={result.message}
                buttons={[{ label: "OK", type: result.success ? "green" : "red", onClick: () => setResult((r) => ({ ...r, open: false })), closeOnClick: false }]}
            />
        </div>
    );
};

export default NtfInterviewSection;

