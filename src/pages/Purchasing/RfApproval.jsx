import { useEffect } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import RfApprovalDataTable from "../../components/PurchasingComponents/RfApprovalDataTable";

// Purchasing module, final RF approval. Shown only to users assigned the Purchasing Head role (or Super Admin);
// the Finance Head approves the same step from the Finance Head module.
const RfApproval = () => {
    useEffect(() => {
        document.title = "RF Approval | Purchasing";
    }, []);

    const breadcrumbItems = [
        { label: "Dashboard", href: "/purchasing/dashboard" },
        { label: "RF Approval", href: "/purchasing/rf-approval" },
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-sm font-bold text-black mt-2">RF Approval</h2>
            </div>
            <section className="flex flex-col space-y-4">
                <hr className="border-t-1 border-solid border-gray-400 my-2" />
                <div className="flex justify-center">
                    <h2 className="text-2xl font-bold text-green-500">Requisition Approval</h2>
                </div>
                <div className="bg-blue-50 border border-blue-400 text-blue-700 px-4 py-3 rounded" role="alert">
                    <strong className="font-bold">Note: </strong>
                    <span>Requisitions validated by Purchasing. Either the Purchasing Head or the Finance Head gives the final approval.</span>
                </div>
                <div className="pb-6">
                    <RfApprovalDataTable title="Requisitions for Final Approval" description="Validated by Purchasing Staff" approveLabel="Approve" step="FINAL" />
                </div>
            </section>
        </div>
    );
};

export default RfApproval;