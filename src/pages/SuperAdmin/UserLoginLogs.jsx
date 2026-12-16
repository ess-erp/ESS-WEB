import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import { Users, UserCheck, Radio, RefreshCw } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import { fetchLoginMonitor } from "../../states/SuperAdminState/Action";

const UserLoginLogs = () => {
    useEffect(() => {
        document.title = "User Login Logs | Super Admin";
    }, []);

    const dispatch = useDispatch();

    // ── Login monitor: total users and who is online (real data; refreshed every 30 seconds) ──
    const { loading: monitorLoading, data: monitor, error: monitorError } =
        useSelector((state) => state.superAdmin?.loginMonitorState || {});
    useEffect(() => {
        dispatch(fetchLoginMonitor());
        const interval = setInterval(() => dispatch(fetchLoginMonitor()), 30000);
        return () => clearInterval(interval);
    }, [dispatch]);
    const onlineUsers = monitor?.onlineUsers || [];
    const minutesAgo = (value) => {
        const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60000);
        return minutes < 1 ? "Just now" : `${minutes} min ago`;
    };
    const onlineColumns = [
        {
            name: "User",
            selector: (row) => row.fullname,
            sortable: true,
            grow: 2,
            cell: (row) => (
                <div className="py-2">
                    <div className="font-semibold text-gray-900">{row.fullname || "—"}</div>
                    <div className="text-sm text-gray-500">{row.email}</div>
                </div>
            ),
        },
        {
            name: "Role",
            grow: 2,
            wrap: true,
            cell: (row) => <span className="text-sm text-gray-900">{row.roles?.length ? row.roles.join(", ") : "—"}</span>,
        },
        {
            name: "IP Address",
            width: "160px",
            cell: (row) => row.ipAddress ? (
                <span className="font-mono text-xs bg-blue-50 text-blue-700 px-2.5 py-1.5 rounded border border-blue-200">{row.ipAddress}</span>
            ) : "—",
        },
        {
            name: "Logged in",
            width: "170px",
            selector: (row) => row.loggedInAt,
            sortable: true,
            cell: (row) => <span className="text-sm text-gray-700">{row.loggedInAt ? new Date(row.loggedInAt).toLocaleString() : "—"}</span>,
        },
        {
            name: "Last active",
            width: "130px",
            selector: (row) => row.lastActive,
            sortable: true,
            cell: (row) => (
                <span className="inline-flex items-center gap-1.5 text-sm text-green-700">
                    <span className="h-2 w-2 rounded-full bg-green-500" /> {minutesAgo(row.lastActive)}
                </span>
            ),
        },
    ];

    const breadcrumbItems = [
        { label: "Super Admin", href: "/super-admin/dashboard" },
        { label: "Login Logs", href: "/super-admin/login-logs" },
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4">
            <div className="mb-6">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-3xl font-bold text-gray-900 mt-2">User Login Logs</h2>
                <p className="text-gray-600 mt-1">Total users and who is online right now</p>
            </div>

            {/* Who is online (real data) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-600 font-medium">Total Users</p>
                            <p className="text-2xl font-bold text-gray-900 mt-1">{monitor?.totalUsers ?? "—"}</p>
                            <p className="text-xs text-gray-500">Registered accounts</p>
                        </div>
                        <div className="p-3 bg-blue-100 rounded-lg"><Users className="text-blue-600" size={24} /></div>
                    </div>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-600 font-medium">Active Accounts</p>
                            <p className="text-2xl font-bold text-gray-900 mt-1">{monitor?.activeUsers ?? "—"}</p>
                            <p className="text-xs text-gray-500">Currently enabled</p>
                        </div>
                        <div className="p-3 bg-purple-100 rounded-lg"><UserCheck className="text-purple-600" size={24} /></div>
                    </div>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-600 font-medium">Currently Online</p>
                            <p className="text-2xl font-bold text-green-600 mt-1">{monitor?.onlineCount ?? "—"}</p>
                            <p className="text-xs text-gray-500">Active in the last {monitor?.onlineWindowMinutes ?? 5} minutes</p>
                        </div>
                        <div className="p-3 bg-green-100 rounded-lg"><Radio className="text-green-600" size={24} /></div>
                    </div>
                </div>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
                <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-900">Users Online Now</h3>
                    <button
                        type="button"
                        onClick={() => dispatch(fetchLoginMonitor())}
                        disabled={monitorLoading}
                        className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-semibold text-blue-700 border border-blue-600 rounded-lg hover:bg-blue-50 disabled:opacity-60"
                    >
                        <RefreshCw size={16} className={monitorLoading ? "animate-spin" : ""} /> Refresh
                    </button>
                </div>
                {monitorError && <p className="px-4 pt-3 text-sm text-red-600">{monitorError}</p>}
                <DataTable
                    columns={onlineColumns}
                    data={onlineUsers}
                    progressPending={monitorLoading && !monitor}
                    pagination
                    paginationPerPage={10}
                    highlightOnHover
                    responsive
                    noDataComponent={<div className="py-6 text-sm text-gray-500">No users online right now.</div>}
                    customStyles={{
                        headRow: { style: { backgroundColor: "#027407", color: "#ffffff", fontWeight: "bold", fontSize: "14px" } },
                        headCells: { style: { color: "#ffffff" } },
                    }}
                />
            </div>
        </div>
    );
};

export default UserLoginLogs;
