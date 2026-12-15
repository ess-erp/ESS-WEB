import LeaveStatusBadge from "./LeaveStatusBadge";
import { formatDate, formatDateRange, formatDays } from "./sharedFormatters";

// Read-only details of one leave application row (shape of SharedLeaveApplicationDto, camelCase).
const Field = ({ label, children }) => (
    <div>
        <p className="text-xs text-gray-500">{label}</p>
        <div className="font-semibold text-gray-900 break-words">{children || "-"}</div>
    </div>
);

const LeaveDetailsGrid = ({ leave, showEmployee = false }) => {
    if (!leave) return null;
    return (
        <div className="text-left space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3 bg-gray-50 border border-gray-200 rounded-lg p-3">
                {showEmployee && <Field label="Employee">{leave.employeeName}</Field>}
                {showEmployee && <Field label="Employee No.">{leave.employeeNumber}</Field>}
                {showEmployee && <Field label="Department">{leave.departmentName}</Field>}
                <Field label="Leave Type">{leave.leaveType}</Field>
                {leave.location && <Field label="Location">{leave.location}</Field>}
                <Field label="Leave Dates">{formatDateRange(leave.startDate, leave.endDate)}</Field>
                <Field label="Number of Days">{formatDays(leave.numberOfDays)}</Field>
                <Field label="Date Filed">{formatDate(leave.filedDate)}</Field>
                <Field label="Status"><LeaveStatusBadge status={leave.applicationStatus} /></Field>
            </div>
            <div>
                <p className="text-xs text-gray-500">Reason</p>
                <p className="p-2 bg-gray-50 border rounded whitespace-pre-wrap">{leave.reason || "No reason provided"}</p>
            </div>
            {leave.applicationStatus === "APPROVED" && (
                <div>
                    <p className="text-xs text-gray-500">
                        Approved{leave.approvedByName ? ` by ${leave.approvedByName}` : ""} on {formatDate(leave.approvedDate)}
                    </p>
                    {leave.remarks && <p className="p-2 bg-green-50 border border-green-200 rounded whitespace-pre-wrap">{leave.remarks}</p>}
                </div>
            )}
            {leave.applicationStatus === "REJECTED" && (
                <div>
                    <p className="text-xs text-gray-500">Rejection remarks</p>
                    <p className="p-2 bg-red-50 border border-red-200 rounded whitespace-pre-wrap">{leave.rejectionRemarks || "No remarks"}</p>
                </div>
            )}
        </div>
    );
};

export default LeaveDetailsGrid;
