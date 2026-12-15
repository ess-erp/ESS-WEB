const STYLES = {
    PENDING: "bg-yellow-100 text-yellow-700",
    APPROVED: "bg-green-100 text-green-700",
    REJECTED: "bg-red-100 text-red-700",
    CANCELLED: "bg-gray-200 text-gray-600",
};

const LeaveStatusBadge = ({ status }) => {
    const key = String(status || "").toUpperCase();
    const label = key ? key.charAt(0) + key.slice(1).toLowerCase() : "-";
    return <span className={`px-2 py-0.5 rounded text-xs font-semibold ${STYLES[key] || "bg-gray-100 text-gray-600"}`}>{label}</span>;
};

export default LeaveStatusBadge;
