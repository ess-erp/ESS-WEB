import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { DollarSign, TrendingUp, FileText, BarChart3, PieChart, AlertTriangle } from 'lucide-react';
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

const shortDate = (d) => (d ? new Date(d).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: '2-digit' }) : '—');
const moneyCell = (v, cls = 'text-gray-900') => (Number(v) !== 0 ? <span className={cls}>₱{fmt(v)}</span> : <span className="text-gray-400">—</span>);

// ─── Column definitions ───────────────────────────────────────────────────────
// Daily Collection: one row per date and cashier; Bank / Online = Bank Transfer, Online, GCash
const dailyCollectionColumns = [
    { name: 'Date', selector: (r) => r.Date, sortable: true, width: '130px', cell: (r) => shortDate(r.Date) },
    {
        name: 'Cashier', selector: (r) => r.CashierName, sortable: true, grow: 1, wrap: true,
        cell: (r) => <span className="font-medium text-gray-900">{r.CashierName || '—'}</span>,
    },
    {
        name: 'SI Numbers', selector: (r) => r.OrRange, sortable: false, grow: 1, wrap: true,
        cell: (r) => <span className="text-xs font-mono text-gray-700">{r.OrRange || '—'}</span>,
    },
    { name: 'SIs', selector: (r) => Number(r.ReceiptCount || 0), sortable: true, right: true, width: '80px' },
    { name: 'Cash', selector: (r) => Number(r.Cash || 0), sortable: true, right: true, cell: (r) => moneyCell(r.Cash) },
    { name: 'Check', selector: (r) => Number(r.Check || 0), sortable: true, right: true, cell: (r) => moneyCell(r.Check) },
    { name: 'Bank / Online', selector: (r) => Number(r.Bank || 0), sortable: true, right: true, cell: (r) => moneyCell(r.Bank) },
    {
        name: 'Total', selector: (r) => Number(r.Total || 0), sortable: true, right: true,
        cell: (r) => <span className="font-bold text-green-600">₱{fmt(r.Total)}</span>,
    },
];

// Aging buckets by days past due as of the As of Date: Current (<= 0), 1-30, 31-60, 61-90, 90+ (91 and above)
const bucketCell = (val, cls) => (Number(val) > 0 ? <span className={`${cls} font-semibold`}>₱{fmt(val)}</span> : '—');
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

