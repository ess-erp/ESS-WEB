import { useEffect } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ArcReleasingDataTable from "../../components/SruComponents/ArcReleasingDataTable";

const ArcReleasing = () => {
    useEffect(() => {
        document.title = "ARC Releasing";
    }, []);

    const breadcrumbItems = [
        { label: "Dashboard", href: "/sru/dashboard" },
        { label: "ARC Releasing", href: "/sru/arc-releasing" },
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4">
            <div className="mb-4">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-sm font-bold text-black mt-2">ARC Releasing</h2>
            </div>
            <section className="flex flex-col space-y-4">
                <hr className="border-t-1 border-solid border-gray-400 my-2" />
                <div className="flex justify-center">
                    <h2 className="text-2xl font-bold text-green-500">ARC Releasing</h2>
                </div>
                <div className="bg-blue-50 border border-blue-400 text-blue-700 px-4 py-3 rounded text-sm" role="alert">
                    <strong className="font-bold">Note: </strong>
                    Select a school year, section and grading period. "Release ARC" releases the report card of every student listed so that the student and the parent can view it.
                </div>
                <div className="pb-6">
                    <ArcReleasingDataTable />
                </div>
            </section>
        </div>
    );
};

export default ArcReleasing;