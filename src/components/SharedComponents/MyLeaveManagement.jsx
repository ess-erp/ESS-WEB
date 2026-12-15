import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import LeaveDetailsGrid from "./LeaveDetailsGrid";
import LeaveStatusBadge from "./LeaveStatusBadge";
import { ConfirmModal, ResultModal } from "./SharedModals";
import { formatDate, formatDateRange, formatDays, inclusiveDays, toInputDate } from "./sharedFormatters";
import {
    fetchMyLeaveBalancesData,
    fetchMyLeaveApplicationsData,
    fileMyLeaveData,
    cancelMyLeaveData,
} from "../../states/SharedState/Action";

// Employee Portal: my leave balances, my leave applications, file a leave and cancel a pending one.
// API: api/shared/get-my-leave-balances, get-my-leave-applications, file-my-leave, cancel-my-leave
// The employee is always the logged-in user (resolved by the server).
const STATUS_FILTERS = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
    { value: "cancelled", label: "Cancelled" },
];

const listStyles = {
    headRow: { style: { borderBottom: "1px solid #e5e7eb", minHeight: "44px" } },
    headCells: { style: { fontSize: "12px", fontWeight: "700", color: "#374151" } },
    rows: { style: { minHeight: "48px", fontSize: "13px" } },
};

const EMPTY_FORM = { leaveCreditChildId: "", startDate: "", endDate: "", numberOfDays: "", reason: "", location: "" };
// OB (Official Business) Leave: unlimited, no leave credit, needs a location. Sent as leaveCreditChildId 0.
const OB_OPTION = "OB";
const OB_LEAVE_TYPE = "OB Leave";
// Leave Without Pay: no leave credit and no location; approved days are deducted in payroll. Sent as leaveCreditChildId 0.
const LWOP_OPTION = "LWOP";
const LWOP_LEAVE_TYPE = "Leave Without Pay";

