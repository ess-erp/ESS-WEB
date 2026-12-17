import { useEffect } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import MmrDataTable from "../../components/PurchasingComponents/MmrDataTable";

// Finance Head: approves or returns the Material Receipt Reports validated by Purchasing
const MmrApproval = () => {
    useEffect(() => {
        document.title = "MMR Approval | Finance Head";
    }, []);

    const breadcrumbItems = [
        { label: "Dashboard", href: "/finance-head/dashboard" },
        { label: "MMR Approval", href: "/finance-head/mmr-approval" },
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-sm font-bold text-black mt-2">MMR Approval</h2>
            </div>
            <section className="flex flex-col space-y-4">
                <hr className="border-t-1 border-solid border-gray-400 my-2" />
                <div className="flex justify-center">
                    <h2 className="text-2xl font-bold text-green-500">MMR Approval</h2>
                </div>
                <div className="bg-blue-50 border border-blue-400 text-blue-700 px-4 py-3 rounded" role="alert">
                    <strong className="font-bold">Note: </strong>
                    <span>Check the invoice and delivery details. Approving closes the MMR. Rejecting returns it to Purchasing with your remarks.</span>
                </div>
                <div className="pb-6">
                    <MmrDataTable defaultStatus="ForApproval" title="MMRs for Approval" description="Approve or return the validated Material Receipt Reports" />
                </div>
            </section>
        </div>
    );
};

export default MmrApproval;