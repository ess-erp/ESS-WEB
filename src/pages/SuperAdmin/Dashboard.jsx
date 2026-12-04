import { useEffect } from "react";
import {
    Users,
    Shield,
    TrendingUp,
    Activity
} from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import AnnouncementDashboardWidget from "../../components/SharedComponents/AnnouncementDashboardWidget";

const Dashboard = () => {
    useEffect(() => {
        document.title = "Dashboard | Super Admin";
    }, []);

    // ── Mock Statistics ──────────────────────────────────────────────────────
    const stats = {
        totalUsers: 156,
        activeUsers: 142,
        loginToday: 89,
        failedLogins: 7,
    };

    const breadcrumbItems = [
        { label: "Super Admin", href: "/super-admin/dashboard" },
        { label: "Dashboard", href: "/super-admin/dashboard" },
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4">
            <div className="mb-6">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-3xl font-bold text-gray-900 mt-2">Super Admin Dashboard</h2>
                <p className="text-gray-600 mt-1">System overview and announcements</p>
            </div>

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5 hover:shadow-md transition">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-600 font-medium">Total Users</p>
                            <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalUsers}</p>
                            <p className="text-xs text-gray-500 mt-1">Registered accounts</p>
                        </div>
                        <div className="p-3 bg-blue-100 rounded-xl">
                            <Users className="text-blue-600" size={28} />
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5 hover:shadow-md transition">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-600 font-medium">Active Users</p>
                            <p className="text-3xl font-bold text-green-600 mt-1">{stats.activeUsers}</p>
                            <p className="text-xs text-gray-500 mt-1">Currently enabled</p>
                        </div>
                        <div className="p-3 bg-green-100 rounded-xl">
                            <Activity className="text-green-600" size={28} />
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5 hover:shadow-md transition">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-600 font-medium">Logins Today</p>
                            <p className="text-3xl font-bold text-purple-600 mt-1">{stats.loginToday}</p>
                            <p className="text-xs text-gray-500 mt-1">Successful sessions</p>
                        </div>
                        <div className="p-3 bg-purple-100 rounded-xl">
                            <TrendingUp className="text-purple-600" size={28} />
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5 hover:shadow-md transition">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-600 font-medium">Failed Logins</p>
                            <p className="text-3xl font-bold text-red-600 mt-1">{stats.failedLogins}</p>
                            <p className="text-xs text-gray-500 mt-1">Security alerts</p>
                        </div>
                        <div className="p-3 bg-red-100 rounded-xl">
                            <Shield className="text-red-600" size={28} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Announcements: the real board (replaces the old mock board that kept data only in the browser) */}
            <AnnouncementDashboardWidget />
        </div>
    );
};

export default Dashboard;
