import { useEffect } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import AnnouncementDashboardWidget from "../../components/SharedComponents/AnnouncementDashboardWidget";

const Dashboard = () => {
    useEffect(() => {
        document.title = "Dashboard | Super Admin";
    }, []);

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

            {/* Announcements: the real board (replaces the old mock board that kept data only in the browser) */}
            <AnnouncementDashboardWidget />
        </div>
    );
};

export default Dashboard;
