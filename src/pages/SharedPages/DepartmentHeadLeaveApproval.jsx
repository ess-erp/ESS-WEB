import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import { FaClock, FaCheckCircle, FaTimesCircle } from "react-icons/fa";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import LeaveDetailsGrid from "../../components/SharedComponents/LeaveDetailsGrid";
import LeaveStatusBadge from "../../components/SharedComponents/LeaveStatusBadge";
import { ConfirmModal, ResultModal } from "../../components/SharedComponents/SharedModals";
import { formatDate, formatDateRange, formatDays } from "../../components/SharedComponents/sharedFormatters";
import {
    fetchDepartmentHeadLeaveApplicationsData,
    fetchDepartmentHeadStatusData,
    departmentHeadLeaveActionData,
} from "../../states/SharedState/Action";

// Leave approval for Department Heads: leave applications filed by employees of the departments the
// logged-in user heads (HrDepTempChildTable.DepartmentHeadId). The server rejects other applications (403).
// API: api/shared/get-department-head-leave-applications, department-head-leave-action
const listStyles = {
    headRow: { style: { borderBottom: "1px solid #e5e7eb", minHeight: "44px" } },
    headCells: { style: { fontSize: "12px", fontWeight: "700", color: "#374151" } },
    rows: { style: { minHeight: "48px", fontSize: "13px" } },
};

const TABS = [
    { key: "pending", label: "Pending", countKey: "pendingCount", Icon: FaClock, iconClass: "text-yellow-500", active: "bg-yellow-100 border-yellow-400", idle: "bg-yellow-50 border-transparent" },
    { key: "approved", label: "Approved", countKey: "approvedCount", Icon: FaCheckCircle, iconClass: "text-green-600", active: "bg-green-100 border-green-400", idle: "bg-green-50 border-transparent" },
    { key: "rejected", label: "Rejected", countKey: "rejectedCount", Icon: FaTimesCircle, iconClass: "text-red-500", active: "bg-red-100 border-red-400", idle: "bg-red-50 border-transparent" },
];