const MyLeaveManagement = () => {
    const dispatch = useDispatch();
    const balancesState = useSelector((s) => s.shared.myLeaveBalancesState);
    const listState = useSelector((s) => s.shared.myLeaveApplicationsState);
    const fileState = useSelector((s) => s.shared.fileMyLeaveState);
    const cancelState = useSelector((s) => s.shared.cancelMyLeaveState);

    const [status, setStatus] = useState("all");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [calendarId, setCalendarId] = useState(null);
    const [fileOpen, setFileOpen] = useState(false);
    const [form, setForm] = useState(EMPTY_FORM);
    const [formError, setFormError] = useState("");
    const [confirmFile, setConfirmFile] = useState(false);
    const [viewing, setViewing] = useState(null);
    const [cancelTarget, setCancelTarget] = useState(null);
    const [result, setResult] = useState({ open: false, success: true, message: "" });
    const isSubmitting = useRef(false);

    const loadBalances = () => dispatch(fetchMyLeaveBalancesData());
    const loadList = () => dispatch(fetchMyLeaveApplicationsData({ page, pageSize, status }));

    useEffect(() => {
        loadBalances();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        loadList();
    }, [page, pageSize, status]); // eslint-disable-line react-hooks/exhaustive-deps

    const calendars = useMemo(() => balancesState?.data || [], [balancesState?.data]);
    const calendar = useMemo(
        () => calendars.find((c) => c.calendarId === calendarId) || calendars[0] || null,
        [calendars, calendarId]
    );
    const leaveTypes = calendar?.leaveTypes || [];
    const isOb = form.leaveCreditChildId === OB_OPTION;
    const isLwop = form.leaveCreditChildId === LWOP_OPTION;
    const selectedType = isOb || isLwop ? null : leaveTypes.find((t) => String(t.leaveCreditChildId) === String(form.leaveCreditChildId));
    const span = inclusiveDays(form.startDate, form.endDate);
    const days = form.numberOfDays === "" ? span : Number(form.numberOfDays);

    const setField = (name, value) => {
        setFormError("");
        setForm((f) => ({ ...f, [name]: value, ...(name === "startDate" || name === "endDate" ? { numberOfDays: "" } : {}) }));
    };

    const openFile = () => {
        setForm(EMPTY_FORM);
        setFormError("");
        setFileOpen(true);
    };

    const closeFile = () => {
        if (fileState?.loading) return;
        setFileOpen(false);
        setConfirmFile(false);
    };

    const validate = () => {
        if (!form.leaveCreditChildId) return "Please select a leave type.";
        if (!form.startDate || !form.endDate) return "Please select the start and end dates.";
        if (span === 0) return "The end date cannot be before the start date.";
        if (!Number.isFinite(days) || days <= 0 || days > span || (days * 2) % 1 !== 0) {
            return `Number of days must be between 0.5 and ${span} in steps of 0.5.`;
        }
        if (selectedType && days > selectedType.remainingDays) {
            return `Insufficient leave balance. Available: ${formatDays(selectedType.remainingDays)} day/s, requested: ${formatDays(days)}.`;
        }
        if (isOb && !form.location.trim()) return "Please enter the location of your official business.";
        if (!form.reason.trim()) return "Please enter the reason for your leave.";
        return "";
    };

    const handleFileClick = () => {
        const problem = validate();
        if (problem) {
            setFormError(problem);
            return;
        }
        setConfirmFile(true);
    };

    const handleConfirmFile = async () => {
        if (isSubmitting.current) return;
        isSubmitting.current = true;
        const res = await dispatch(fileMyLeaveData({
            leaveCreditChildId: isOb || isLwop ? 0 : Number(form.leaveCreditChildId),
            leaveType: isOb ? OB_LEAVE_TYPE : isLwop ? LWOP_LEAVE_TYPE : undefined,
            location: isOb ? form.location.trim() : undefined,
            startDate: form.startDate,
            endDate: form.endDate,
            numberOfDays: days,
            reason: form.reason.trim(),
        }));
        isSubmitting.current = false;
        setConfirmFile(false);
        if (res.ok) {
            setFileOpen(false);
            setPage(1);
            loadList();
            loadBalances();
        }
        setResult({
            open: true,
            success: res.ok,
            message: res.ok ? (res.message || "Your leave application was filed.") : (res.error || "Could not file the leave application. Please try again."),
        });
    };

    const handleConfirmCancel = async () => {
        if (isSubmitting.current || !cancelTarget) return;
        isSubmitting.current = true;
        const res = await dispatch(cancelMyLeaveData(cancelTarget.leaveApplicationId));
        isSubmitting.current = false;
        setCancelTarget(null);
        if (res.ok) {
            setViewing(null);
            loadList();
            loadBalances();
        }
        setResult({
            open: true,
            success: res.ok,
            message: res.ok ? (res.message || "Your leave application was cancelled.") : (res.error || "Could not cancel the leave application. Please try again."),
        });
    };

    const columns = [
        { name: "Leave Type", selector: (r) => r.leaveType || "-", minWidth: "130px" },
        { name: "Leave Dates", selector: (r) => formatDateRange(r.startDate, r.endDate), minWidth: "190px", wrap: true },
        { name: "Days", selector: (r) => formatDays(r.numberOfDays), minWidth: "70px", center: true },
        { name: "Date Filed", selector: (r) => formatDate(r.filedDate), minWidth: "120px" },
        { name: "Status", minWidth: "110px", cell: (r) => <LeaveStatusBadge status={r.applicationStatus} /> },
        {
            name: "Actions",
            center: true,
            minWidth: "170px",
            cell: (r) => (
                <div className="flex gap-2">
                    <button type="button" onClick={() => setViewing(r)} className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md">
                        View
                    </button>
                    {r.applicationStatus === "PENDING" && (
                        <button type="button" onClick={() => setCancelTarget(r)} className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-md">
                            Cancel
                        </button>
                    )}
                </div>
            ),
        },
    ];

    const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400";
    const fileBusy = Boolean(fileState?.loading);

    return (
        <div className="space-y-4">
            {/* Balances */}
            <div className="bg-white rounded-lg shadow p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                    <h3 className="text-lg font-bold text-green-600">My Leave Balances</h3>
                    <div className="flex items-center gap-2">
                        {calendars.length > 1 && (
                            <select
                                value={calendar?.calendarId ?? ""}
                                onChange={(e) => setCalendarId(Number(e.target.value))}
                                className="px-3 py-2 border border-gray-300 rounded text-sm"
                            >
                                {calendars.map((c) => (
                                    <option key={c.calendarId} value={c.calendarId}>{c.schoolYear || `Calendar ${c.calendarId}`}</option>
                                ))}
                            </select>
                        )}
                        <button
                            type="button"
                            onClick={openFile}
                            disabled={leaveTypes.length === 0}
                            className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white text-sm font-semibold rounded-md"
                        >
                            File a Leave
                        </button>
                    </div>
                </div>
                {balancesState?.error && <p className="text-sm text-red-600 mb-2">{balancesState.error}</p>}
                {balancesState?.loading && calendars.length === 0 ? (
                    <p className="text-sm text-gray-500">Loading your leave balances...</p>
                ) : leaveTypes.length === 0 ? (
                    <p className="text-sm text-gray-500">No leave credits have been assigned to you yet. Please contact HR.</p>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {leaveTypes.map((t) => (
                            <div key={t.leaveCreditChildId} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                                <p className="text-sm font-bold text-gray-800">{t.leaveType}</p>
                                <p className="text-2xl font-bold text-green-600">{formatDays(t.remainingDays)} <span className="text-xs font-normal text-gray-500">day/s left</span></p>
                                <p className="text-xs text-gray-500">
                                    Allocated {formatDays(t.allocatedDays)} · Used {formatDays(t.usedDays)} · Pending {formatDays(t.pendingDays)}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* My applications */}
            <div className="bg-white rounded-lg shadow p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                    <h3 className="text-lg font-bold text-green-600">My Leave Applications</h3>
                    <div className="flex flex-wrap gap-2">
                        {STATUS_FILTERS.map((f) => (
                            <button
                                key={f.value}
                                type="button"
                                onClick={() => { setStatus(f.value); setPage(1); }}
                                className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${status === f.value ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"}`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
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
                    noDataComponent={<div className="py-10 text-sm text-gray-500">No leave applications found.</div>}
                />
            </div>

            {/* File a leave */}
            <ModalComponent
                isOpen={fileOpen}
                onClose={closeFile}
                title={<span className="font-bold text-lg text-gray-900">File a Leave</span>}
                size="w-[95vw] max-w-xl"
                body={
                    <div className="text-left space-y-3">
                        <div>
                            <label className="block mb-1 text-sm font-medium text-gray-900">Leave Type <span className="text-red-500">*</span></label>
                            <select value={form.leaveCreditChildId} onChange={(e) => setField("leaveCreditChildId", e.target.value)} disabled={fileBusy} className={inputClass}>
                                <option value="">Select leave type</option>
                                {leaveTypes.map((t) => (
                                    <option key={t.leaveCreditChildId} value={t.leaveCreditChildId}>
                                        {t.leaveType} ({formatDays(t.remainingDays)} day/s left)
                                    </option>
                                ))}
                                <option value={OB_OPTION}>{OB_LEAVE_TYPE} (unlimited)</option>
                                <option value={LWOP_OPTION}>{LWOP_LEAVE_TYPE}</option>
                            </select>
                            {isLwop && <p className="mt-1 text-xs text-amber-700">Approved days are deducted from your pay.</p>}
                        </div>
                        {isOb && (
                            <div>
                                <label className="block mb-1 text-sm font-medium text-gray-900">Location <span className="text-red-500">*</span></label>
                                <input
                                    type="text"
                                    value={form.location}
                                    onChange={(e) => setField("location", e.target.value)}
                                    maxLength={255}
                                    disabled={fileBusy}
                                    placeholder="Where is the official business? (e.g. DepEd Division Office, Manila)"
                                    className={inputClass}
                                />
                            </div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block mb-1 text-sm font-medium text-gray-900">Start Date <span className="text-red-500">*</span></label>
                                <input type="date" value={form.startDate} min={toInputDate(new Date())} onChange={(e) => setField("startDate", e.target.value)} disabled={fileBusy} className={inputClass} />
                            </div>
                            <div>
                                <label className="block mb-1 text-sm font-medium text-gray-900">End Date <span className="text-red-500">*</span></label>
                                <input type="date" value={form.endDate} min={form.startDate || toInputDate(new Date())} onChange={(e) => setField("endDate", e.target.value)} disabled={fileBusy} className={inputClass} />
                            </div>
                        </div>
                        <div>
                            <label className="block mb-1 text-sm font-medium text-gray-900">
                                Number of Days <span className="text-xs text-gray-500">(calendar days between the dates; use 0.5 steps for a half day)</span>
                            </label>
                            <input
                                type="number"
                                min={0.5}
                                max={span || undefined}
                                step={0.5}
                                value={form.numberOfDays === "" ? (span || "") : form.numberOfDays}
                                onChange={(e) => setField("numberOfDays", e.target.value)}
                                disabled={fileBusy || span === 0}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className="block mb-1 text-sm font-medium text-gray-900">Reason <span className="text-red-500">*</span></label>
                            <textarea value={form.reason} onChange={(e) => setField("reason", e.target.value)} rows={3} maxLength={500} disabled={fileBusy} placeholder="Enter the reason for your leave" className={inputClass} />
                        </div>
                        {formError && <p className="text-sm text-red-600">{formError}</p>}
                    </div>
                }
                buttons={[
                    { label: "Submit", type: "green", onClick: handleFileClick, closeOnClick: false, disabled: fileBusy },
                    { label: "Close", type: "red", onClick: closeFile, closeOnClick: false, disabled: fileBusy },
                ]}
            />

            <ConfirmModal
                isOpen={confirmFile}
                message="File this leave application?"
                details={
                    <>
                        <p><span className="text-gray-500">Leave:</span> <strong>{isOb ? OB_LEAVE_TYPE : isLwop ? LWOP_LEAVE_TYPE : selectedType?.leaveType}</strong></p>
                        {isOb && <p><span className="text-gray-500">Location:</span> <strong>{form.location.trim()}</strong></p>}
                        <p><span className="text-gray-500">Dates:</span> <strong>{formatDateRange(form.startDate, form.endDate)}</strong></p>
                        <p><span className="text-gray-500">Days:</span> <strong>{formatDays(days)}</strong></p>
                        {isLwop && <p className="text-amber-700">Approved days are deducted from your pay.</p>}
                    </>
                }
                confirmLabel="Yes, File"
                busy={fileBusy}
                onConfirm={handleConfirmFile}
                onCancel={() => setConfirmFile(false)}
            />

            {/* Details */}
            <ModalComponent
                isOpen={Boolean(viewing)}
                onClose={() => setViewing(null)}
                title={<span className="font-bold text-lg text-gray-900">Leave Application</span>}
                size="w-[95vw] max-w-xl"
                body={<LeaveDetailsGrid leave={viewing} />}
                buttons={[
                    ...(viewing?.applicationStatus === "PENDING"
                        ? [{ label: "Cancel Application", type: "red", onClick: () => setCancelTarget(viewing), closeOnClick: false }]
                        : []),
                    { label: "Close", type: "blue", onClick: () => setViewing(null), closeOnClick: false },
                ]}
            />

            <ConfirmModal
                isOpen={Boolean(cancelTarget)}
                message="Cancel this pending leave application?"
                details={
                    <>
                        <p><span className="text-gray-500">Leave:</span> <strong>{cancelTarget?.leaveType}</strong></p>
                        <p><span className="text-gray-500">Dates:</span> <strong>{formatDateRange(cancelTarget?.startDate, cancelTarget?.endDate)}</strong></p>
                    </>
                }
                confirmLabel="Yes, Cancel It"
                busy={Boolean(cancelState?.loading)}
                onConfirm={handleConfirmCancel}
                onCancel={() => setCancelTarget(null)}
            />

            <ResultModal result={result} onClose={() => setResult((r) => ({ ...r, open: false }))} />
        </div>
    );
};

export default MyLeaveManagement;
