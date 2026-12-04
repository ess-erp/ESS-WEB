import { useEffect } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import SectionEntryComponent from "../../components/AcademicComponents/SectionEntryComponent";

// Section creation (moved from SRU). SRU can only view the sections created here.
const SectionEntry = () => {
    useEffect(() => {
        document.title = "Section Entry";
    }, []);

    const breadcrumbItems = [
        { label: "Dashboard", href: "/academic/dashboard" },
        { label: "Section Entry", href: "/academic/sectionentry" }
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4">
            <div className="mb-4">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-sm font-bold text-black mt-2">Section Entry</h2>
                <hr className="border-t-1 border-solid border-gray-400 my-6" />

                <div className="flex justify-center mb-2">
                    <h2 className="text-2xl font-bold text-green-700 mt-2">Section Entry</h2>
                </div>

                <div className="bg-blue-50 border border-blue-400 text-blue-700 px-4 py-3 rounded">
                    <strong className="font-bold">Note: </strong>
                    <span>For creation of section please use the tables below.</span>
                </div>

                <div className="mt-6">
                    <SectionEntryComponent />
                </div>
            </div>
        </div>
    );
};

export default SectionEntry;
