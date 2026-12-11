import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import DataTable from 'react-data-table-component';
import { Check, Eye, FileText, X } from 'lucide-react';
import ModalComponent from '../ButtonsComponents/ModalComponent';
import { fetchRequisitionApprovalQueue, updateRequisitionApproval } from '../../states/PurchasingState/Action';

const getUser = () => {
    try { return JSON.parse(localStorage.getItem('userData') || 'null'); } catch { return null; }
};

const money = (value) => Number(value || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const RequisitionApprovalDataTable = () => {
    const dispatch = useDispatch();
    const [user] = useState(getUser);
    const purchasingState = useSelector((state) => state.purchasing || {});
    const approvalState = purchasingState;
    const queue = approvalState.approvalQueueState || { data: [], loading: false, totalRecords: 0 };
    const updateState = approvalState.updateApprovalState || { loading: false };
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState(null);
    const [decision, setDecision] = useState(null);
    const [remarks, setRemarks] = useState('');
    const [result, setResult] = useState({ open: false, success: true, message: '' });

    const approverId = user?.UserId;
    const loadQueue = useCallback(() => {
        if (approverId) dispatch(fetchRequisitionApprovalQueue(approverId, page, pageSize, search, 'Pending'));
    }, [approverId, dispatch, page, pageSize, search]);

    useEffect(() => { loadQueue(); }, [loadQueue]);

    const openDecision = (row, action) => {
        setSelected(row);
        setDecision(action === 'Approved' ? 'Approved' : 'Rejected');
        setRemarks('');
    };

    const submitDecision = async () => {
        const response = await dispatch(updateRequisitionApproval({
            requisitionMasterId: selected.RequisitionMasterId,
            approverId,
            approvalStatus: decision,
            approvalRemarks: remarks.trim(),
        }));
        if (response.ok) {
            setSelected(null);
            setDecision(null);
            setResult({ open: true, success: true, message: response.message || `Requisition ${decision.toLowerCase()} successfully.` });
            loadQueue();
        } else {
            setResult({ open: true, success: false, message: response.error || 'Unable to update requisition approval.' });
        }
    };

    const columns = [
        { name: 'Req. No.', selector: (row) => row.RequisitionMasterId, sortable: true, width: '110px' },
        { name: 'Date', selector: (row) => row.DateRequest ? new Date(row.DateRequest).toLocaleDateString('en-PH') : '—', sortable: true, width: '120px' },
        { name: 'Requested By', selector: (row) => row.RequestorName || '—', sortable: true, grow: 1, minWidth: '170px' },
        { name: 'Department', selector: (row) => row.DepartmentName || '—', sortable: true, minWidth: '160px' },
        { name: 'Campus', selector: (row) => row.CampusName || '—', sortable: true, minWidth: '130px' },
        { name: 'Transaction', selector: (row) => row.TransactionType || '—', sortable: true, minWidth: '150px' },
        { name: 'Total', selector: (row) => row.TotalAmount || 0, sortable: true, right: true, cell: (row) => `₱${money(row.TotalAmount)}` },
        { name: 'Status', selector: (row) => row.ApprovalStatus || row.ActiveStatus || 'Pending', cell: (row) => <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-700">{row.ApprovalStatus || row.ActiveStatus || 'Pending'}</span> },
        { name: 'Actions', width: '120px', cell: (row) => <button type="button" onClick={() => setSelected(row)} className="p-2 text-blue-600 hover:bg-blue-50 rounded" title="View requisition"><Eye size={18} /></button>, ignoreRowClick: true },
    ];

    const body = selected && (
        <div className="space-y-4 text-left p-2 max-h-[65vh] overflow-y-auto">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div><p className="text-xs text-gray-500">Requisition</p><p className="font-semibold">#{selected.RequisitionMasterId}</p></div>
                <div><p className="text-xs text-gray-500">Requested By</p><p className="font-semibold">{selected.RequestorName || '—'}</p></div>
                <div><p className="text-xs text-gray-500">Department</p><p className="font-semibold">{selected.DepartmentName || '—'}</p></div>
                <div><p className="text-xs text-gray-500">Campus</p><p className="font-semibold">{selected.CampusName || '—'}</p></div>
                <div><p className="text-xs text-gray-500">Transaction</p><p className="font-semibold">{selected.TransactionType || '—'}</p></div>
                <div><p className="text-xs text-gray-500">Total</p><p className="font-semibold">₱{money(selected.TotalAmount)}</p></div>
            </div>
            <p><span className="text-xs text-gray-500 block">Remarks / Used For</span>{selected.Remarks || '—'}</p>
            <div className="border rounded-lg overflow-hidden">
                <div className="px-3 py-2 bg-gray-50 text-xs font-bold">Line Items</div>
                <table className="w-full text-sm"><thead><tr className="border-t"><th className="p-2 text-left">Qty</th><th className="p-2 text-left">Unit</th><th className="p-2 text-left">Description</th><th className="p-2 text-right">Amount</th></tr></thead><tbody>
                    {(selected.Items || []).map((item, index) => <tr className="border-t" key={index}><td className="p-2">{item.Quantity}</td><td className="p-2">{item.Unit}</td><td className="p-2">{item.Description}</td><td className="p-2 text-right">₱{money(item.Amount)}</td></tr>)}
                    {!(selected.Items || []).length && <tr><td colSpan="4" className="p-4 text-center text-gray-500">No line items returned.</td></tr>}
                </tbody></table>
            </div>
            {selected.ApprovalStatus === 'Pending' || !selected.ApprovalStatus ? <div className="flex gap-2 justify-end"><button type="button" onClick={() => openDecision(selected, 'Approve')} className="px-4 py-2 rounded-lg bg-green-600 text-white flex items-center gap-2"><Check size={16} />Approve</button><button type="button" onClick={() => openDecision(selected, 'Reject')} className="px-4 py-2 rounded-lg bg-red-600 text-white flex items-center gap-2"><X size={16} />Reject</button></div> : null}
        </div>
    );

    return <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-gradient-to-r from-green-600 to-green-500 px-5 py-4 text-white"><h2 className="text-lg font-bold flex items-center gap-2"><FileText size={20} />Requisition Approval</h2><p className="text-green-100 text-sm">Review requisitions assigned to you as Department Head.</p></div>
        <div className="p-4"><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search requisitions..." className="w-full max-w-sm px-3 py-2 border border-gray-300 rounded-lg text-sm" /></div>
        <DataTable columns={columns} data={queue.data || []} progressPending={queue.loading} pagination paginationServer paginationTotalRows={queue.totalRecords || 0} paginationDefaultPage={page} onChangePage={setPage} onChangeRowsPerPage={(size, nextPage) => { setPageSize(size); setPage(nextPage); }} noDataComponent={<div className="py-10 text-gray-500">No pending requisitions assigned to you.</div>} highlightOnHover responsive />
        <ModalComponent isOpen={Boolean(selected) && !decision} onClose={() => setSelected(null)} title="Requisition Details" body={body} size="w-[95vw] max-w-4xl" buttons={[{ label: 'Close', type: 'blue', onClick: () => setSelected(null) }]} />
        <ModalComponent isOpen={Boolean(decision)} onClose={() => setDecision(null)} title={`${decision} Requisition`} body={<div className="space-y-3"><p>Are you sure you want to {decision?.toLowerCase()} requisition #{selected?.RequisitionMasterId}?</p><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={4} placeholder="Optional remarks" className="w-full border border-gray-300 rounded-lg p-3 text-sm" /></div>} buttons={[{ label: updateState.loading ? 'Saving...' : decision, type: decision === 'Approve' ? 'green' : 'red', onClick: submitDecision, disabled: updateState.loading }, { label: 'Cancel', type: 'blue', onClick: () => setDecision(null) }]} />
        <ModalComponent isOpen={result.open} onClose={() => setResult((state) => ({ ...state, open: false }))} title={result.success ? 'Success' : 'Error'} body={result.message} buttons={[{ label: 'OK', type: result.success ? 'green' : 'red', onClick: () => setResult((state) => ({ ...state, open: false })) }]} />
    </div>;
};

export default RequisitionApprovalDataTable;
