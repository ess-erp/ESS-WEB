import { useEffect } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import StudentMasterFileComponent from "../../components/SruComponents/StudentMasterFileComponent";

const StudentMasterFile = () => {

    useEffect(() => {
        document.title = "Student Master File";
    }, []);

    const breadcrumbItems = [
        { label: 'Dashboard', href: '/sru/dashboard' },
        { label: 'Student Master List', href: '/sru/studentlist' },
        { label: 'Student Master File', href: '/sru/studentmasterfile' }
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-4 py-2">
            <StudentMasterFileComponent
                header={
                    <>
                        <Breadcrumb items={breadcrumbItems} />
                        <h2 className="text-sm font-bold text-black mt-1">Student Master File</h2>
                    </>
                }
            />
        </div>
    );
};

export default StudentMasterFile;
