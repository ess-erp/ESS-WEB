import { useEffect } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import PreSectionDataTable from "../../components/SruComponents/PreSectionDataTable";
const PreSection = () => {
    useEffect(() => {
        document.title = "Pre-Sectioning";
    }, []);
    const breadcrumbItems = [
        { label: "Dashboard", href: "/sru/dashboard" },
        { label: "Pre-Sectioning", href: "/sru/pre-section" },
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
                    Students placed by their advisers and by SRU for the target school year. A student counts as Enrolled once the assessment plan of the target school year has a payment in the Student Ledger.
                </div>
                <div className="pb-6">
                    <PreSectionDataTable />
                </div>
            </section>
        </div>
    );
};
export default PreSection;
