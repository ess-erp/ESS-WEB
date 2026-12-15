import { useEffect } from 'react';
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import AnnouncementDashboardWidget from '../../components/SharedComponents/AnnouncementDashboardWidget';

// Landing page for an account with no role (or no module of its own): announcements only.
// Such users also see the Employee Portal and their Profile.
const HomeDashboard = () => {
    useEffect(() => {
        document.title = 'Dashboard | ESS ERP';
    }, []);

    const breadcrumbItems = [
        { label: 'Dashboard', href: '/home' }
    ];

    return (
        <div className="px-6 py-4">
            <div className="mb-4">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-2xl font-bold text-black mt-2">Dashboard</h2>
            </div>
            <section className="flex items-center justify-center h-[calc(100vh-10rem)]">
                <div className="flex flex-col space-y-4 w-full">
                    <div className="flex justify-center">
                        <h1 className="text-2xl font-bold text-green-700">
                            Welcome to Elizabeth Seton School
                        </h1>
                    </div>
                    <AnnouncementDashboardWidget />
                </div>
            </section>
        </div>
    );
};

export default HomeDashboard;
