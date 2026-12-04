import { X } from "lucide-react";
import ModalComponent from "../ButtonsComponents/ModalComponent";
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
    loading = false,
}) => {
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
                            value={formData.email || ""}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        />
                    </div>

                    {!editingUser && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Password <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="password"
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="Enter password"
                                value={formData.password || ""}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            />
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