// Income Statement sections, in order, and the subtotal shown after each
const INCOME_SECTIONS = [
    { key: 'Revenue', label: 'Revenue', total: 'TotalRevenue', after: null },
    { key: 'Contra-Revenue', label: 'Less: Contra-Revenue (discounts and returns)', total: 'ContraRevenue', after: { label: 'Net Revenue', field: 'NetRevenue' } },
    { key: 'Direct Costs', label: 'Less: Direct Costs', total: 'DirectCosts', after: { label: 'Gross Profit', field: 'GrossProfit' } },
    { key: 'Operating Expenses', label: 'Less: Operating Expenses', total: 'OperatingExpenses', after: { label: 'Operating Income', field: 'OperatingIncome' } },
    { key: 'Non-Operating Expenses', label: 'Less: Non-Operating Expenses', total: 'NonOperatingExpenses', after: { label: 'Net Income', field: 'NetIncome' } },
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
// The filters come from the page when Apply Filters is clicked (run changes each time)
const FinancialReportDataTable = ({ reportType, dateFrom, dateTo, asOfDate, calendarId, includeUnposted, run }) => {
    const dispatch = useDispatch();

    const {
        loading,
        data: reportData,
        error,
        totalRecords,
    } = useSelector((s) => s.accounting.financialReportState);

    // ── Backend response: { Summary, Data, TotalRecords } ──
    const summary = reportData?.Summary ?? {};
    const rowsData = reportData?.Data ?? [];

    // ── Pagination state ──
    const [page, setPage]         = useState(1);
    const [pageSize, setPageSize] = useState(10);

    // ── Back to page 1 when the report or its filters change ──
    useEffect(() => {
        setPage(1);
    }, [reportType, dateFrom, dateTo, asOfDate, calendarId, includeUnposted, run]);

    // ── Load the report ──
    // Aging uses one As of Date (and an optional school year); the other reports use Date From / Date To
    useEffect(() => {
        if (reportType === 'aging') {
            if (asOfDate) dispatch(fetchFinancialReport(reportType, { asOfDate, calendarId, page, pageSize }));
        } else if (reportType && dateFrom && dateTo) {
            dispatch(fetchFinancialReport(reportType, { dateFrom, dateTo, includeUnposted, page, pageSize: reportType === 'income' ? 1000 : pageSize }));
        }
    }, [reportType, dateFrom, dateTo, asOfDate, calendarId, includeUnposted, run, page, pageSize, dispatch]);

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
        const isCollectionData = summary && 'TotalCollections' in summary;
        const rows = isCollectionData ? rowsData : [];
        const sm = isCollectionData ? summary : {};
        const cards = [
            { label: 'Total Collections', value: sm.TotalCollections, color: 'text-green-600', note: `${sm.ReceiptCount ?? 0} SI(s)` },
            { label: 'Cash', value: sm.CashPayments, color: 'text-gray-900' },
            { label: 'Check', value: sm.CheckPayments, color: 'text-gray-900' },
            { label: 'Bank / Online', value: sm.BankTransfers, color: 'text-gray-900', note: 'Bank transfer, online, GCash' },
        ];

        return (
            <div key="daily-collection" className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {cards.map((card) => (
                        <div key={card.label} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-600 font-medium">{card.label}</p>
                                    <p className={`text-2xl font-bold mt-1 ${card.color}`}>₱{fmt(card.value)}</p>
                                    {card.note && <p className="text-xs text-gray-500 mt-1">{card.note}</p>}
                                </div>
                                <div className="bg-green-100 p-3 rounded-lg">
                                    <DollarSign size={24} className="text-green-600" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {(sm.ByType ?? []).length > 0 && (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                        <h4 className="text-sm font-bold text-gray-900 mb-3">By Transaction Type</h4>
                        <div className="flex flex-wrap gap-3">
                            {sm.ByType.map((t) => (
                                <div key={t.TransactionType} className="px-4 py-2 rounded-xl bg-gray-50 border border-gray-200">
                                    <p className="text-xs text-gray-600">{t.TransactionType} · {t.Count} SI(s)</p>
                                    <p className="text-sm font-bold text-gray-900">₱{fmt(t.Amount)}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="bg-white shadow-sm border border-gray-100 overflow-hidden">
                    <div className="bg-gradient-to-r from-green-600 to-green-500 px-6 py-4">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <DollarSign size={20} />
                            Daily Collection Details
                        </h3>
                        <p className="text-green-100 text-xs mt-1">SIs issued from {shortDate(dateFrom)} to {shortDate(dateTo)}. Cancelled SIs are not included.</p>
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
                        noDataComponent={<EmptyState message="No collections in this period" />}
                    />
                </div>
            </div>
        );
    }

    // ── Aging of Accounts ─────────────────────────────────────────────────────
    if (reportType === 'aging') {
        // A response from another report (still on screen while loading) has no TotalReceivables
        const isAgingData = summary && 'TotalReceivables' in summary;
        const rows = isAgingData ? rowsData : [];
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
            <div key="aging" className="space-y-6">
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
                        <p className="text-green-100 text-xs mt-1">From the installment plans: payments (the Assessment Plan&apos;s installment part and tuition payments) and approved discounts are applied to the oldest due installment first.</p>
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
        );
    }

    // ── Income Statement ──────────────────────────────────────────────────────
    if (reportType === 'income') {
        const isIncomeData = summary && 'NetIncome' in summary;
        const rows = isIncomeData ? rowsData : [];
        const sm = isIncomeData ? summary : {};
        const netIncome = Number(sm.NetIncome || 0);

        return (
            <div key="income" className="space-y-6">
                {isIncomeData && Number(sm.RevenueAccountCount || 0) === 0 && (
                    <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 flex gap-3 text-sm text-amber-800">
                        <AlertTriangle size={20} className="flex-shrink-0" />
                        <p>
                            The Chart of Accounts has no <strong>Revenue</strong> account, so collections are not recorded as income.
                            Add revenue accounts (for example Tuition Fee Revenue, Miscellaneous Fee Revenue) in Chart of Accounts and use them as the
                            credit account of the fees (Transaction Types / Templates).
                        </p>
                    </div>
                )}
                {isIncomeData && !sm.IncludesUnposted && Number(sm.UnpostedJournalCount || 0) > 0 && (
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
                        {sm.UnpostedJournalCount} unposted journal entr{sm.UnpostedJournalCount === 1 ? 'y is' : 'ies are'} not included.
                        Post them in Journal Entry, or tick &quot;Include unposted&quot; and apply the filters again.
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                        <p className="text-sm text-gray-600 font-medium">Net Revenue</p>
                        <p className="text-2xl font-bold text-green-600 mt-1">₱{fmt(sm.NetRevenue)}</p>
                    </div>
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                        <p className="text-sm text-gray-600 font-medium">Total Costs and Expenses</p>
                        <p className="text-2xl font-bold text-gray-900 mt-1">₱{fmt(sm.TotalExpenses)}</p>
                    </div>
                    <div className={`rounded-2xl shadow-sm border p-5 ${netIncome < 0 ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`}>
                        <p className="text-sm text-gray-600 font-medium">{netIncome < 0 ? 'Net Loss' : 'Net Income'}</p>
                        <p className={`text-2xl font-bold mt-1 ${netIncome < 0 ? 'text-red-600' : 'text-green-700'}`}>₱{fmt(Math.abs(netIncome))}</p>
                    </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="bg-gradient-to-r from-green-600 to-green-500 px-6 py-4">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2"><PieChart size={20} /> Income Statement</h3>
                        <p className="text-green-100 text-xs mt-1">
                            For the period {shortDate(dateFrom)} to {shortDate(dateTo)} · {sm.IncludesUnposted ? 'posted and unposted' : 'posted'} journal entries
                            ({Number(sm.PostedJournalCount || 0)} posted{sm.IncludesUnposted ? `, ${Number(sm.UnpostedJournalCount || 0)} unposted` : ''})
                        </p>
                    </div>
                    {rows.length === 0 && !Number(sm.NetIncome) ? (
                        <EmptyState message="No revenue or expense entries in this period" />
                    ) : (
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-6 py-3 text-left">Account</th>
                                    <th className="px-6 py-3 text-right">Amount</th>
                                    <th className="px-6 py-3 text-right w-32">% of Net Revenue</th>
                                </tr>
                            </thead>
                            <tbody>
                                {INCOME_SECTIONS.map((sec) => {
                                    const secRows = rows.filter((r) => r.Section === sec.key);
                                    const secTotal = Number(sm[sec.total] || 0);
                                    return [
                                        (secRows.length > 0 || secTotal !== 0) && (
                                            <tr key={`${sec.key}-head`} className="bg-gray-100">
                                                <td className="px-6 py-2 font-bold text-gray-800" colSpan={3}>{sec.label}</td>
                                            </tr>
                                        ),
                                        ...secRows.map((r) => (
                                            <tr key={`${sec.key}-${r.AccountCode}`} className="border-b border-gray-100">
                                                <td className="px-6 py-2 text-gray-800" style={{ paddingLeft: `${24 + Math.max(0, (Number(r.Level) || 1) - 1) * 12}px` }}>
                                                    <span className="font-mono text-xs text-gray-500 mr-2">{r.AccountCode}</span>{r.AccountName}
                                                </td>
                                                <td className="px-6 py-2 text-right">₱{fmt(r.Amount)}</td>
                                                <td className="px-6 py-2 text-right text-gray-500">{Number(r.Percentage || 0).toFixed(2)}%</td>
                                            </tr>
                                        )),
                                        (secRows.length > 0 || secTotal !== 0) && (
                                            <tr key={`${sec.key}-total`} className="border-b border-gray-200">
                                                <td className="px-6 py-2 text-right text-xs font-semibold text-gray-600">Total {sec.key}</td>
                                                <td className="px-6 py-2 text-right font-semibold">₱{fmt(secTotal)}</td>
                                                <td />
                                            </tr>
                                        ),
                                        sec.after && (
                                            <tr key={`${sec.key}-after`} className={sec.after.field === 'NetIncome' ? 'bg-green-50' : 'bg-white'}>
                                                <td className={`px-6 py-3 font-bold ${sec.after.field === 'NetIncome' ? 'text-green-800' : 'text-gray-900'}`}>{sec.after.label}</td>
                                                <td className={`px-6 py-3 text-right font-bold ${Number(sm[sec.after.field] || 0) < 0 ? 'text-red-600' : 'text-gray-900'}`}>₱{fmt(sm[sec.after.field])}</td>
                                                <td />
                                            </tr>
                                        ),
                                    ];
                                })}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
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
