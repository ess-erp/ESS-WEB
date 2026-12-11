import { useEffect } from 'react';
import Breadcrumb from '../../components/SharedComponents/Breadcrumb';
import RequisitionApprovalDataTable from '../../components/PurchasingComponents/RequisitionApprovalDataTable';

const RequisitionApproval = () => {
    useEffect(() => { document.title = 'Requisition Approval | Purchasing'; }, []);
    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <Breadcrumb items={[
                { label: 'Dashboard', href: '/purchasing/dashboard' },
                { label: 'Requisition Approval', href: '/purchasing/requisition-approval' },
            ]} />
            <h2 className="text-sm font-bold text-black mt-2">Requisition Approval</h2>
            <section className="flex flex-col space-y-4 mt-4">
                <hr className="border-t border-gray-300" />
                <RequisitionApprovalDataTable />
            </section>
        </div>
    );
};

export default RequisitionApproval;
