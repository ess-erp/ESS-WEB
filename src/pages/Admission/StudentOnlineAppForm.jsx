import { useEffect } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import StudentAppFormComponent from "../../components/AdmissionComponents/StudentAppFormComponent";

const StudentOnlineAppForm = () => {

    useEffect(() => {
        document.title = "Student Application Information";
    }, []);

    const breadcrumbItems = [
        { label: 'Dashboard', href: '/admission/dashboard' },
        { label: 'Online Application', href: '/admission/onlineapplication' },
        { label: 'Student Application Information', href: '/admission/studentappform' }
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-4 py-2">
            <StudentAppFormComponent
                header={
                    <>
                        <Breadcrumb items={breadcrumbItems} />
                        <h2 className="text-sm font-bold text-black mt-1">Student Application Information</h2>
                    </>
                }
            />
        </div>
    );
};

export default StudentOnlineAppForm;
