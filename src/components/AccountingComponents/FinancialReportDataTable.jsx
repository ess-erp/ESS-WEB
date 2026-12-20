import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { DollarSign, TrendingUp, FileText, BarChart3 } from 'lucide-react';
import DataTable from 'react-data-table-component';
import { fetchFinancialReport } from '../../states/AccountingState/Action';

// ─── Helper ───────────────────────────────────────────────────────────────────
const fmt = (n) =>
    Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ─── Shared table styles ──────────────────────────────────────────────────────
const tableStyles = {
    headRow: {
        style: {
            backgroundColor: '#059669',
            color: '#ffffff',
            fontSize: '11px',
            fontWeight: '700',
            textTransform: 'uppercase',
            minHeight: '48px',
        },
    },
    headCells: { style: { paddingLeft: '16px', paddingRight: '16px' } },
    rows: {
        style: {
            minHeight: '56px',
            '&:hover': { backgroundColor: '#f0fdf4', cursor: 'pointer' },
        },
    },
    cells: { style: { paddingLeft: '16px', paddingRight: '16px' } },
};

// ─── Column definitions ───────────────────────────────────────────────────────
const dailyCollectionColumns = [
    {
        name: 'Date',
        selector: (r) => r.Date,
        sortable: true,
        width: '130px',
        cell: (r) => r.Date
            ? new Date(r.Date).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: '2-digit' })
            : '—',
    },
    {
        name: 'Cashier',
        selector: (r) => r.CashierName,
        sortable: true,
        grow: 1,
        cell: (r) => <span className="font-medium text-gray-900">{r.CashierName || '—'}</span>,
    },
    {
        name: 'SI Number',
        selector: (r) => r.OrRange,
        sortable: false,
        grow: 2,
        cell: (r) => <span className="text-xs font-mono text-gray-700">{r.OrRange || '—'}</span>,
    },
    {
        name: 'Cash',
        selector: (r) => Number(r.Cash || 0),
        sortable: true,
        grow: 1,
        cell: (r) => `₱${fmt(r.Cash)}`,
    },
    {
        name: 'Bank',
        selector: (r) => Number(r.Bank || 0),
        sortable: true,
        grow: 1,
        cell: (r) => `₱${fmt(r.Bank)}`,
    },
    {
        name: 'Total',
        selector: (r) => Number(r.Total || 0),
        sortable: true,
        grow: 1,
        cell: (r) => (
            <span className="font-bold text-green-600">₱{fmt(r.Total)}</span>
        ),
    },
];

// Aging buckets by days past due as of the As of Date: Current (<= 0), 1-30, 31-60, 61-90, 90+ (91 and above)
const bucketCell = (val, cls) => (Number(val) > 0 ? <span className={`${cls} font-semibold`}>₱{fmt(val)}</span> : '—');
const shortDate = (d) => (d ? new Date(d).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: '2-digit' }) : '—');
const agingColumns = [
    {
        name: 'Student', selector: (r) => r.StudentName, sortable: true, grow: 2, wrap: true,
        cell: (r) => (
            <div className="py-1">
                <p className="font-semibold text-gray-900">{r.StudentName}</p>
                <p className="text-xs text-gray-500"><span className="font-mono">{r.StudentNumber}</span>{r.Level ? ` · ${r.Level}` : ''}{r.SchoolYear ? ` · SY ${r.SchoolYear}` : ''}</p>
            </div>
        ),
    },
    { name: 'Current', selector: (r) => Number(r.Current || 0), sortable: true, right: true, cell: (r) => bucketCell(r.Current, 'text-gray-900') },
    { name: '1-30 Days', selector: (r) => Number(r.Days1To30 || 0), sortable: true, right: true, cell: (r) => bucketCell(r.Days1To30, 'text-yellow-600') },
    { name: '31-60 Days', selector: (r) => Number(r.Days31To60 || 0), sortable: true, right: true, cell: (r) => bucketCell(r.Days31To60, 'text-orange-500') },
    { name: '61-90 Days', selector: (r) => Number(r.Days61To90 || 0), sortable: true, right: true, cell: (r) => bucketCell(r.Days61To90, 'text-orange-700') },
    { name: '90+ Days', selector: (r) => Number(r.Days90Plus || 0), sortable: true, right: true, cell: (r) => bucketCell(r.Days90Plus, 'text-red-600') },
    {
        name: 'Total Due', selector: (r) => Number(r.TotalBalance || 0), sortable: true, right: true, width: '140px',
        cell: (r) => <span className="font-bold text-gray-900">₱{fmt(r.TotalBalance)}</span>,
    },
    { name: 'Advance / Credit', selector: (r) => Number(r.AdvanceCredit || 0), sortable: true, right: true, width: '150px', cell: (r) => bucketCell(r.AdvanceCredit, 'text-blue-600') },
    {
        name: 'Oldest Due', selector: (r) => r.OldestDueDate || '', sortable: true, width: '140px',
        cell: (r) => (r.OldestDueDate
            ? <div className="text-xs"><p>{shortDate(r.OldestDueDate)}</p>{r.DaysPastDue > 0 && <p className="text-red-600">{r.DaysPastDue} day(s) past due</p>}</div>
            : '—'),
    },
    { name: 'Last Payment', selector: (r) => r.LastPaymentDate || '', sortable: true, width: '130px', cell: (r) => <span className="text-xs">{shortDate(r.LastPaymentDate)}</span> },
];
// ─── Loading skeleton ─────────────────────────────────────────────────────────
const LoadingSpinner = () => (
    <div className="flex flex-col items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mb-4" />
        <p className="text-gray-500 text-sm">Loading report data...</p>
    </div>
);

