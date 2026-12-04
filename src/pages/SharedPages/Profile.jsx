import { useEffect } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ProfileComponent from "../../components/SharedComponents/ProfileComponent";

const Profile = () => {
    useEffect(() => {
        document.title = "Profile";
    }, []);

    const breadcrumbItems = [
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Profile', href: '/profile' }
    ];

    return (
        <div className="flex flex-col flex-1 min-h-screen bg-gray-50 px-6 py-4">
            <div className="mb-4">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-2xl font-bold text-black mt-2">Profile</h2>
            </div>

            <section className="flex flex-col flex-1">
                <ProfileComponent />
            </section>
        </div>
    );
};

export default Profile;
