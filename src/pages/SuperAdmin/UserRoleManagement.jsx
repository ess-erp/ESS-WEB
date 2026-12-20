import { useCallback, useEffect, useState } from "react";
import DataTable from "react-data-table-component";
import { AlertTriangle, CheckCircle2, Lock, Pencil, Plus, Power, RefreshCw, Search, ShieldCheck, Users } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import { fetchRolesForAdmin, createRole, updateRole, setRoleStatus } from "../../states/SuperAdminState/Action";

const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent disabled:bg-gray-100 disabled:text-gray-500";
const labelCls = "block text-xs font-semibold text-gray-700 mb-1";
const day = (d) => (d ? new Date(d).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : "—");
const Badge = ({ cls, children }) => <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>{children}</span>;
// Same rule as the API: lowercase letters, numbers and single hyphens
const toRoleCode = (v) => v.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-+/, "");

const tableStyles = {
    headRow: { style: { backgroundColor: "#059669", color: "#fff", fontSize: "11px", fontWeight: 700, textTransform: "uppercase", minHeight: "46px" } },
    headCells: { style: { paddingLeft: "16px", paddingRight: "16px" } },
    rows: { style: { minHeight: "52px", "&:hover": { backgroundColor: "#f0fdf4" } } },
    cells: { style: { paddingLeft: "16px", paddingRight: "16px", fontSize: "13px" } },
};

