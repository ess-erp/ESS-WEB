import { Edit, Power, UserCog, Star } from "lucide-react";
import DataTable from "react-data-table-component";
import { isUserActive } from "../../utils/userStatusUtils";

// Columns follow SuperAdminUserDto from GET /super-admin/users:
// userId, fname, mname, lname, email, campusId, campusName, dateCreated, dateUpdated,
// activeStatus, roles [{ userRoleId, userRole, userRoleName, isPrimaryRole }], roleIds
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
    const formatFullName = (user) => {
        const parts = [user.fname || user.Fname, user.mname || user.Mname, user.lname || user.Lname].filter(Boolean);
        return parts.length > 0 ? parts.join(' ') : 'N/A';
    };

    const getRoles = (user) => user.roles || user.Roles || [];

    const formatDate = (value) => {
        if (!value) return "—";
        const date = new Date(value);
        return isNaN(date) ? "—" : date.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
    };

    // ── DataTable Columns ────────────────────────────────────────────────────
    const columns = [
        {
            name: "Full Name & Email",
            cell: (row) => (
                <div className="py-2">
                    <div className="font-semibold text-gray-900">{formatFullName(row)}</div>
                    <div className="text-sm text-gray-500">{row.email || row.Email || 'N/A'}</div>
                </div>
            ),
            sortable: true,
            selector: (row) => formatFullName(row),
            grow: 2,
        },
        {
            name: "Campus",
            selector: (row) => row.campusName || row.CampusName || "N/A",
            sortable: true,
            width: "160px",
        },
        {
            name: "Roles",
            sortable: false,
            cell: (row) => {
                const roles = getRoles(row);
                return (
                    <div className="flex flex-wrap gap-1 py-2">
                        {roles.length > 0 ? (
                            roles.map((role) => {
                                const isPrimary = role.isPrimaryRole ?? role.IsPrimaryRole;
                                return (
                                    <span
                                        key={role.userRoleId ?? role.UserRoleId}
                                        title={isPrimary ? "Primary role" : undefined}
                                        className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-full ${
                                            isPrimary ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"
                                        }`}
                                    >
                                        {isPrimary && <Star size={10} className="fill-current" />}
                                        {role.userRoleName || role.UserRoleName || role.userRole || role.UserRole}
                                    </span>
                                );
                            })
                        ) : (
                            <span className="text-gray-400 text-sm">No roles</span>
                        )}
                    </div>
                );
            },
            grow: 2,
        },
        {
            name: "Date Created",
            selector: (row) => row.dateCreated || row.DateCreated || "",
            cell: (row) => formatDate(row.dateCreated || row.DateCreated),
            sortable: true,
            width: "140px",
        },
        {
            name: "Status",
            cell: (row) => {
                const isActive = isUserActive(row);
                return (
                    <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"
                        }`}
                    >
                        {isActive ? "Active" : "Inactive"}
                    </span>
                );
            },
            sortable: true,
            selector: (row) => (isUserActive(row) ? "Active" : "Inactive"),
            width: "120px",
            center: true,
        },
        {
            name: "Actions",
            cell: (row) => {
                const isActive = isUserActive(row);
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
            keyField="userId"
            progressPending={loading}
            pagination
            paginationServer
            paginationTotalRows={totalRecords ?? 0}
            paginationDefaultPage={page}
            paginationPerPage={pageSize}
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