// ─── Empty state ──────────────────────────────────────────────────────────────
const EmptyState = ({ message = 'No data available' }) => (
    <div className="flex flex-col items-center justify-center py-16">
        <FileText size={48} className="text-gray-300 mb-3" />
        <p className="text-gray-500 font-medium">{message}</p>
        <p className="text-gray-400 text-sm mt-1">Try adjusting your filters and clicking Apply</p>
    </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────
const FinancialReportDataTable = ({ reportType, dateFrom, dateTo, asOfDate, calendarId }) => {
    const dispatch = useDispatch();

    const {
        loading,
        data: reportData,
        error,
        totalRecords,
    } = useSelector((s) => s.accounting.financialReportState);

    // ── Map backend response: { Summary, Data, TotalRecords } ───────────────
    const summary           = reportData?.Summary           ?? {};
    const collectionDetails = reportData?.Data              ?? [];
    // The aging response is { Summary, Data, TotalRecords } like the others
    const incomeDetails     = reportData?.incomeDetails     ?? [];

    // ── Pagination state ──────────────────────────────────────────────────────
    const [page, setPage]         = useState(1);
    const [pageSize, setPageSize] = useState(10);

    // ── Reset to page 1 when report type or date filters change ──────────────
    useEffect(() => {
        setPage(1);
    }, [reportType, dateFrom, dateTo, asOfDate, calendarId]);

    // ── Dispatch on mount / filter / page change ──────────────────────────────
    // Aging uses one As of Date (and an optional school year); the other reports use Date From / Date To
    useEffect(() => {
        if (reportType === 'aging') {
            if (asOfDate) dispatch(fetchFinancialReport(reportType, { asOfDate, calendarId, page, pageSize }));
        } else if (reportType && dateFrom && dateTo) {
            dispatch(fetchFinancialReport(reportType, { dateFrom, dateTo, page, pageSize }));
        }
    }, [reportType, dateFrom, dateTo, asOfDate, calendarId, page, pageSize, dispatch]);

    if (loading) return <LoadingSpinner />;

    if (error) {
        return (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
                <p className="text-red-700 font-semibold">Failed to load report</p>
                <p className="text-red-500 text-sm mt-1">{error}</p>
            </div>
        );
    }

    // ── Daily Collection ──────────────────────────────────────────────────────
    if (reportType === 'daily-collection') {
        const rows = collectionDetails;

        const cards = [
            { label: 'Total Collections', value: summary.TotalCollections ?? 0, color: 'text-green-600' },
            { label: 'Cash Payments',     value: summary.CashPayments     ?? 0, color: 'text-gray-900'  },
            { label: 'Bank Transfers',    value: summary.BankTransfers    ?? 0, color: 'text-gray-900'  },
        ];

        return (
            <>
                <div
                    key="daily-collection"
                    className="space-y-6"
                >
                    {/* Summary Cards — 3 cards stretch to fill full width */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {cards.map((card) => (
                            <div
                                key={card.label}
                                className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow"
                            >
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm text-gray-600 font-medium">{card.label}</p>
                                        <p className={`text-2xl font-bold mt-1 ${card.color}`}>
                                            ₱{fmt(card.value)}
                                        </p>
                                    </div>
                                    <div className="bg-green-100 p-3 rounded-lg">
                                        <DollarSign size={24} className="text-green-600" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Table */}
                    <div className="bg-white shadow-sm border border-gray-100 overflow-hidden">
                        <div className="bg-gradient-to-r from-green-600 to-green-500 px-6 py-4">
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                <DollarSign size={20} />
                                Daily Collection Details
                            </h3>
                        </div>
                        <DataTable
                            columns={dailyCollectionColumns}
                            data={rows}
                            progressPending={loading}
                            pagination
                            paginationServer
                            paginationTotalRows={totalRecords}
                            paginationDefaultPage={page}
                            onChangePage={(newPage) => setPage(newPage)}
                            onChangeRowsPerPage={(newSize, newPage) => { setPageSize(newSize); setPage(newPage); }}
                            highlightOnHover
                            responsive
                            customStyles={tableStyles}
                            noDataComponent={<EmptyState message="No collection records found" />}
                        />
                    </div>
                </div>
            </>
        );
    }

    // ── Aging of Accounts ─────────────────────────────────────────────────────
    if (reportType === 'aging') {
        // A response from another report (still on screen while loading) has no TotalReceivables
        const isAgingData = summary && 'TotalReceivables' in summary;
        const rows = isAgingData ? (reportData?.Data ?? []) : [];
        const sm = isAgingData ? summary : {};
        const buckets = [
            { label: 'Current', value: sm.CurrentAmount, color: 'text-gray-900', bg: 'bg-gray-100', icon: 'text-gray-600' },
            { label: '1-30 Days', value: sm.Days1To30Amount, color: 'text-yellow-600', bg: 'bg-yellow-100', icon: 'text-yellow-600' },
            { label: '31-60 Days', value: sm.Days31To60Amount, color: 'text-orange-500', bg: 'bg-orange-100', icon: 'text-orange-500' },
            { label: '61-90 Days', value: sm.Days61To90Amount, color: 'text-orange-700', bg: 'bg-orange-100', icon: 'text-orange-700' },
            { label: '90+ Days', value: sm.Days90PlusAmount, color: 'text-red-600', bg: 'bg-red-100', icon: 'text-red-600' },
        ];
        const bucketSum = buckets.reduce((s, b) => s + Number(b.value || 0), 0);
        const totalsAgree = Math.abs(bucketSum - Number(sm.TotalReceivables || 0)) < 0.005;
        const asOfLabel = sm.AsOfDate ? shortDate(sm.AsOfDate) : (asOfDate || '');

        const glBadge = () => {
            if (sm.GlStatus === 'Matched')
                return <span className="px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700">Matched with GL</span>;
            if (sm.GlStatus === 'Variance')
                return <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">Variance: ₱{fmt(sm.GlVariance)}</span>;
            if (sm.GlStatus === 'Filtered')
                return <span className="px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700">Select All School Years to compare with the GL</span>;
            return <span className="px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700">GL account not set</span>;
        };

        return (
            <>
                <div key="aging" className="space-y-6">
                    {/* Total + GL check */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-wrap items-center gap-6">
                        <div>
                            <p className="text-sm text-gray-600 font-medium">Total Receivables as of {asOfLabel}{sm.SchoolYear ? ` · SY ${sm.SchoolYear}` : ' · All School Years'}</p>
                            <p className="text-3xl font-bold text-red-600 mt-1">₱{fmt(sm.TotalReceivables)}</p>
                            <p className={`text-xs mt-1 ${totalsAgree ? 'text-gray-500' : 'text-red-600 font-semibold'}`}>
                                {sm.StudentCount ?? 0} student(s) · Current + 1-30 + 31-60 + 61-90 + 90+ = ₱{fmt(bucketSum)}{totalsAgree ? '' : ' (does not match the total)'}
                            </p>
                        </div>
                        <div className="ml-auto text-right space-y-1">
                            <div>{glBadge()}</div>
                            {sm.GlBalance != null && (
                                <p className="text-xs text-gray-500">GL {sm.GlAccount || 'Accounts Receivable - Student'}: ₱{fmt(sm.GlBalance)}</p>
                            )}
                            {sm.GlStatus === 'NotConfigured' && (
                                <p className="text-xs text-gray-500">Map &quot;Student Receivable&quot; in Cash &amp; Bank Management → Account Settings.</p>
                            )}
                        </div>
                    </div>

                    {/* Buckets + advance */}
                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                        {buckets.map((b) => (
                            <div key={b.label} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm text-gray-600 font-medium">{b.label}</p>
                                    <div className={`${b.bg} p-2 rounded-lg`}><BarChart3 size={18} className={b.icon} /></div>
                                </div>
                                <p className={`text-xl font-bold mt-2 ${b.color}`}>₱{fmt(b.value)}</p>
                            </div>
                        ))}
                        <div className="bg-white rounded-2xl shadow-sm border border-blue-100 p-4">
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-gray-600 font-medium">Advance / Credit</p>
                                <div className="bg-blue-100 p-2 rounded-lg"><TrendingUp size={18} className="text-blue-600" /></div>
                            </div>
                            <p className="text-xl font-bold mt-2 text-blue-600">₱{fmt(sm.AdvanceCreditAmount)}</p>
                            <p className="text-xs text-gray-500">{sm.AdvanceStudentCount ?? 0} student(s) · not in Total Receivables</p>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="bg-gradient-to-r from-green-600 to-green-500 px-6 py-4">
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                <BarChart3 size={20} />
                                Aging of Accounts Receivable
                            </h3>
                            <p className="text-green-100 text-xs mt-1">Payments and approved discounts are applied to the oldest due installment first (FIFO).</p>
                        </div>
                        <DataTable
                            columns={agingColumns}
                            data={rows}
                            progressPending={loading}
                            pagination
                            paginationServer
                            paginationTotalRows={totalRecords}
                            paginationDefaultPage={page}
                            onChangePage={(newPage) => setPage(newPage)}
                            onChangeRowsPerPage={(newSize, newPage) => { setPageSize(newSize); setPage(newPage); }}
                            highlightOnHover
                            responsive
                            customStyles={tableStyles}
                            noDataComponent={<EmptyState message="No receivables as of this date" />}
                        />
                    </div>
                </div>
            </>
        );
    }
    // ── Income Statement ──────────────────────────────────────────────────────
    if (reportType === 'income') {
        const rows        = incomeDetails;
        const totalIncome = rows.reduce((s, r) => s + Number(r.Amount ?? r.amount ?? 0), 0);

        return (
            <>
                <div
                    key="income"
                    className="space-y-6"
                >
                    {/* Total Revenue Banner */}
                    <div className="bg-gradient-to-br from-green-50 to-blue-50 rounded-2xl p-6 border border-green-200">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600 font-medium">Total Revenue</p>
                                <p className="text-4xl font-bold text-green-600 mt-2">
                                    ₱{fmt(summary.TotalRevenue ?? totalIncome)}
                                </p>
                                <p className="text-sm text-gray-500 mt-1">
                                    For the period {dateFrom} to {dateTo}
                                </p>
                            </div>
                            <div className="bg-green-100 p-4 rounded-lg">
                                <TrendingUp size={48} className="text-green-600" />
                            </div>
                        </div>
                    </div>

                    {/* Income by Account */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">Income by Account</h3>

                        {rows.length === 0
                            ? <EmptyState message="No income records found" />
                            : (
                                <div className="space-y-4">
                                    {rows.map((item, idx) => {
                                        const pct = Number(item.Percentage ?? item.percentage ?? 0);
                                        const amt = Number(item.Amount     ?? item.amount     ?? 0);
                                        const acc = item.Account           ?? item.account    ?? '—';
                                        return (
                                            <div
                                                key={idx}
                                                className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200 hover:shadow-sm transition-all"
                                            >
                                                <div className="flex-1">
                                                    <p className="font-semibold text-gray-900">{acc}</p>
                                                    <div className="mt-2 bg-gray-200 rounded-full h-2 overflow-hidden">
                                                        <div
                                                            className="bg-gradient-to-r from-green-500 to-green-600 h-full rounded-full"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="ml-6 text-right flex-shrink-0">
                                                    <p className="text-xl font-bold text-gray-900">₱{fmt(amt)}</p>
                                                    <p className="text-sm text-gray-500 mt-1">{pct}%</p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )
                        }
                    </div>
                </div>
            </>
        );
    }

    // ── No report selected ────────────────────────────────────────────────────
    return (
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-12 text-center">
            <FileText size={48} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">Select a report type and click Apply Filters</p>
        </div>
    );
};

export default FinancialReportDataTable;
