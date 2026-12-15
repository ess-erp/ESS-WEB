import { useEffect } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import RfApprovalDataTable from "../../components/PurchasingComponents/RfApprovalDataTable";

// SAC: first approval of faculty requisitions (then Principal)
const RequisitionApproval = () => {
    useEffect(() => {
        document.title = "Requisition Approval | SAC";
    }, []);

    const breadcrumbItems = [
        { label: "Dashboard", href: "/sac/dashboard" },
        { label: "Requisition Approval", href: "/sac/requisition-approval" },
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-sm font-bold text-black mt-2">Requisition Approval</h2>
            </div>
            <section className="flex flex-col space-y-4">
                <hr className="border-t-1 border-solid border-gray-400 my-2" />
                <div className="flex justify-center">
                    <h2 className="text-2xl font-bold text-green-500">Requisition Approval</h2>
                </div>
                <div className="bg-blue-50 border border-blue-400 text-blue-700 px-4 py-3 rounded" role="alert">
                    <strong className="font-bold">Note: </strong>
                    <span>Requisitions from teachers of your campus. Approving sends the RF to the Principal.</span>
                </div>
                <div className="pb-6">
                    <RfApprovalDataTable title="Requisitions for SAC Approval" description="Faculty requisitions waiting for the Subject Area Coordinator" approveLabel="Approve" step="SAC" />
                </div>
            </section>
        </div>
    );
};

export default RequisitionApproval;