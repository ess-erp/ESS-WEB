import { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Search, Plus, UserCog, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import { USER_STATUS, isUserActive } from "../../utils/userStatusUtils";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import OutlineBlueBtn from "../../components/ButtonsComponents/OutlineBlueBtn";
import UserDataTableComponent from "../../components/SuperAdminComponents/UserDataTableComponent";
import UserFormModalComponent from "../../components/SuperAdminComponents/UserFormModalComponent";
import {
    fetchUsers,
    fetchUserById,
    createUser,
    updateUser,
    toggleUserStatus,
    fetchRoles,
    fetchDepartments,
    fetchEmployeesForAccounts,
} from "../../states/SuperAdminState/Action";

const UserMaintenance = () => {
    const dispatch = useDispatch();

    // ── Redux state ──────────────────────────────────────────────────────────
    const {
        usersState = { loading: false, data: [], error: "", totalRecords: 0 },
        userDetailState = { loading: false, data: null, error: "" },
        createUserState = { loading: false, data: null, error: "" },
        updateUserState = { loading: false, data: null, error: "" },
        toggleStatusState = { loading: false, data: null, error: "" },
        rolesState = { loading: false, data: [], error: "" },
        departmentsState = { loading: false, data: [], error: "" },
    } = useSelector((state) => state.superAdmin || {});

    useEffect(() => {
        document.title = "User Maintenance | Super Admin";
    }, []);

    // ── Pagination / search local state ──────────────────────────────────────
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [searchQuery, setSearchQuery] = useState("");
    const [filterDepartment, setFilterDepartment] = useState("");
    const [filterRole, setFilterRole] = useState("");
    const [filterStatus, setFilterStatus] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [employees, setEmployees] = useState([]);
    const [employeesLoading, setEmployeesLoading] = useState(false);

    // Success / warning / error message modal (replaces alert())
    const [statusModal, setStatusModal] = useState({ isOpen: false, type: "success", title: "", message: "" });

    // Form state - match backend DTO fields
    const [formData, setFormData] = useState({
        fname: "",
        mname: "",
        lname: "",
        email: "",
        password: "",
        campusId: null,
        roles: [],
        activeStatus: 1,
    });

    // ── Fetch roles and departments on mount ─────────────────────────────────
    useEffect(() => {
        dispatch(fetchRoles());
        dispatch(fetchDepartments());
    }, [dispatch]);

    // ── Fetch users on pagination / search change ────────────────────────────
    const fetchData = useCallback(() => {
        dispatch(fetchUsers(page, pageSize, searchQuery, filterDepartment, filterRole, filterStatus));
    }, [page, pageSize, searchQuery, filterDepartment, filterRole, filterStatus, dispatch]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // ── Extract display data ─────────────────────────────────────────────────
    // The reducer extracts `users` and `totalRecords` from SuperAdminUserListDto
    const displayData = Array.isArray(usersState.data) ? usersState.data : [];
    const totalRecords = usersState.totalRecords ?? 0;

    // Extract and normalize roles data (handle backend field names)
    const rolesRaw = Array.isArray(rolesState.data?.data)
        ? rolesState.data.data
        : Array.isArray(rolesState.data)
        ? rolesState.data
        : [];

    const roles = rolesRaw.map(role => ({
        id: role.userRoleId || role.UserRoleId || role.id,
        name: role.userRoleName || role.UserRoleName || role.name,
        code: role.userRole || role.UserRole,
        activeStatus: role.activeStatus || role.ActiveStatus,
        userCount: role.userCount || role.UserCount || 0
    }));

    const departmentsRaw = Array.isArray(departmentsState.data?.data)
        ? departmentsState.data.data
        : Array.isArray(departmentsState.data)
        ? departmentsState.data
        : [];

    // Campuses; the backend's `department` filter is a CampusId
    const departments = departmentsRaw.map(dept => ({
        id: dept.id ?? dept.campusId ?? dept.CampusId,
        name: dept.name ?? dept.campusName ?? dept.CampusName,
    }));

    // ── Handlers ─────────────────────────────────────────────────────────────
    // Normalize roles from the API ({ userRoleId, userRoleName }) to the modal's { id, name } shape
    const normalizeRoles = (list = []) =>
        list
            .map((r) => ({
                id: r.id ?? r.userRoleId ?? r.UserRoleId,
                name: r.name ?? r.userRoleName ?? r.UserRoleName,
                isPrimaryRole: Boolean(r.isPrimaryRole ?? r.IsPrimaryRole),
            }))
            .filter((r) => r.id != null);

    // Build the edit form from the user details, falling back to the table row
    const buildFormData = (details = {}, row = {}) => {
        const pick = (...keys) => {
            for (const source of [details, row]) {
                for (const key of keys) {
                    if (source?.[key] !== undefined && source[key] !== null && source[key] !== "") {
                        return source[key];
                    }
                }
            }
            return undefined;
        };

        const detailRoles = details.roles || details.Roles;
        const rowRoles = row.roles || row.Roles;

        return {
            fname: pick("fname", "Fname") || "",
            mname: pick("mname", "Mname") || "",
            lname: pick("lname", "Lname") || "",
            email: pick("email", "Email") || "",
            password: "",
            campusId: pick("campusId", "CampusId") ?? null,
            employeeId: pick("employeeId", "EmployeeId") ?? null,
            employeeName: pick("employeeName", "EmployeeName") || "",
            roles: normalizeRoles(detailRoles?.length ? detailRoles : rowRoles || []),
            activeStatus: pick("activeStatus", "ActiveStatus") ?? 1,
        };
    };

    const handleOpenModal = async (user = null) => {
        if (user) {
            setEditingUser(user);

            // Fetch full user details; fall back to the table row if the request fails
            const userId = user.userId || user.id;
            let details = {};
            if (userId) {
                const result = await dispatch(fetchUserById(userId));
                if (result.ok && result.data) {
                    details = result.data;
                }
            }
            setFormData(buildFormData(details, user));
        } else {
            setEditingUser(null);
            setFormData({
                fname: "",
                mname: "",
                lname: "",
                email: "",
                password: "",
                campusId: null,
                employeeId: null,
                employeeName: "",
                roles: [],
                activeStatus: 1,
            });
        }
        setIsModalOpen(true);
        // Fresh employee list each time, so "has an account" is current
        setEmployeesLoading(true);
        fetchEmployeesForAccounts().then((res) => {
            setEmployees(res.data || []);
            setEmployeesLoading(false);
        });
    };

    const showStatus = (type, title, message) => {
        setStatusModal({ isOpen: true, type, title, message });
    };

    const handleSaveUser = async () => {
        // Validation
        if (!formData.fname || !formData.lname || !formData.email) {
            showStatus("warning", "Missing Information", "Please fill in all required fields (First Name, Last Name, Email).");
            return;
        }

        if (!editingUser && !formData.password) {
            showStatus("warning", "Missing Information", "Password is required for new users.");
            return;
        }

        if (!editingUser && formData.password.length < 6) {
            showStatus("warning", "Weak Password", "Password must be at least 6 characters.");
            return;
        }

        if (!formData.campusId) {
            showStatus("warning", "Missing Information", "Please select a campus.");
            return;
        }

        if (!formData.roles || formData.roles.length === 0) {
            showStatus("warning", "Missing Information", "Please assign at least one role.");
            return;
        }

        const roleIds = formData.roles.map(r => r.id ?? r.userRoleId);
        const currentUser = JSON.parse(localStorage.getItem("userData") || "null");

        // Keep the existing primary role if it's still selected; otherwise the first selected role
        const primaryRole = formData.roles.find(r => r.isPrimaryRole);
        const primaryRoleId = primaryRole ? (primaryRole.id ?? primaryRole.userRoleId) : roleIds[0];

        let result;
        if (editingUser) {
            const userId = editingUser.userId || editingUser.id;

            // Matches UpdateSuperAdminUserRolesDto (UserId, UserRoleIds, PrimaryRoleId, UpdatedByUserId).
            // Name, email, campus and status are sent too, but UpdateUserRoles doesn't save them yet.
            const payload = {
                userId,
                userRoleIds: roleIds,
                primaryRoleId,
                updatedByUserId: currentUser?.UserId ?? null,
                fname: formData.fname,
                mname: formData.mname || "",
                lname: formData.lname,
                email: formData.email,
                campusId: formData.campusId,
                employeeId: formData.employeeId ?? null,
                activeStatus: formData.activeStatus ?? 1,
            };
            result = await dispatch(updateUser(userId, payload));
        } else {
            // Matches CreateSuperAdminUserDto (Fname, Mname, Lname, Email, Password, CampusId,
            // UserRoleIds, PrimaryRoleId, CreatedByUserId). The backend always saves new users as active.
            const payload = {
                fname: formData.fname,
                mname: formData.mname || "",
                lname: formData.lname,
                email: formData.email,
                password: formData.password,
                campusId: formData.campusId,
                employeeId: formData.employeeId ?? null,
                userRoleIds: roleIds,
                primaryRoleId,
                createdByUserId: currentUser?.UserId ?? null,
            };
            result = await dispatch(createUser(payload));
        }

        // CreateUser returns 200 with this message for a duplicate email, so treat it as a warning
        if (result.ok && /already exists/i.test(result.message || "")) {
            showStatus("warning", "Email Already Used", result.message);
            return;
        }

        if (result.ok) {
            setIsModalOpen(false);
            setEditingUser(null);
            showStatus("success", "Success", result.message || `User ${editingUser ? "updated" : "created"} successfully.`);
            fetchData();
        } else {
            showStatus("error", "Failed", result.error || `Failed to ${editingUser ? "update" : "create"} user.`);
        }
    };

    const handleToggleStatus = async (user) => {
        const isActive = isUserActive(user);
        const newStatus = isActive ? "Inactive" : "Active";
        
        if (window.confirm(`Are you sure you want to ${newStatus === "Active" ? "activate" : "suspend"} this user?`)) {
            const userId = user.userId || user.id;
            const result = await dispatch(toggleUserStatus(userId));
            if (result.ok) {
                showStatus("success", "Success", result.message || `User ${newStatus === "Active" ? "activated" : "suspended"} successfully.`);
                fetchData();
            } else {
                showStatus("error", "Failed", result.error || "Failed to update user status.");
            }
        }
    };

    const handlePageChange = (newPage) => {
        setPage(newPage);
    };

    const handleRowsPerPageChange = (newSize, newPage) => {
        setPageSize(newSize);
        setPage(newPage);
    };

    const breadcrumbItems = [
        { label: "Super Admin", href: "/super-admin/dashboard" },
        { label: "User Maintenance", href: "/super-admin/user-maintenance" },
    ];

    // Filter options with "All" prefix
    const departmentOptions = [
        { id: "", name: "All Campuses" },
        ...departments,
    ];

    const roleOptions = [
        { id: "", name: "All Roles" },
        ...roles,
    ];

    const statusOptions = [
        { value: "", label: "All Status" },
        { value: USER_STATUS.ACTIVE, label: "Active" },
        { value: USER_STATUS.INACTIVE, label: "Inactive" },
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4">
            <div className="mb-6">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-3xl font-bold text-gray-900 mt-2">User Maintenance</h2>
                <p className="text-gray-600 mt-1">Manage system users, roles, and access permissions</p>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                {/* Header & Filters */}
                <div className="p-6 border-b border-gray-200">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <UserCog size={28} className="text-blue-600" />
                            <h3 className="text-xl font-bold text-gray-900">User Directory</h3>
                        </div>
                        <OutlineBlueBtn
                            label="Create New User"
                            icon={<Plus size={18} />}
                            onClick={() => handleOpenModal()}
                        />
                    </div>

                    {/* Search & Filters */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="text"
                                placeholder="Search users..."
                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                value={searchQuery}
                                onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                            />
                        </div>

                        <select
                            className="px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            value={filterDepartment}
                            onChange={(e) => { setFilterDepartment(e.target.value); setPage(1); }}
                        >
                            {departmentOptions.map((dept) => (
                                <option key={dept.id} value={dept.id}>
                                    {dept.name}
                                </option>
                            ))}
                        </select>

                        <select
                            className="px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            value={filterRole}
                            onChange={(e) => { setFilterRole(e.target.value); setPage(1); }}
                        >
                            {roleOptions.map((role) => (
                                <option key={role.id} value={role.id}>
                                    {role.name}
                                </option>
                            ))}
                        </select>

                        <select
                            className="px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            value={filterStatus}
                            onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
                        >
                            {statusOptions.map((status) => (
                                <option key={status.value} value={status.value}>
                                    {status.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Data Table */}
                <UserDataTableComponent
                    data={displayData}
                    loading={usersState.loading}
                    totalRecords={totalRecords}
                    page={page}
                    pageSize={pageSize}
                    onEdit={handleOpenModal}
                    onToggleStatus={handleToggleStatus}
                    onPageChange={handlePageChange}
                    onRowsPerPageChange={handleRowsPerPageChange}
                />
            </div>

            {/* Create/Edit User Modal */}
            <UserFormModalComponent
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setEditingUser(null);
                }}
                onSave={handleSaveUser}
                editingUser={editingUser}
                formData={formData}
                setFormData={setFormData}
                departments={departments}
                roles={roles}
                employees={employees}
                employeesLoading={employeesLoading}
                loading={createUserState.loading || updateUserState.loading}
            />

            {/* Success / Warning / Error Modal */}
            <ModalComponent
                isOpen={statusModal.isOpen}
                onClose={() => setStatusModal((prev) => ({ ...prev, isOpen: false }))}
                title={
                    <span
                        className={
                            statusModal.type === "success"
                                ? "text-green-700"
                                : statusModal.type === "warning"
                                ? "text-yellow-600"
                                : "text-red-600"
                        }
                    >
                        {statusModal.title}
                    </span>
                }
                body={
                    <div className="flex flex-col items-center gap-3">
                        {statusModal.type === "success" && <CheckCircle2 className="w-12 h-12 text-green-600" />}
                        {statusModal.type === "warning" && <AlertTriangle className="w-12 h-12 text-yellow-500" />}
                        {statusModal.type === "error" && <XCircle className="w-12 h-12 text-red-600" />}
                        <p className="text-gray-700">{statusModal.message}</p>
                    </div>
                }
                buttons={[
                    {
                        label: "OK",
                        type: statusModal.type === "success" ? "green" : statusModal.type === "warning" ? "yellow" : "red",
                    },
                ]}
            />
        </div>
    );
};

export default UserMaintenance;
