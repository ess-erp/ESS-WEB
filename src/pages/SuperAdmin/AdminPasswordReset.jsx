import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import { Search, KeyRound, Copy, Check, RefreshCw } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import { fetchUsers, resetUserPassword } from "../../states/SuperAdminState/Action";

const MIN_LENGTH = 8; // Google Workspace needs at least 8 characters; the API checks it too

// Random password from the browser's secure random generator (no look-alike characters)
const generateRandomPassword = (length = 12) => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%&*";
    const values = new Uint32Array(length);
    window.crypto.getRandomValues(values);
    return Array.from(values, (v) => chars[v % chars.length]).join("");
};

/**
 * Super Admin: resets a user's password. The API changes it in Google Workspace first (school accounts)
 * and then in the ERP, so both stay the same. POST super-admin/users/{userId}/reset-password
 */
const AdminPasswordReset = () => {
    const dispatch = useDispatch();
    useEffect(() => {
        document.title = "Admin Password Reset | Super Admin";
    }, []);

    const { usersState = { loading: false, data: [], totalRecords: 0 }, resetPasswordState = { loading: false } } =
        useSelector((state) => state.superAdmin || {});

    // ── Table: server-side paging and search ──────────────────────────────────
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");

    // wait until typing stops before searching
    useEffect(() => {
        const timer = setTimeout(() => {
            setSearch(searchInput.trim());
            setPage(1);
        }, 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    useEffect(() => {
        dispatch(fetchUsers(page, pageSize, search));
    }, [dispatch, page, pageSize, search]);

    const users = Array.isArray(usersState.data) ? usersState.data : [];

    // ── Reset modal ───────────────────────────────────────────────────────────
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [newPassword, setNewPassword] = useState("");
    const [formError, setFormError] = useState("");
    const [copied, setCopied] = useState(false);
    const [result, setResult] = useState({ open: false, success: true, message: "" });

    const handleOpenModal = (user) => {
        setSelectedUser(user);
        setNewPassword(generateRandomPassword());
        setFormError("");
        setCopied(false);
        setIsModalOpen(true);
    };

    const handleCopyPassword = async () => {
        try {
            await navigator.clipboard.writeText(newPassword);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setFormError("Could not copy the password. Select it and copy it manually.");
        }
    };

    const handleResetPassword = async () => {
        if (resetPasswordState.loading || !selectedUser) return;
        const password = newPassword.trim();
        if (password.length < MIN_LENGTH) {
            setFormError(`Password must be at least ${MIN_LENGTH} characters long.`);
            return;
        }
        setFormError("");
        const res = await dispatch(resetUserPassword(selectedUser.userId, {
            newPassword: password,
            confirmPassword: password,
        }));
        if (res.ok) {
            setIsModalOpen(false);
            setResult({ open: true, success: true, message: res.message || "Password reset." });
        } else {
            // keep the modal open so the admin can fix the password and try again
            setFormError(res.error || "Could not reset the password.");
        }
    };

    // ── DataTable Columns ─────────────────────────────────────────────────────
    const columns = [
        {
            name: "Full Name & Email",
            cell: (row) => (
                <div className="py-2">
                    <div className="font-semibold text-gray-900">{row.fullName || "—"}</div>
                    <div className="text-sm text-gray-500">{row.email || "—"}</div>
                </div>
            ),
            grow: 2,
        },
        {
            name: "Campus",
            selector: (row) => row.campusName || "—",
            width: "170px",
        },
        {
            name: "Role",
            selector: (row) => row.rolesDisplay || "—",
            wrap: true,
            grow: 2,
        },
        {
            name: "Status",
            width: "110px",
            center: true,
            cell: (row) => (
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${row.activeStatus === "Y"
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-600"}`}
                >
                    {row.activeStatus === "Y" ? "Active" : "Inactive"}
                </span>
            ),
        },
        {
            name: "Actions",
            cell: (row) => (
                <button
                    onClick={() => handleOpenModal(row)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2 font-medium"
                >
                    <KeyRound size={16} />
                    Reset Password
                </button>
            ),
            ignoreRowClick: true,
            width: "180px",
            center: true,
        },
    ];

    const breadcrumbItems = [
        { label: "Super Admin", href: "/super-admin/dashboard" },
        { label: "Password Reset", href: "/super-admin/password-reset" },
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4">
            <div className="mb-6">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-3xl font-bold text-gray-900 mt-2">Admin Password Reset</h2>
                <p className="text-gray-600 mt-1">Reset a user's password in the ERP and in Google Workspace</p>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                {/* Header & Search */}
                <div className="p-6 border-b border-gray-200">
                    <div className="flex items-center gap-3 mb-4">
                        <KeyRound size={28} className="text-blue-600" />
                        <h3 className="text-xl font-bold text-gray-900">User Directory</h3>
                    </div>
                    <div className="relative max-w-md">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="Search by name or email..."
                            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                        />
                    </div>
                    {usersState.error && <p className="mt-3 text-sm text-red-600">{usersState.error}</p>}
                </div>

                {/* Data Table */}
                <DataTable
                    columns={columns}
                    data={users}
                    keyField="userId"
                    progressPending={usersState.loading}
                    pagination
                    paginationServer
                    paginationTotalRows={usersState.totalRecords || 0}
                    paginationDefaultPage={page}
                    paginationPerPage={pageSize}
                    onChangePage={setPage}
                    onChangeRowsPerPage={(newSize, newPage) => {
                        setPageSize(newSize);
                        setPage(newPage);
                    }}
                    highlightOnHover
                    responsive
                    noDataComponent={
                        <div className="py-12 text-center text-gray-500">
                            <KeyRound size={48} className="mx-auto mb-3 text-gray-300" />
                            <p className="text-lg font-medium">No users found</p>
                            <p className="text-sm">Try adjusting your search query</p>
                        </div>
                    }
                />
            </div>

            {/* Reset Password Modal */}
            <ModalComponent
                isOpen={isModalOpen}
                onClose={() => { if (!resetPasswordState.loading) setIsModalOpen(false); }}
                title={`Reset Password - ${selectedUser?.fullName || ""}`}
                body={
                    <div className="space-y-5 mt-4 text-left">
                        {/* User Info */}
                        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div>
                                    <span className="text-gray-600">Email:</span>
                                    <span className="ml-2 font-medium">{selectedUser?.email || "—"}</span>
                                </div>
                                <div>
                                    <span className="text-gray-600">Campus:</span>
                                    <span className="ml-2 font-medium">{selectedUser?.campusName || "—"}</span>
                                </div>
                                <div className="col-span-2">
                                    <span className="text-gray-600">Role:</span>
                                    <span className="ml-2 font-medium">{selectedUser?.rolesDisplay || "—"}</span>
                                </div>
                            </div>
                        </div>

                        {/* Password Input */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                New Password <span className="text-red-500">*</span>
                            </label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    autoComplete="off"
                                    maxLength={100}
                                    className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                                    placeholder="Enter new password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                />
                                <button
                                    type="button"
                                    onClick={handleCopyPassword}
                                    className={`px-4 py-2.5 rounded-lg font-medium transition flex items-center gap-2 ${copied
                                        ? "bg-green-100 text-green-700"
                                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
                                    title="Copy password"
                                >
                                    {copied ? <Check size={18} /> : <Copy size={18} />}
                                    {copied ? "Copied!" : "Copy"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setNewPassword(generateRandomPassword())}
                                    className="px-4 py-2.5 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition flex items-center gap-2 font-medium"
                                    title="Generate random password"
                                >
                                    <RefreshCw size={18} />
                                    Generate
                                </button>
                            </div>
                            <p className="text-xs text-gray-500 mt-2">
                                At least {MIN_LENGTH} characters. Click "Generate" for a secure random password.
                            </p>
                            {formError && <p className="text-sm text-red-600 mt-2">{formError}</p>}
                        </div>

                        {/* Notice */}
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
                            <p className="font-medium mb-1">Important</p>
                            <p>
                                For school accounts the password also changes in Google Workspace (Gmail, Drive, Classroom).
                                Give the new password to the user privately.
                            </p>
                        </div>
                    </div>
                }
                size="w-[700px]"
                buttons={[
                    {
                        label: resetPasswordState.loading ? "Resetting..." : "Reset Password",
                        type: "blue",
                        onClick: handleResetPassword,
                        closeOnClick: false,
                    },
                    {
                        label: "Cancel",
                        type: "red",
                        onClick: () => { if (!resetPasswordState.loading) setIsModalOpen(false); },
                        closeOnClick: false,
                    },
                ]}
            />

            {/* Result */}
            <ModalComponent
                isOpen={result.open}
                onClose={() => setResult((r) => ({ ...r, open: false }))}
                title={<span className="font-bold text-lg text-green-700">Success</span>}
                body={result.message}
                buttons={[{ label: "OK", type: "green", onClick: () => setResult((r) => ({ ...r, open: false })), closeOnClick: false }]}
            />
        </div>
    );
};

export default AdminPasswordReset;
