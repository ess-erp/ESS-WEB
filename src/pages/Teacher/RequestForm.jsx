import { useEffect } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import RequestFormDataTable from "../../components/PurchasingComponents/RequestFormDataTable";

// Teacher: creates requisitions (faculty flow: SAC -> Principal -> Purchasing validation -> Purchasing Head / Finance Head)
// and sees only their own RFs with the current approval step.
const RequestForm = () => {
    useEffect(() => {
        document.title = "Request Form | Teacher";
    }, []);

    const breadcrumbItems = [
        { label: "Dashboard", href: "/teacher/dashboard" },
        { label: "Request Form", href: "/teacher/request-form" },
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-sm font-bold text-black mt-2">Request Form</h2>
            </div>
            <section className="flex flex-col space-y-4">
                <hr className="border-t-1 border-solid border-gray-400 my-2" />
                <div className="flex justify-center">
                    <h2 className="text-2xl font-bold text-green-500">My Purchase Requests</h2>
                </div>
                <div className="bg-green-50 border border-green-400 text-green-700 px-4 py-3 rounded-lg" role="alert">
                    <strong className="font-bold">Approval flow: </strong>
                    <span>SAC, then Principal, then Purchasing validation, then the Purchasing Head or Finance Head.</span>
                </div>
                <div className="pb-6">
                    <RequestFormDataTable mineOnly />
                </div>
            </section>
        </div>
    );
};

export default RequestForm;