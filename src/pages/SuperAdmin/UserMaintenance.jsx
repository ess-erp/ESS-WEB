import { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Search, Plus, UserCog } from "lucide-react";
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
    const displayData = Array.isArray(usersState.data?.data)
        ? usersState.data.data
        : Array.isArray(usersState.data)
        ? usersState.data
        : [];

    const totalRecords = usersState.totalRecords || usersState.data?.totalCount || 0;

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

    const departments = Array.isArray(departmentsState.data?.data)
        ? departmentsState.data.data
        : Array.isArray(departmentsState.data)
        ? departmentsState.data
        : [];

    // ── Handlers ─────────────────────────────────────────────────────────────
    const handleOpenModal = async (user = null) => {
        if (user) {
            setEditingUser(user);
            
            // Fetch full user details if only basic info available
            if (user.userId || user.id) {
                const userId = user.userId || user.id;
                const result = await dispatch(fetchUserById(userId));
                if (result.ok && result.data) {
                    const userData = result.data;
                    setFormData({
                        fname: userData.fname || userData.Fname || "",
                        mname: userData.mname || userData.Mname || "",
                        lname: userData.lname || userData.Lname || "",
                        email: userData.email || "",
                        password: "",
                        campusId: userData.campusId || userData.CampusId || null,
                        roles: userData.roles || [],
                        activeStatus: userData.activeStatus ?? userData.ActiveStatus ?? 1,
                    });
                }
            } else {
                setFormData({
                    fname: user.fname || user.Fname || "",
                    mname: user.mname || user.Mname || "",
                    lname: user.lname || user.Lname || "",
                    email: user.email || "",
                    password: "",
                    campusId: user.campusId || user.CampusId || null,
                    roles: user.roles || [],
                    activeStatus: user.activeStatus ?? user.ActiveStatus ?? 1,
                });
            }
        } else {
            setEditingUser(null);
            setFormData({
                fname: "",
                mname: "",
                lname: "",
                email: "",
                password: "",
                campusId: null,
                roles: [],
                activeStatus: 1,
            });
        }
        setIsModalOpen(true);
    };

    const handleSaveUser = async () => {
        // Validation
        if (!formData.fname || !formData.lname || !formData.email) {
            alert("Please fill in all required fields (First Name, Last Name, Email)");
            return;
        }

        if (!editingUser && !formData.password) {
            alert("Password is required for new users");
            return;
        }

        if (!formData.campusId) {
            alert("Please select a campus");
            return;
        }

        if (!formData.roles || formData.roles.length === 0) {
            alert("Please assign at least one role");
            return;
        }

        // Prepare payload matching backend DTO
        const payload = {
            fname: formData.fname,
            mname: formData.mname || "",
            lname: formData.lname,
            email: formData.email,
            campusId: formData.campusId,
            roleIds: formData.roles.map(r => r.id || r.userRoleId),
            activeStatus: formData.activeStatus || 1,
        };

        if (!editingUser) {
            payload.password = formData.password;
        }

        let result;
        if (editingUser) {
            const userId = editingUser.userId || editingUser.id;
            result = await dispatch(updateUser(userId, payload));
        } else {
            result = await dispatch(createUser(payload));
        }

        if (result.ok) {
            alert(result.message || `User ${editingUser ? "updated" : "created"} successfully`);
            setIsModalOpen(false);
            setEditingUser(null);
            fetchData();
        } else {
            alert(result.error || `Failed to ${editingUser ? "update" : "create"} user`);
        }
    };

    const handleToggleStatus = async (user) => {
        const activeStatus = user.activeStatus ?? user.ActiveStatus;
        const isActive = activeStatus === true || activeStatus === 1;
        const newStatus = isActive ? "Inactive" : "Active";
        
        if (window.confirm(`Are you sure you want to ${newStatus === "Active" ? "activate" : "suspend"} this user?`)) {
            const userId = user.userId || user.id;
            const result = await dispatch(toggleUserStatus(userId));
            if (result.ok) {
                alert(result.message || `User ${newStatus === "Active" ? "activated" : "suspended"} successfully`);
                fetchData();
            } else {
                alert(result.error || "Failed to update user status");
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
        { id: "", name: "All Departments" },
        ...departments,
    ];

    const roleOptions = [
        { id: "", name: "All Roles" },
        ...roles,
    ];

    const statusOptions = [
        { value: "", label: "All Status" },
        { value: "Active", label: "Active" },
        { value: "Inactive", label: "Inactive" },
        { value: "Suspended", label: "Suspended" },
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
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>

                        <select
                            className="px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            value={filterDepartment}
                            onChange={(e) => setFilterDepartment(e.target.value)}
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
                            onChange={(e) => setFilterRole(e.target.value)}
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
                            onChange={(e) => setFilterStatus(e.target.value)}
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
                loading={createUserState.loading || updateUserState.loading}
            />
        </div>
    );
};

export default UserMaintenance;
