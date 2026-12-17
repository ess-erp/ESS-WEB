import { useEffect } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import AdviserSummarySheetComponent from "../../components/TeacherComponents/AdviserSummarySheetComponent";

const SummarySheet = () => {
    useEffect(() => {
        document.title = "Summary Sheet | Teacher Portal";
    }, []);

    const breadcrumbItems = [
        { label: "Dashboard", href: "/teacher/dashboard" },
        { label: "Summary Sheet", href: "/teacher/summary-sheet" },
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4">
            <div className="mb-4">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-sm font-bold text-black mt-2">Summary Sheet</h2>
            </div>
            <section className="flex flex-col space-y-4">
                <hr className="border-t-1 border-solid border-gray-400 my-2" />
                <div className="flex justify-center">
                    <h2 className="text-2xl font-bold text-green-500">Summary Sheet</h2>
                </div>
                <div className="bg-blue-50 border border-blue-400 text-blue-700 px-4 py-3 rounded text-sm" role="alert">
                    <strong className="font-bold">Note: </strong>
                    Generate the Summary Sheet of your advisory section to check the encoded grades. Grades not yet finalized appear as DRAFT.
                </div>
                <div className="pb-6">
                    <AdviserSummarySheetComponent />
                </div>
            </section>
        </div>
    );
};

export default SummarySheet;