// Super Admin: the list of user roles (UserRoleTable). Assigning roles to people stays in User Maintenance.
const UserRoleManagement = () => {
    const [tab, setTab] = useState("active");
    const [rows, setRows] = useState([]);
    const [total, setTotal] = useState(0);
    const [counts, setCounts] = useState({ active: 0, inactive: 0 });
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState(null);         // role being created / edited
    const [toggle, setToggle] = useState(null);     // role to deactivate / reactivate
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState(null);

    useEffect(() => { document.title = "User Roles | Super Admin"; }, []);

    const load = useCallback(async () => {
        setLoading(true);
        const res = await fetchRolesForAdmin({ status: tab, search: query, page, pageSize });
        setLoading(false);
        if (!res.ok) { setNotice({ type: "warning", title: "Unable to load", message: res.message }); return; }
        setRows(res.data?.roles || []);
        setTotal(res.data?.totalRecords || 0);
        setCounts({ active: res.data?.activeCount || 0, inactive: res.data?.inactiveCount || 0 });
    }, [tab, query, page, pageSize]);
    useEffect(() => { load(); }, [load]);

    const doToggle = async () => {
        const role = toggle;
        setToggle(null);
        if (busy) return;
        setBusy(true);
        const res = await setRoleStatus(role.userRoleId, role.status !== "Active");
        setBusy(false);
        setNotice(res.ok ? { type: "success", title: "Role updated", message: res.message } : { type: "warning", title: "Unable to update", message: res.message });
        if (res.ok) load();
    };

    const columns = [
        { name: "ID", selector: (r) => r.userRoleId, sortable: true, width: "80px" },
        {
            name: "Role", selector: (r) => r.userRoleName, sortable: true, grow: 2, wrap: true,
            cell: (r) => (
                <div className="py-1">
                    <p className="font-semibold text-gray-900 flex items-center gap-1">{r.userRoleName}{r.isSystem && <Lock size={12} className="text-gray-400" />}</p>
                    <p className="text-xs text-gray-500 font-mono">{r.userRole}</p>
                </div>
            ),
        },
        { name: "Remarks", selector: (r) => r.remarks || "", grow: 2, wrap: true, cell: (r) => r.remarks || <span className="text-gray-400">—</span> },
        { name: "Users", selector: (r) => r.userCount, sortable: true, width: "100px", center: true, cell: (r) => <span className="flex items-center gap-1"><Users size={14} className="text-gray-400" />{r.userCount}</span> },
        { name: "Type", width: "110px", cell: (r) => (r.isSystem ? <Badge cls="bg-gray-100 text-gray-700">System</Badge> : <Badge cls="bg-blue-100 text-blue-700">Custom</Badge>) },
        { name: "Created", selector: (r) => r.dateCreated, sortable: true, width: "130px", cell: (r) => <span className="text-xs">{day(r.dateCreated)}</span> },
        {
            name: "Actions", width: "120px", right: true,
            cell: (r) => (
                <div className="flex items-center gap-3">
                    <button title="Edit" onClick={() => setForm({ ...r })} className="text-blue-600 hover:text-blue-800"><Pencil size={18} /></button>
                    <button
                        title={r.isSystem ? "System roles cannot be deactivated" : r.status === "Active" ? "Deactivate" : "Reactivate"}
                        disabled={r.isSystem}
                        onClick={() => setToggle(r)}
                        className={`${r.status === "Active" ? "text-red-500 hover:text-red-700" : "text-green-600 hover:text-green-800"} disabled:text-gray-300 disabled:cursor-not-allowed`}
                    ><Power size={18} /></button>
                </div>
            ),
        },
    ];

    return (
        <div className="flex-1 h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4"><Breadcrumb items={[{ label: "Dashboard", href: "/super-admin/dashboard" }, { label: "User Roles", href: "/super-admin/user-roles" }]} /></div>
            <h2 className="text-2xl font-bold text-green-500 text-center mb-4 flex items-center justify-center gap-2"><ShieldCheck /> User Roles</h2>
            <div className="bg-green-50 border border-green-400 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">
                Roles marked <strong>System</strong> are built into the ERP (menus, pages and API permissions use them); you can rename them but not change their code or deactivate them.
                A new role can be assigned in User Maintenance, but it has no screens of its own until the menus and pages are set up for it. Assign roles to people in <strong>User Maintenance</strong>.
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-6">
                <div className="px-4 pt-4 flex flex-wrap items-center gap-2 border-b border-gray-200">
                    {[["active", "Active", counts.active], ["inactive", "Inactive", counts.inactive]].map(([v, label, n]) => (
                        <button key={v} onClick={() => { setTab(v); setPage(1); }}
                            className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px ${tab === v ? "border-green-600 text-green-700" : "border-transparent text-gray-500 hover:text-gray-700"}`}>
                            {label} <span className="ml-1 text-xs bg-gray-100 text-gray-600 rounded-full px-2 py-0.5">{n}</span>
                        </button>
                    ))}
                    <div className="ml-auto flex items-center gap-2 pb-2">
                        <div className="relative w-64"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
                            <input className={`${inputCls} pl-9 py-1.5`} placeholder="Search role, code or remarks" value={search} onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); setQuery(search.trim()); } }} /></div>
                        <button onClick={load} className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></button>
                        <button onClick={() => setForm({ userRole: "", userRoleName: "", remarks: "" })}
                            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700"><Plus size={16} /> Add Role</button>
                    </div>
                </div>
                <DataTable
                    columns={columns}
                    data={rows}
                    customStyles={tableStyles}
                    progressPending={loading}
                    progressComponent={<div className="py-10 flex items-center gap-2 text-gray-500"><RefreshCw className="animate-spin text-green-600" size={20} /> Loading roles...</div>}
                    noDataComponent={<div className="py-10 text-center text-gray-400">{tab === "inactive" ? "No inactive roles" : "No roles found"}</div>}
                    pagination
                    paginationServer
                    paginationTotalRows={total}
                    paginationPerPage={pageSize}
                    paginationDefaultPage={page}
                    paginationRowsPerPageOptions={[10, 25, 50, 100]}
                    onChangePage={setPage}
                    onChangeRowsPerPage={(n) => { setPageSize(n); setPage(1); }}
                />
            </div>

            {form && (
                <RoleFormModal
                    role={form} busy={busy}
                    onClose={() => setForm(null)}
                    onSave={async (body) => {
                        if (busy) return null;
                        setBusy(true);
                        const res = form.userRoleId ? await updateRole(form.userRoleId, body) : await createRole(body);
                        setBusy(false);
                        if (!res.ok) return res.message;
                        setForm(null);
                        setNotice({ type: "success", title: form.userRoleId ? "Role updated" : "Role created", message: res.message });
                        load();
                        return null;
                    }}
                />
            )}

            <ModalComponent
                isOpen={!!toggle} onClose={() => setToggle(null)}
                title={toggle?.status === "Active" ? "Deactivate this role?" : "Reactivate this role?"}
                body={<div className="flex flex-col items-center gap-3"><AlertTriangle size={44} className="text-yellow-500" />
                    <p className="text-sm text-gray-700">{toggle?.status === "Active"
                        ? `"${toggle?.userRoleName}" will no longer appear in the role list of User Maintenance.`
                        : `"${toggle?.userRoleName}" can be assigned to users again.`}</p></div>}
                buttons={[{ label: "Cancel", type: "blue", onClick: () => setToggle(null) },
                    { label: busy ? "Saving..." : toggle?.status === "Active" ? "Deactivate" : "Reactivate", type: toggle?.status === "Active" ? "red" : "green", onClick: doToggle }]}
            />
            <ModalComponent
                isOpen={!!notice} onClose={() => setNotice(null)} title={notice?.title || ""}
                body={<div className="flex flex-col items-center gap-3">
                    {notice?.type === "success" ? <CheckCircle2 size={44} className="text-green-600" /> : <AlertTriangle size={44} className="text-yellow-500" />}
                    <p className="text-sm text-gray-700">{notice?.message}</p></div>}
                buttons={[{ label: "OK", type: notice?.type === "success" ? "green" : "yellow", onClick: () => setNotice(null) }]}
            />
        </div>
    );
};

const RoleFormModal = ({ role, busy, onClose, onSave }) => {
    const isEdit = !!role.userRoleId;
    const [name, setName] = useState(role.userRoleName || "");
    const [code, setCode] = useState(role.userRole || "");
    const [codeTouched, setCodeTouched] = useState(isEdit);
    const [remarks, setRemarks] = useState(role.remarks || "");
    const [error, setError] = useState("");
    const codeLocked = isEdit && (role.isSystem || role.userCount > 0);

    const submit = async () => {
        const c = code.replace(/-+$/, "");
        if (!name.trim()) { setError("Role name is required."); return; }
        if (!c) { setError("Role code is required."); return; }
        const err = await onSave({ userRole: c, userRoleName: name.trim(), remarks: remarks.trim() });
        if (err) setError(err);
    };

    return (
        <ModalComponent
            isOpen onClose={onClose} title={isEdit ? "Edit Role" : "Add Role"} size="w-full max-w-md"
            body={
                <div className="text-left text-sm space-y-3">
                    <div><label className={labelCls}>Role name *</label>
                        <input autoFocus className={inputCls} maxLength={50} value={name} placeholder="e.g. Guidance Counselor"
                            onChange={(e) => { setName(e.target.value); setError(""); if (!codeTouched) setCode(toRoleCode(e.target.value)); }} /></div>
                    <div><label className={labelCls}>Role code *</label>
                        <input className={`${inputCls} font-mono`} maxLength={50} value={code} disabled={codeLocked} placeholder="e.g. guidance-counselor"
                            onChange={(e) => { setCodeTouched(true); setCode(toRoleCode(e.target.value)); setError(""); }} />
                        <p className="text-xs text-gray-500 mt-1">
                            {codeLocked
                                ? role.isSystem ? "System role: the code is used by the app and cannot change." : "Assigned to users: the code cannot change."
                                : "Lowercase letters, numbers and hyphens. The API uses it for permissions."}
                        </p></div>
                    <div><label className={labelCls}>Remarks (optional)</label>
                        <input className={inputCls} maxLength={50} value={remarks} onChange={(e) => setRemarks(e.target.value)} /></div>
                    {error && <p className="text-xs text-red-600">{error}</p>}
                </div>
            }
            buttons={[{ label: "Cancel", type: "red", onClick: onClose }, { label: busy ? "Saving..." : "Save", type: "green", onClick: submit }]}
        />
    );
};

export default UserRoleManagement;
