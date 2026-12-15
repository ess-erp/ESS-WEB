import { useEffect } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import RfApprovalDataTable from "../../components/PurchasingComponents/RfApprovalDataTable";

// Purchasing Staff: validates every requisition before the Purchasing Head / Finance Head approval
const RfValidation = () => {
    useEffect(() => {
        document.title = "RF Validation | Purchasing";
    }, []);

    const breadcrumbItems = [
        { label: "Dashboard", href: "/purchasing/dashboard" },
        { label: "RF Validation", href: "/purchasing/rf-validation" },
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-sm font-bold text-black mt-2">RF Validation</h2>
            </div>
            <section className="flex flex-col space-y-4">
                <hr className="border-t-1 border-solid border-gray-400 my-2" />
                <div className="flex justify-center">
                    <h2 className="text-2xl font-bold text-green-500">Requisition Validation</h2>
                </div>
                <div className="bg-blue-50 border border-blue-400 text-blue-700 px-4 py-3 rounded" role="alert">
                    <strong className="font-bold">Note: </strong>
                    <span>Faculty requisitions approved by the Principal, and NTF / Staff requisitions. Validating sends the RF to the Purchasing Head or Finance Head.</span>
                </div>
                <div className="pb-6">
                    <RfApprovalDataTable title="Requisitions for Validation" description="Check the items, amounts and suppliers before the final approval" approveLabel="Validate" step="PURCHASING_STAFF" />
                </div>
            </section>
        </div>
    );
};

export default RfValidation;