const DepartmentHeadLeaveApproval = () => {
    const dispatch = useDispatch();
    const listState = useSelector((s) => s.shared.departmentHeadLeaveState);
    const actionState = useSelector((s) => s.shared.departmentHeadLeaveActionState);

    const [status, setStatus] = useState("pending");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [selected, setSelected] = useState(null);
    const [remarks, setRemarks] = useState("");
    const [remarksError, setRemarksError] = useState("");
    const [pendingAction, setPendingAction] = useState(null); // "approve" | "reject" waiting for confirmation
    const [result, setResult] = useState({ open: false, success: true, message: "" });
    const isSubmitting = useRef(false);

    useEffect(() => {
        document.title = "Leave Approval";
    }, []);

    const loadList = () => dispatch(fetchDepartmentHeadLeaveApplicationsData({ page, pageSize, search, status }));

    useEffect(() => {
        loadList();
    }, [page, pageSize, search, status]); // eslint-disable-line react-hooks/exhaustive-deps

    const openDetails = (row) => {
        setSelected(row);
        setRemarks("");
        setRemarksError("");
    };

    const closeDetails = () => {
        if (actionState?.loading) return;
        setSelected(null);
        setPendingAction(null);
    };

    const startAction = (action) => {
        if (action === "reject" && !remarks.trim()) {
            setRemarksError("Remarks are required to reject a leave application.");
            return;
        }
        setRemarksError("");
        setPendingAction(action);
    };

    const handleConfirm = async () => {
        if (isSubmitting.current || !selected || !pendingAction) return;
        isSubmitting.current = true;
        const action = pendingAction;
        const res = await dispatch(departmentHeadLeaveActionData({
            leaveApplicationId: selected.leaveApplicationId,
            action,
            remarks: remarks.trim(),
        }));
        isSubmitting.current = false;
        setPendingAction(null);
        if (res.ok) {
            setSelected(null);
            loadList();
            dispatch(fetchDepartmentHeadStatusData()); // refresh the sidebar count
        }
        setResult({
            open: true,
            success: res.ok,
            message: res.ok
                ? (res.message || `The leave application was ${action === "approve" ? "approved" : "rejected"}.`)
                : (res.error || `Could not ${action} the leave application. Please try again.`),
        });
    };

    const columns = [
        {
            name: "Employee",
            grow: 2,
            minWidth: "190px",
            cell: (r) => (
                <div className="py-1">
                    <p className="font-semibold text-gray-900">{r.employeeName || "-"}</p>
                    <p className="text-xs text-gray-500">{r.employeeNumber || ""}</p>
                </div>
            ),
        },
        { name: "Department", selector: (r) => r.departmentName || "-", minWidth: "160px", wrap: true },
        { name: "Leave Type", selector: (r) => r.leaveType || "-", minWidth: "120px" },
        { name: "Leave Dates", selector: (r) => formatDateRange(r.startDate, r.endDate), minWidth: "190px", wrap: true },
        { name: "Days", selector: (r) => formatDays(r.numberOfDays), minWidth: "70px", center: true },
        { name: "Date Filed", selector: (r) => formatDate(r.filedDate), minWidth: "120px" },
        { name: "Status", minWidth: "110px", cell: (r) => <LeaveStatusBadge status={r.applicationStatus} /> },
        {
            name: "Actions",
            center: true,
            minWidth: "110px",
            cell: (r) => (
                <button
                    type="button"
                    onClick={() => openDetails(r)}
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md"
                >
                    {r.applicationStatus === "PENDING" ? "Review" : "View"}
                </button>
            ),
        },
    ];

    const breadcrumbItems = [
        { label: "Dashboard", href: "/" },
        { label: "Leave Approval", href: "/department-head/leave-approval" },
    ];

    const isPending = selected?.applicationStatus === "PENDING";
    const busy = Boolean(actionState?.loading);

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4">
            <div className="mb-4">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-sm font-bold text-black mt-2">Leave Approval</h2>
            </div>
            <hr className="border-t-1 border-solid border-gray-400 my-6" />
            <div className="flex flex-col space-y-4">
                <div className="flex justify-center">
                    <h2 className="text-2xl font-bold text-green-500 mt-2">Department Head Leave Approval</h2>
                </div>
                <div className="bg-blue-50 border border-blue-400 text-blue-700 px-4 py-3 rounded" role="alert">
                    <strong className="font-bold">Note: </strong>
                    <span>These are the leave applications of the employees in the departments you head. Approving deducts the days from the employee's leave credits.</span>
                </div>

                {listState?.isDepartmentHead === false ? (
                    <div className="bg-white rounded-lg shadow p-6 text-center text-sm text-gray-600">
                        You are not assigned as the Department Head of a department. HR assigns Department Heads in HR Templates.
                    </div>
                ) : (
                    <>
                        <div className="flex flex-wrap justify-center gap-4">
                            {TABS.map((t) => (
                                <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => { setStatus(t.key); setPage(1); }}
                                    className={`flex items-center gap-3 px-6 py-4 rounded-lg border-2 transition ${status === t.key ? t.active : t.idle}`}
                                >
                                    <t.Icon className={t.iconClass} />
                                    <div className="text-left">
                                        <p className="text-xs font-semibold text-gray-700">{t.label}</p>
                                        <p className="text-lg font-bold text-gray-900">{listState?.loading && !listState?.data?.length ? "--" : (listState?.[t.countKey] ?? 0)}</p>
                                    </div>
                                </button>
                            ))}
                        </div>

                        <div className="bg-white rounded-lg shadow p-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                                <h3 className="text-lg font-bold text-green-600">
                                    {status === "approved" ? "Approved Leave Applications" : status === "rejected" ? "Rejected Leave Applications" : "Leave Applications for Approval"}
                                </h3>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                                    placeholder="Search employee or leave type..."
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
                                        {status === "pending" ? "No leave applications are waiting for your approval." : `No ${status} leave applications.`}
                                    </div>
                                }
                            />
                        </div>
                    </>
                )}
            </div>

            {/* Details + decision */}
            <ModalComponent
                isOpen={Boolean(selected)}
                onClose={closeDetails}
                title={<span className="font-bold text-lg text-gray-900">Leave Application</span>}
                size="w-[95vw] max-w-2xl"
                body={
                    <div className="space-y-4">
                        <LeaveDetailsGrid leave={selected} showEmployee />
                        {isPending && (
                            <div className="text-left">
                                <label className="block mb-2 text-sm font-medium text-gray-900">
                                    Remarks <span className="text-xs text-gray-500">(required to reject)</span>
                                </label>
                                <textarea
                                    value={remarks}
                                    onChange={(e) => { setRemarks(e.target.value); setRemarksError(""); }}
                                    disabled={busy}
                                    rows={3}
                                    maxLength={500}
                                    placeholder="Enter remarks"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400 disabled:bg-gray-100"
                                />
                                {remarksError && <p className="text-sm text-red-600 mt-1">{remarksError}</p>}
                            </div>
                        )}
                    </div>
                }
                buttons={[
                    ...(isPending
                        ? [
                            { label: "Approve", type: "green", onClick: () => startAction("approve"), closeOnClick: false, disabled: busy },
                            { label: "Reject", type: "red", onClick: () => startAction("reject"), closeOnClick: false, disabled: busy },
                        ]
                        : []),
                    { label: "Close", type: "blue", onClick: closeDetails, closeOnClick: false, disabled: busy },
                ]}
            />

            <ConfirmModal
                isOpen={Boolean(pendingAction)}
                message={pendingAction === "approve" ? "Approve this leave application?" : "Reject this leave application?"}
                details={
                    <>
                        <p><span className="text-gray-500">Employee:</span> <strong>{selected?.employeeName}</strong></p>
                        <p><span className="text-gray-500">Leave:</span> <strong>{selected?.leaveType} ({formatDays(selected?.numberOfDays)} day/s)</strong></p>
                        <p><span className="text-gray-500">Dates:</span> <strong>{formatDateRange(selected?.startDate, selected?.endDate)}</strong></p>
                    </>
                }
                confirmLabel={pendingAction === "approve" ? "Yes, Approve" : "Yes, Reject"}
                busy={busy}
                onConfirm={handleConfirm}
                onCancel={() => setPendingAction(null)}
            />

            <ResultModal result={result} onClose={() => setResult((r) => ({ ...r, open: false }))} />
        </div>
    );
};

export default DepartmentHeadLeaveApproval;
