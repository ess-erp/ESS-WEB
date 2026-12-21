import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import DataTable from "react-data-table-component";
import { FaClock, FaCheckCircle, FaTable, FaUserTie } from "react-icons/fa";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import { NTF_RECOMMENDATIONS } from "../../components/HrComponents/NtfInterviewSection";
import {
    fetchDepartmentHeadApplicantsData,
    fetchDepartmentHeadApplicantRatingData,
    saveDepartmentHeadRatingData,
} from "../../states/SharedState/Action";

// Department Head applicant rating: NTF / Staff applicants of the departments the logged-in user heads
// (HrDepTempChildTable.DepartmentHeadId). HR rates first at the initial interview; then the head rates here.
// API: api/shared/get-department-head-applicants, get-department-head-applicant-rating, save-department-head-rating

const RATING_OPTIONS = [
    { value: "1", label: "Poor (1)" },
    { value: "2", label: "Marginal (2)" },
    { value: "3", label: "Good (3)" },
    { value: "4", label: "Excellent (4)" },
];

const listStyles = {
    headRow: { style: { borderBottom: "1px solid #e5e7eb", minHeight: "44px" } },
    headCells: { style: { fontSize: "12px", fontWeight: "700", color: "#374151" } },
    rows: { style: { minHeight: "48px", fontSize: "13px" } },
};
const ratingStyles = {
    headRow: { style: { backgroundColor: "#027407", color: "#ffffff", fontWeight: "bold", fontSize: "13px" } },
    headCells: { style: { color: "#ffffff" } },
};

const formatDate = (value) => (value ? new Date(value).toLocaleDateString("en-PH") : "—");

// Criteria items x Poor..Excellent radio buttons
const RatingTable = ({ items, ratings, onChange, editable, groupKey }) => {
    const columns = [
        { name: "Criteria Name", selector: (row) => row.criteriaName, wrap: true, width: "40%" },
        ...RATING_OPTIONS.map((option) => ({
            name: option.label,
            center: true,
            width: "15%",
            cell: (row) => (
                <input
                    type="radio"
                    name={`${groupKey}-${row.criteriaChildId}`}
                    value={option.value}
                    checked={String(ratings?.[row.criteriaChildId] ?? "") === option.value}
                    onChange={() => onChange?.(row.criteriaChildId, option.value)}
                    disabled={!editable}
                    className="cursor-pointer w-4 h-4"
                />
            ),
        })),
    ];
    return <DataTable columns={columns} data={items || []} highlightOnHover responsive customStyles={ratingStyles} noDataComponent="No criteria items." />;
};

