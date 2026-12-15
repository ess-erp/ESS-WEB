import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { ClipboardCheck } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import { fetchRfApprovalQueueData } from "../../states/PurchasingState/Action";

// Finance Head: final approval of requisitions (shared with the Purchasing Head)
const Dashboard = () => {
    const dispatch = useDispatch();
    const queue = useSelector((s) => s.purchasing.rfApprovalQueueState);

    useEffect(() => {
        document.title = "Dashboard | Finance Head";
        dispatch(fetchRfApprovalQueueData(1, 1, "", "FINAL"));
    }, [dispatch]);

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4">
            <div className="mb-4">
                <Breadcrumb items={[{ label: "Dashboard", href: "/finance-head/dashboard" }]} />
                <h2 className="text-sm font-bold text-black mt-2">Dashboard</h2>
            </div>
            <hr className="border-t-1 border-solid border-gray-400 my-6" />
            <div className="flex justify-center">
                <h2 className="text-2xl font-bold text-green-500">Welcome, Finance Head</h2>
            </div>
            <div className="flex justify-center mt-6">
                <Link to="/finance-head/requisition-approval"
                    className="flex items-center gap-4 px-8 py-5 bg-white rounded-xl shadow border border-gray-200 hover:border-green-400">
                    <ClipboardCheck className="text-green-600" size={32} />
                    <div>
                        <p className="text-sm font-semibold text-gray-700">Requisitions for final approval</p>
                        <p className="text-2xl font-bold text-gray-900">{queue?.loading ? "--" : queue?.totalRecords ?? 0}</p>
                    </div>
                </Link>
            </div>
        </div>
    );
};

export default Dashboard;
