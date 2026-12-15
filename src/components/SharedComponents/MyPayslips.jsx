import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import { ResultModal } from "./SharedModals";
import { formatDate, formatDateRange, formatMoney } from "./sharedFormatters";
import { fetchMyPayslipsData, fetchMyPayslipDetailData, fetchMyPayslipPdf } from "../../states/SharedState/Action";
import { usePayslipPdf } from "./usePayslipPdf";

// Employee Portal: my payslips by payroll period (approved payrolls only) and the payslip details.
// API: api/shared/get-my-payslips, get-my-payslip (the employee comes from the JWT).
const listStyles = {
    headRow: { style: { borderBottom: "1px solid #e5e7eb", minHeight: "44px" } },
    headCells: { style: { fontSize: "12px", fontWeight: "700", color: "#374151" } },
    rows: { style: { minHeight: "48px", fontSize: "13px" } },
};

const LinesTable = ({ title, lines, total, totalLabel, tone }) => (
    <div className="rounded-lg border border-gray-200">
        <div className={`px-3 py-2 border-b border-gray-200 text-sm font-bold ${tone}`}>{title}</div>
        <table className="w-full text-sm">
            <tbody>
                {lines.length === 0 && (
                    <tr><td className="px-3 py-2 text-gray-500">None</td><td /></tr>
                )}
                {lines.map((l, i) => (
                    <tr key={`${l.label}-${i}`} className="border-b border-gray-100">
                        <td className="px-3 py-1.5 text-left">{l.label}</td>
                        <td className="px-3 py-1.5 text-right">{formatMoney(l.amount)}</td>
                    </tr>
                ))}
                <tr className="font-bold bg-gray-50">
                    <td className="px-3 py-2 text-left">{totalLabel}</td>
                    <td className="px-3 py-2 text-right">{formatMoney(total)}</td>
                </tr>
            </tbody>
        </table>
    </div>
);

const MyPayslips = () => {
    const dispatch = useDispatch();
    const listState = useSelector((s) => s.shared.myPayslipsState);
    const detailState = useSelector((s) => s.shared.myPayslipDetailState);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [open, setOpen] = useState(false);
    const [result, setResult] = useState({ open: false, success: false, message: "" });
    // PDF payslip (api/shared/my-payslip-pdf): viewer modal + download
    const pdf = usePayslipPdf(fetchMyPayslipPdf);

    useEffect(() => {
        dispatch(fetchMyPayslipsData({ page, pageSize }));
    }, [dispatch, page, pageSize]);

    const openPayslip = async (row) => {
        setOpen(true);
        const res = await dispatch(fetchMyPayslipDetailData(row.payrollChildId));
        if (!res.ok) {
            setOpen(false);
            setResult({ open: true, success: false, message: res.error || "Could not load the payslip. Please try again." });
        }
    };

    const detail = detailState?.data;

    const columns = [
        { name: "Payroll Period", selector: (r) => r.periodName || "-", grow: 2, minWidth: "170px", wrap: true },
        { name: "Period Covered", selector: (r) => formatDateRange(r.startDate, r.endDate), minWidth: "190px", wrap: true },
        { name: "Payment Date", selector: (r) => formatDate(r.paymentDate), minWidth: "120px" },
        { name: "Gross Pay", selector: (r) => formatMoney(r.grossPay), right: true, minWidth: "120px" },
        { name: "Deductions", selector: (r) => formatMoney(r.totalDeductions), right: true, minWidth: "120px" },
        { name: "Net Pay", selector: (r) => formatMoney(r.netPay), right: true, minWidth: "130px" },
        {
            name: "Actions",
            center: true,
            minWidth: "300px",
            cell: (r) => (
                <div className="flex items-center gap-2 py-2">
                    <button type="button" onClick={() => openPayslip(r)} className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md">
                        View
                    </button>
                    <button
                        type="button"
                        disabled={!!pdf.busy}
                        onClick={() => pdf.view(r.payrollChildId, `Payslip - ${r.periodName || formatDateRange(r.startDate, r.endDate)}`)}
                        className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {pdf.busy?.id === r.payrollChildId && pdf.busy.kind === "view" ? "Loading..." : "View Payslip (PDF)"}
                    </button>
                    <button
                        type="button"
                        disabled={!!pdf.busy}
                        onClick={() => pdf.download(r.payrollChildId)}
                        className="px-3 py-1.5 bg-gray-700 hover:bg-gray-800 text-white text-xs font-semibold rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {pdf.busy?.id === r.payrollChildId && pdf.busy.kind === "download" ? "Downloading..." : "Download"}
                    </button>
                </div>
            ),
        },
    ];

    return (
        <div className="bg-white rounded-lg shadow p-4">
            <h3 className="text-lg font-bold text-green-600 mb-3">My Payslips</h3>
            {listState?.error && <p className="text-sm text-red-600 mb-2">{listState.error}</p>}
            <DataTable
                columns={columns}
                data={listState?.data || []}
                progressPending={listState?.loading}
                pagination
                paginationServer
                paginationTotalRows={listState?.totalRecords || 0}
                paginationDefaultPage={page}
                onChangePage={setPage}
                onChangeRowsPerPage={(size, newPage) => { setPageSize(size); setPage(newPage); }}
                customStyles={listStyles}
                highlightOnHover
                responsive
                noDataComponent={<div className="py-10 text-sm text-gray-500">No payslips yet. Payslips appear here once a payroll period is approved.</div>}
            />

            <ModalComponent
                isOpen={open}
                onClose={() => setOpen(false)}
                title={<span className="font-bold text-lg text-gray-900">Payslip</span>}
                size="w-[95vw] max-w-3xl"
                body={
                    detailState?.loading || !detail ? (
                        <p className="text-sm text-gray-500 py-6">Loading the payslip...</p>
                    ) : (
                        <div className="text-left space-y-3">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm">
                                <div><p className="text-xs text-gray-500">Employee</p><p className="font-semibold">{detail.employeeName || "-"}</p></div>
                                <div><p className="text-xs text-gray-500">Employee No.</p><p className="font-semibold">{detail.employeeNumber || "-"}</p></div>
                                <div><p className="text-xs text-gray-500">Payroll Period</p><p className="font-semibold">{detail.periodName || "-"}</p></div>
                                <div><p className="text-xs text-gray-500">Payment Date</p><p className="font-semibold">{formatDate(detail.paymentDate)}</p></div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <LinesTable title="Earnings" lines={detail.earnings || []} total={detail.grossPay} totalLabel="Gross Pay" tone="bg-green-50 text-green-800" />
                                <LinesTable title="Deductions" lines={detail.deductions || []} total={detail.totalDeductions} totalLabel="Total Deductions" tone="bg-red-50 text-red-800" />
                            </div>
                            <div className="flex items-center justify-between rounded-lg bg-green-600 text-white px-4 py-3">
                                <span className="font-bold">Net Pay</span>
                                <span className="text-xl font-bold">{formatMoney(detail.netPay)}</span>
                            </div>
                        </div>
                    )
                }
                buttons={[{ label: "Close", type: "blue", onClick: () => setOpen(false), closeOnClick: false }]}
            />

            <ResultModal result={result} onClose={() => setResult((r) => ({ ...r, open: false }))} />
            {pdf.modals}
        </div>
    );
};

export default MyPayslips;
