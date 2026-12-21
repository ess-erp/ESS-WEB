import { useEffect, useState } from "react";
import { Eye, EyeOff, X } from "lucide-react";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import { isUserActive } from "../../utils/userStatusUtils";

const UserFormModalComponent = ({
    isOpen,
    onClose,
    onSave,
    editingUser,
    formData,
    setFormData,
    departments = [],
    roles = [],
    employees = [],          // GET super-admin/employees
    employeesLoading = false,
    loading = false,
}) => {
    const [showPassword, setShowPassword] = useState(false);
    // Hide the password again whenever the form is opened
    useEffect(() => { if (isOpen) setShowPassword(false); }, [isOpen]);
    const editingUserId = editingUser ? (editingUser.userId || editingUser.id) : null;
    // One account per employee: an employee already linked to another account can't be picked
    const employeeOptions = employees.map((e) => {
        const takenByOther = e.linkedUserId != null && e.linkedUserId !== editingUserId;
        return {
            value: e.employeeId,
            label: `${e.fullName || "(no name)"}${e.employeeNumber ? ` — #${e.employeeNumber}` : ""}${takenByOther ? ` (has an account: ${e.linkedUserEmail || "linked"})` : ""}`,
            employee: e,
            disabled: takenByOther,
        };
    });
    const selectedEmployee = formData.employeeId
        ? employeeOptions.find((o) => o.value === formData.employeeId)
            || { value: formData.employeeId, label: formData.employeeName || `Employee #${formData.employeeId}` }
        : null;
    const pickEmployee = (option) => {
        if (!option) {
            setFormData((prev) => ({ ...prev, employeeId: null, employeeName: "" }));
            return;
        }
        const e = option.employee || {};
        // Fill in the names and campus from the employee record when those fields are still empty
        setFormData((prev) => ({
            ...prev,
            employeeId: option.value,
            employeeName: e.fullName || option.label,
            fname: prev.fname || e.fname || "",
            mname: prev.mname || e.mname || "",
            lname: prev.lname || e.lname || "",
            campusId: prev.campusId || e.campusId || null,
        }));
    };
    const handleToggleRole = (roleId, roleName) => {
        setFormData((prev) => {
            const selectedRoles = prev.roles || [];
            const roleExists = selectedRoles.some(r => r.id === roleId);
            
            if (roleExists) {
                return { 
                    ...prev, 
                    roles: selectedRoles.filter(r => r.id !== roleId) 
                };
            } else {
                return { 
                    ...prev, 
                    roles: [...selectedRoles, { id: roleId, name: roleName }] 
                };
            }
        });
    };

    const isRoleSelected = (roleId) => {
        const selectedRoles = formData.roles || [];
        return selectedRoles.some(r => r.id === roleId);
    };

    return (
        <ModalComponent
            isOpen={isOpen}
            onClose={onClose}
            title={editingUser ? "Edit User" : "Create New User"}
            body={
                <div className="space-y-4 mt-4">
                    {/* Employee: saved as UsersTable.EmployeeId */}
                    <div className="text-left">
                        <SearchableSelect
                            label="Employee"
                            options={employeeOptions}
                            value={selectedEmployee}
                            onChange={pickEmployee}
                            placeholder="Search employee by name or employee no. (optional)"
                            isClearable
                            isLoading={employeesLoading}
                            isOptionDisabled={(o) => o.disabled}
                            noOptionsMessage="No employee found"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Links this account to the employee record. Leave empty for accounts that are not employees.
                        </p>
                    </div>

                    {/* First Name */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            First Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Enter first name"
                            value={formData.fname || ""}
                            onChange={(e) => setFormData({ ...formData, fname: e.target.value })}
                        />
                    </div>

                    {/* Middle Name */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Middle Name
                        </label>
                        <input
                            type="text"
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Enter middle name (optional)"
                            value={formData.mname || ""}
                            onChange={(e) => setFormData({ ...formData, mname: e.target.value })}
                        />
                    </div>

                    {/* Last Name */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Last Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Enter last name"
                            value={formData.lname || ""}
                            onChange={(e) => setFormData({ ...formData, lname: e.target.value })}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Email Address <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="email"
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="user@setonedu.ph"
                            autoComplete="off"
                            value={formData.email || ""}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        />
                    </div>

                    {!editingUser && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Password <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    className="w-full px-4 py-2.5 pr-11 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="Enter password"
                                    autoComplete="new-password"
                                    value={formData.password || ""}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    className="absolute inset-y-0 right-0 px-3 flex items-center text-gray-400 hover:text-gray-600"
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    title={showPassword ? "Hide password" : "Show password"}
                                    tabIndex={-1}
                                >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                                Password must be at least 6 characters
                            </p>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Campus <span className="text-red-500">*</span>
                            </label>
                            <select
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                value={formData.campusId || ""}
                                onChange={(e) => setFormData({ ...formData, campusId: parseInt(e.target.value) })}
                            >
                                <option value="">Select Campus</option>
                                {departments.map((dept) => (
                                    <option key={dept.id || dept.campusId} value={dept.id || dept.campusId}>
                                        {dept.name || dept.campusName}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="flex items-center space-x-3 mt-7">
                                <input
                                    type="checkbox"
                                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                                    checked={isUserActive(formData)}
                                    onChange={(e) =>
                                        setFormData({ ...formData, activeStatus: e.target.checked ? 1 : 0 })
                                    }
                                />
                                <span className="text-sm font-medium text-gray-700">Active Status</span>
                            </label>
                            <p className="text-xs text-gray-500 mt-1 ml-8">
                                Active users can log in to the system
                            </p>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Assign Roles <span className="text-red-500">*</span>
                        </label>
                        <div className="border border-gray-300 rounded-lg p-4 max-h-64 overflow-y-auto">
                            {roles.length === 0 ? (
                                <p className="text-gray-500 text-sm">Loading roles...</p>
                            ) : (
                                <div className="space-y-2">
                                    {roles.map((role) => (
                                        <label
                                            key={role.id}
                                            className="flex items-center justify-between p-2 hover:bg-gray-50 rounded cursor-pointer transition"
                                        >
                                            <div className="flex items-center space-x-3">
                                                <input
                                                    type="checkbox"
                                                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                                                    checked={isRoleSelected(role.id)}
                                                    onChange={() => handleToggleRole(role.id, role.name)}
                                                />
                                                <span className="text-sm text-gray-700">{role.name}</span>
                                            </div>
                                            {role.userCount !== undefined && (
                                                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                                                    {role.userCount} {role.userCount === 1 ? 'user' : 'users'}
                                                </span>
                                            )}
                                        </label>
                                    ))}
                                </div>
                            )}
                        </div>
                        {formData.roles && formData.roles.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                                <span className="text-xs font-medium text-gray-600">Selected roles:</span>
                                {formData.roles.map((role, index) => (
                                    <span
                                        key={index}
                                        className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full"
                                    >
                                        {role.name}
                                        <button
                                            type="button"
                                            onClick={() => handleToggleRole(role.id, role.name)}
                                            className="hover:bg-blue-200 rounded-full p-0.5 transition"
                                        >
                                            <X size={12} />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}
                        <p className="text-xs text-gray-500 mt-2">
                            Select one or more roles for this user
                        </p>
                    </div>
                </div>
            }
            size="w-[700px]"
            buttons={[
                {
                    label: loading ? "Saving..." : editingUser ? "Update User" : "Create User",
                    type: "blue",
                    onClick: onSave,
                    closeOnClick: false,
                    disabled: loading,
                },
                {
                    label: "Cancel",
                    type: "red",
                    onClick: onClose,
                    disabled: loading,
                },
            ]}
        />
    );
};

export default UserFormModalComponent;
