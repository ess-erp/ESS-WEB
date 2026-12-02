import { Edit, Power, UserCog } from "lucide-react";
import DataTable from "react-data-table-component";

const UserDataTableComponent = ({ 
    data = [], 
    loading = false, 
    totalRecords = 0,
    page = 1,
    pageSize = 10,
    onEdit,
    onToggleStatus,
    onPageChange,
    onRowsPerPageChange
}) => {
    // Helper function to format full name from backend fields
    const formatFullName = (user) => {
        if (user.fullName) return user.fullName;
        const parts = [user.fname || user.Fname, user.mname || user.Mname, user.lname || user.Lname].filter(Boolean);
        return parts.length > 0 ? parts.join(' ') : user.name || 'N/A';
    };

    // ── DataTable Columns ────────────────────────────────────────────────────
    const columns = [
        {
            name: "Full Name & Email",
            cell: (row) => (
                <div className="py-2">
                    <div className="font-semibold text-gray-900">{formatFullName(row)}</div>
                    <div className="text-sm text-gray-500">{row.email || 'N/A'}</div>
                </div>
            ),
            sortable: true,
            selector: (row) => formatFullName(row),
            grow: 2,
        },
        {
            name: "Username",
            selector: (row) => row.username,
            sortable: true,
            cell: (row) => (
                <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                    {row.username}
                </span>
            ),
            width: "150px",
        },
        {
            name: "Department",
            selector: (row) => row.department?.name || row.departmentName || row.department || "N/A",
            sortable: true,
            width: "150px",
        },
        {
            name: "Role",
            selector: (row) => row.roles,
            sortable: false,
            cell: (row) => {
                const roles = row.roles || [];
                return (
                    <div className="flex flex-wrap gap-1 py-2">
                        {roles.length > 0 ? (
                            roles.map((role, index) => (
                                <span
                                    key={index}
                                    className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full"
                                >
                                    {role.name || role}
                                </span>
                            ))
                        ) : (
                            <span className="text-gray-400 text-sm">No roles</span>
                        )}
                    </div>
                );
            },
            width: "200px",
        },
        {
            name: "Status",
            cell: (row) => {
                // Handle both ActiveStatus (backend) and isActive (frontend) formats
                const activeStatus = row.activeStatus ?? row.ActiveStatus;
                const isActive = row.isActive ?? (activeStatus === true || activeStatus === 1);
                const status = isActive ? "Active" : "Inactive";
                
                return (
                    <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            status === "Active"
                                ? "bg-green-100 text-green-700"
                                : status === "Suspended"
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-gray-100 text-gray-700"
                        }`}
                    >
                        {status}
                    </span>
                );
            },
            sortable: true,
            selector: (row) => {
                const activeStatus = row.activeStatus ?? row.ActiveStatus;
                const isActive = row.isActive ?? (activeStatus === true || activeStatus === 1);
                return isActive ? "Active" : "Inactive";
            },
            width: "120px",
            center: true,
        },
        {
            name: "Actions",
            cell: (row) => {
                const activeStatus = row.activeStatus ?? row.ActiveStatus;
                const isActive = row.isActive ?? (activeStatus === true || activeStatus === 1);
                
                return (
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => onEdit && onEdit(row)}
                            className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition"
                            title="Edit User"
                        >
                            <Edit size={18} />
                        </button>
                        <button
                            onClick={() => onToggleStatus && onToggleStatus(row)}
                            className={`p-2 rounded transition ${
                                isActive
                                    ? "text-yellow-600 hover:text-yellow-800 hover:bg-yellow-50"
                                    : "text-green-600 hover:text-green-800 hover:bg-green-50"
                            }`}
                            title={isActive ? "Suspend User" : "Activate User"}
                        >
                            <Power size={18} />
                        </button>
                    </div>
                );
            },
            ignoreRowClick: true,
            width: "120px",
            center: true,
        },
    ];

    return (
        <DataTable
            columns={columns}
            data={data}
            progressPending={loading}
            pagination
            paginationServer
            paginationTotalRows={totalRecords}
            paginationDefaultPage={page}
            onChangePage={(newPage) => onPageChange && onPageChange(newPage)}
            onChangeRowsPerPage={(newSize, newPage) => {
                onRowsPerPageChange && onRowsPerPageChange(newSize, newPage);
            }}
            highlightOnHover
            responsive
            noDataComponent={
                <div className="py-12 text-center text-gray-500">
                    <UserCog size={48} className="mx-auto mb-3 text-gray-300" />
                    <p className="text-lg font-medium">No users found</p>
                    <p className="text-sm">Try adjusting your search or filters</p>
                </div>
            }
        />
    );
};

export default UserDataTableComponent;
