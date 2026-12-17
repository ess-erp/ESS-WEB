import { useEffect } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import PreSectionComponent from "../../components/TeacherComponents/PreSectionComponent";
const PreSection = () => {
    useEffect(() => {
        document.title = "Pre-Sectioning";
    }, []);
    const breadcrumbItems = [
        { label: "Dashboard", href: "/teacher/dashboard" },
        { label: "Pre-Sectioning", href: "/teacher/pre-section" },
    ];
    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4">
            <div className="mb-4">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-sm font-bold text-black mt-2">Pre-Sectioning</h2>
            </div>
            <section className="flex flex-col space-y-4">
                <hr className="border-t-1 border-solid border-gray-400 my-2" />
                <div className="flex justify-center">
                    <h2 className="text-2xl font-bold text-green-500">Pre-Sectioning</h2>
                </div>
                <div className="bg-blue-50 border border-blue-400 text-blue-700 px-4 py-3 rounded text-sm" role="alert">
                    <strong className="font-bold">Note: </strong>
                    Assign the section of next school year to each student of your advisory class, then click Save. You can change the assignments while the Pre-Sectioning period is open. Students placed by SRU cannot be changed here.
                </div>
                <div className="pb-6">
                    <PreSectionComponent />
                </div>
            </section>
        </div>
    );
};
export default PreSection;