const DepartmentHeadApplicantRating = () => {
    const dispatch = useDispatch();
    const listState = useSelector((s) => s.shared.departmentHeadApplicantsState);
    const ratingState = useSelector((s) => s.shared.departmentHeadApplicantRatingState);
    const saveState = useSelector((s) => s.shared.saveDepartmentHeadRatingState);

    const [status, setStatus] = useState("pending");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [selected, setSelected] = useState(null);       // applicant row being rated
    const [headRatings, setHeadRatings] = useState({});
    const [recommendation, setRecommendation] = useState("");
    const [remarks, setRemarks] = useState("");
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [result, setResult] = useState({ open: false, success: true, message: "" });
    const isSubmitting = useRef(false);

    useEffect(() => {
        document.title = "Applicant Rating";
    }, []);

    const loadList = () => dispatch(fetchDepartmentHeadApplicantsData({ page, pageSize, search, status }));
    useEffect(() => {
        loadList();
    }, [page, pageSize, search, status]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Rating modal ────────────────────────────────────────────────────────
    const rating = ratingState?.data;
    const hrCriteria = useMemo(() => rating?.hrCriteria || [], [rating]);
    const headCriteria = useMemo(() => rating?.departmentHeadCriteria || [], [rating]);
    const canRate = Boolean(rating?.canRateAsDepartmentHead);
    const headItems = useMemo(
        () => headCriteria.flatMap((c) => (c.criteriaChildTableDtos || []).map((i) => ({ ...i, criteriaId: c.criteriaId }))),
        [headCriteria]
    );

    // Fill the form from the saved Department Head rating
    useEffect(() => {
        if (!rating) return;
        const saved = {};
        let savedSet = null;
        headCriteria.forEach((c) => {
            Object.assign(saved, c.rating?.ratings || {});
            if (!savedSet && (c.rating?.recommendation || c.rating?.remarks)) savedSet = c.rating;
        });
        setHeadRatings(saved);
        setRecommendation(savedSet?.recommendation || "");
        setRemarks(savedSet?.remarks || "");
    }, [rating]); // eslint-disable-line react-hooks/exhaustive-deps

    const openRating = (row) => {
        setSelected(row);
        setHeadRatings({});
        setRecommendation("");
        setRemarks("");
        dispatch(fetchDepartmentHeadApplicantRatingData(row.employeeAppId));
    };
    // Opened from a notification: /department-head/applicant-rating?employeeAppId=4 opens that applicant once
    const [searchParams, setSearchParams] = useSearchParams();
    const linkedAppId = Number(searchParams.get("employeeAppId")) || null;
    useEffect(() => {
        if (!linkedAppId || !listState?.data) return;
        const row = (listState.data || []).find((r) => Number(r.employeeAppId) === linkedAppId);
        openRating(row || { employeeAppId: linkedAppId, fullname: "Applicant" });
        setSearchParams({}, { replace: true });
    }, [linkedAppId, listState?.data]); // eslint-disable-line react-hooks/exhaustive-deps

    const closeRating = () => {
        if (saveState?.loading) return;
        setSelected(null);
        setConfirmOpen(false);
    };

    const validate = () => {
        if (!headItems.length) return "No interview criteria template is assigned to your user role. Ask HR to add one in HR Templates.";
        const missing = headItems.filter((i) => !headRatings[i.criteriaChildId]).map((i) => i.criteriaName);
        if (missing.length) return `Please rate every criteria. Missing: ${missing.join(", ")}`;
        if (!recommendation) return "Please select a recommendation.";
        return null;
    };

    const handleSaveClick = () => {
        const problem = validate();
        if (problem) {
            setResult({ open: true, success: false, message: problem });
            return;
        }
        setConfirmOpen(true);
    };

    const handleConfirmSave = async () => {
        if (isSubmitting.current || !selected) return;
        isSubmitting.current = true;
        const payload = {
            EmployeeAppId: Number(selected.employeeAppId),
            Recommendation: recommendation,
            Remarks: remarks.trim(),
            CriteriaRatingDtos: headItems.map((i) => ({
                CriteriaId: i.criteriaId,
                CriteriaChildId: i.criteriaChildId,
                Rating: String(headRatings[i.criteriaChildId]),
            })),
        };
        const res = await dispatch(saveDepartmentHeadRatingData(payload));
        isSubmitting.current = false;
        setConfirmOpen(false);
        if (res.ok) {
            setSelected(null);
            loadList();
        }
        setResult({
            open: true,
            success: res.ok,
            message: res.ok ? (res.message || "Your rating was saved.") : (res.error || "Could not save the rating. Please try again."),
        });
    };

    // ── List ────────────────────────────────────────────────────────────────
    const columns = [
        { name: "Application Number", selector: (r) => r.employeeAppNo || "—", sortable: true, minWidth: "150px" },
        { name: "Fullname", selector: (r) => r.fullname || "—", sortable: true, grow: 2, minWidth: "180px" },
        { name: "Desired Position", selector: (r) => r.desiredPosition || "—", minWidth: "150px" },
        { name: "Department", selector: (r) => r.departmentName || "—", minWidth: "170px", wrap: true },
        { name: "Category", selector: (r) => r.applicantCategory || "—", minWidth: "100px" },
        {
            name: "Status",
            minWidth: "110px",
            cell: (r) => (
                <span className={`px-2 py-0.5 rounded text-xs font-semibold ${r.status === "Rated" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                    {r.status}
                </span>
            ),
        },
        {
            name: status === "rated" ? "Date Rated" : "Date Created",
            selector: (r) => formatDate(status === "rated" ? r.dateRated : r.dateCreated),
            minWidth: "120px",
        },
        {
            name: "Actions",
            center: true,
            minWidth: "100px",
            cell: (r) => (
                <button
                    type="button"
                    onClick={() => openRating(r)}
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md"
                >
                    {r.status === "Rated" ? "View" : "Rate"}
                </button>
            ),
        },
    ];

    const statusCard = (key, label, count, Icon, active, idle) => (
        <button
            type="button"
            onClick={() => { setStatus(key); setPage(1); }}
            className={`flex items-center gap-3 px-6 py-4 rounded-lg border-2 transition ${status === key ? active : idle}`}
        >
            <Icon className={key === "pending" ? "text-red-500" : "text-green-600"} />
            <div className="text-left">
                <p className="text-xs font-semibold text-gray-700">{label}</p>
                <p className="text-lg font-bold text-gray-900">{listState?.loading && !listState?.data?.length ? "--" : count}</p>
            </div>
        </button>
    );

    const breadcrumbItems = [
        { label: "Dashboard", href: "/" },
        { label: "Applicant Rating", href: "/department-head/applicant-rating" },
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4">
            <div className="mb-4">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-sm font-bold text-black mt-2">Applicant Rating</h2>
            </div>
            <hr className="border-t-1 border-solid border-gray-400 my-6" />
            <div className="flex flex-col space-y-4">
                <div className="flex justify-center">
                    <h2 className="text-2xl font-bold text-green-500 mt-2">Department Head Applicant Rating</h2>
                </div>
                <div className="bg-blue-50 border border-blue-400 text-blue-700 px-4 py-3 rounded" role="alert">
                    <strong className="font-bold">Note: </strong>
                    <span>These are the NTF and Staff applicants of the departments you head. Rate each applicant after HR's initial interview.</span>
                </div>

                {listState?.isDepartmentHead === false ? (
                    <div className="bg-white rounded-lg shadow p-6 text-center text-sm text-gray-600">
                        You are not assigned as Department Head of an NTF or Staff department. HR assigns Department Heads in HR Templates.
                    </div>
                ) : (
                    <>
                        <div className="flex justify-center gap-4">
                            {statusCard("pending", "Pending", listState?.pendingCount ?? 0, FaClock, "bg-yellow-100 border-yellow-400", "bg-yellow-50 border-transparent")}
                            {statusCard("rated", "Rated", listState?.ratedCount ?? 0, FaCheckCircle, "bg-green-100 border-green-400", "bg-green-50 border-transparent")}
                        </div>

                        <div className="bg-white rounded-lg shadow p-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                                <h3 className="text-lg font-bold text-green-600">
                                    {status === "rated" ? "List of Rated Applicants" : "List of Applicants for Rating"}
                                </h3>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                                    placeholder="Search..."
                                    className="w-full sm:w-64 px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                                />
                            </div>
                            {listState?.error && <p className="text-sm text-red-600 mb-2">{listState.error}</p>}
                            <DataTable
                                columns={columns}
                                data={listState?.data || []}
                                progressPending={listState?.loading}
                                pagination
                                paginationServer
                                paginationTotalRows={listState?.totalRecords || 0}
                                paginationDefaultPage={page}
                                onChangePage={setPage}
                                onChangeRowsPerPage={(size, newPage) => { setPageSize(size); setPage(newPage); }}
                                customStyles={listStyles}
                                highlightOnHover
                                responsive
                                noDataComponent={
                                    <div className="py-10 text-sm text-gray-500">
                                        {status === "rated" ? "No rated applicants yet." : "No applicants are waiting for your rating."}
                                    </div>
                                }
                            />
                        </div>
                    </>
                )}
            </div>

            {/* Rating modal */}
            <ModalComponent
                isOpen={Boolean(selected)}
                onClose={closeRating}
                title={<span className="font-bold text-lg text-gray-900">Applicant Rating: {selected?.fullname}</span>}
                size="w-[95vw] max-w-5xl"
                maxHeight="90vh"
                body={
                    <div className="overflow-y-auto max-h-[calc(90vh-180px)] space-y-4 text-left px-1">
                        {selected && (
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm">
                                <div><p className="text-xs text-gray-500">Application No.</p><p className="font-semibold">{selected.employeeAppNo || "—"}</p></div>
                                <div><p className="text-xs text-gray-500">Desired Position</p><p className="font-semibold">{selected.desiredPosition || "—"}</p></div>
                                <div><p className="text-xs text-gray-500">Department</p><p className="font-semibold">{selected.departmentName || "—"}</p></div>
                                <div><p className="text-xs text-gray-500">Category / Campus</p><p className="font-semibold">{[selected.applicantCategory, selected.campusName].filter(Boolean).join(" · ") || "—"}</p></div>
                            </div>
                        )}

                        {ratingState?.loading && <p className="text-sm text-gray-500">Loading the criteria...</p>}
                        {ratingState?.error && <p className="text-sm text-red-600">{ratingState.error}</p>}

                        {rating && (
                            <>
                                {/* HR Head rating (read-only) */}
                                {hrCriteria.map((c) => (
                                    <div key={`hr-${c.criteriaId}`} className="rounded-lg border border-gray-200">
                                        <div className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-gray-200">
                                            <FaTable className="text-indigo-600" />
                                            <h4 className="text-sm font-bold text-gray-800">{c.criteriaTempName} (HR Head)</h4>
                                            <span className="ml-auto text-xs text-gray-600">
                                                {c.rating?.raterName ? `Rated by ${c.rating.raterName} · ${formatDate(c.rating.dateRated)}` : "Not yet rated by HR"}
                                            </span>
                                        </div>
                                        <div className="p-3">
                                            <RatingTable items={c.criteriaChildTableDtos} ratings={c.rating?.ratings} editable={false} groupKey={`hr-${c.criteriaId}`} />
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 text-sm">
                                                <div><p className="text-xs text-gray-500">Recommendation</p><p className="p-2 bg-gray-50 border rounded">{c.rating?.recommendation || "Not yet provided"}</p></div>
                                                <div><p className="text-xs text-gray-500">Remarks</p><p className="p-2 bg-gray-50 border rounded">{c.rating?.remarks || "No remarks"}</p></div>
                                            </div>
                                        </div>
                                    </div>
                                ))}

                                {/* Department Head rating (editable by the head) */}
                                {headCriteria.length === 0 ? (
                                    <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
                                        No interview criteria template is assigned to your user role. Ask HR to add one in HR Templates.
                                    </div>
                                ) : headCriteria.map((c) => (
                                    <div key={`head-${c.criteriaId}`} className="rounded-lg border border-gray-200">
                                        <div className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-green-50 to-blue-50 border-b border-gray-200">
                                            <FaUserTie className="text-green-700" />
                                            <h4 className="text-sm font-bold text-gray-800">{c.criteriaTempName} (Department Head)</h4>
                                            {c.rating?.dateRated && <span className="ml-auto text-xs text-gray-600">Last saved {formatDate(c.rating.dateRated)}</span>}
                                        </div>
                                        <div className="p-3">
                                            <RatingTable
                                                items={c.criteriaChildTableDtos}
                                                ratings={headRatings}
                                                onChange={(id, value) => setHeadRatings((prev) => ({ ...prev, [id]: value }))}
                                                editable={canRate}
                                                groupKey={`head-${c.criteriaId}`}
                                            />
                                        </div>
                                    </div>
                                ))}

                                {headCriteria.length > 0 && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block mb-2 text-sm font-medium text-gray-900">
                                                Recommendation <span className="text-red-500">*</span>
                                            </label>
                                            <select
                                                value={recommendation}
                                                onChange={(e) => setRecommendation(e.target.value)}
                                                disabled={!canRate}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400 disabled:bg-gray-100"
                                            >
                                                <option value="">Select recommendation</option>
                                                {NTF_RECOMMENDATIONS.map((r) => (
                                                    <option key={r.RecommendationId} value={r.RecommendationName}>{r.RecommendationName}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block mb-2 text-sm font-medium text-gray-900">Remarks</label>
                                            <textarea
                                                value={remarks}
                                                onChange={(e) => setRemarks(e.target.value)}
                                                disabled={!canRate}
                                                rows={3}
                                                maxLength={500}
                                                placeholder="Enter remarks"
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400 disabled:bg-gray-100"
                                            />
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                }
                buttons={[
                    ...(canRate && headCriteria.length > 0
                        ? [{ label: saveState?.loading ? "Saving..." : "Save Rating", type: "green", onClick: handleSaveClick, closeOnClick: false }]
                        : []),
                    { label: "Close", type: "red", onClick: closeRating, closeOnClick: false },
                ]}
            />

            {/* Confirmation */}
            <ModalComponent
                isOpen={confirmOpen}
                onClose={() => { if (!saveState?.loading) setConfirmOpen(false); }}
                title={<span className="font-bold text-lg text-red-700">Warning</span>}
                body={
                    <div className="text-left space-y-2">
                        <p className="text-center">Save your rating for this applicant?</p>
                        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm space-y-1">
                            <p><span className="text-gray-500">Applicant:</span> <strong>{selected?.fullname}</strong></p>
                            <p><span className="text-gray-500">Recommendation:</span> <strong>{recommendation}</strong></p>
                        </div>
                    </div>
                }
                size="w-[95vw] max-w-md"
                buttons={[
                    { label: saveState?.loading ? "Saving..." : "Yes, Save", type: "green", onClick: handleConfirmSave, closeOnClick: false },
                    { label: "Cancel", type: "red", onClick: () => { if (!saveState?.loading) setConfirmOpen(false); }, closeOnClick: false },
                ]}
            />

            {/* Success / error */}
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

export default DepartmentHeadApplicantRating;
