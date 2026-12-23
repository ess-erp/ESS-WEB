import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Download, Filter, Calendar, DollarSign, BarChart3, PieChart } from 'lucide-react';
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from '../../components/ButtonsComponents/ModalComponent';
import FinancialReportDataTable from '../../components/AccountingComponents/FinancialReportDataTable';
import { fetchFinancialReportForExport } from '../../states/AccountingState/Action';
import { fetchGetSchoolYearListData } from '../../states/SharedState/Action';

// A date as YYYY-MM-DD in local time
const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const todayIso = () => isoDate(new Date());
const monthStartIso = () => { const d = new Date(); return isoDate(new Date(d.getFullYear(), d.getMonth(), 1)); };

// ── CSV export ────────────────────────────────────────────────────────────────
const csvCell = (v) => {
    const s = v == null ? '' : String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const money = (n) => Number(n || 0).toFixed(2);
const dateText = (d) => (d ? isoDate(new Date(d)) : '');
const downloadCsv = (fileName, rows) => {
    const csv = '\ufeff' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');   // BOM so Excel reads ₱ and accents
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
};
const buildCsv = (reportType, data, f) => {
    const s = data?.Summary ?? {};
    const rows = data?.Data ?? [];
    if (reportType === 'daily-collection') {
        return [
            ['Daily Collection Report', `${f.dateFrom} to ${f.dateTo}`],
            [],
            ['Date', 'Cashier', 'SI Numbers', 'SIs', 'Cash', 'Check', 'Bank / Online', 'Total'],
            ...rows.map((r) => [dateText(r.Date), r.CashierName, r.OrRange, r.ReceiptCount, money(r.Cash), money(r.Check), money(r.Bank), money(r.Total)]),
            [],
            ['Total', '', '', s.ReceiptCount, money(s.CashPayments), money(s.CheckPayments), money(s.BankTransfers), money(s.TotalCollections)],
            [],
            ['By transaction type', 'SIs', 'Amount'],
            ...(s.ByType ?? []).map((t) => [t.TransactionType, t.Count, money(t.Amount)]),
        ];
    }
    if (reportType === 'aging') {
        return [
            ['Aging of Accounts Receivable', `As of ${dateText(s.AsOfDate) || f.asOfDate}`, s.SchoolYear ? `SY ${s.SchoolYear}` : 'All school years'],
            [],
            ['Student No.', 'Student', 'Level', 'School Year', 'Current', '1-30 Days', '31-60 Days', '61-90 Days', '90+ Days', 'Total Due', 'Advance / Credit', 'Oldest Due', 'Days Past Due', 'Last Payment'],
            ...rows.map((r) => [r.StudentNumber, r.StudentName, r.Level, r.SchoolYear, money(r.Current), money(r.Days1To30), money(r.Days31To60), money(r.Days61To90), money(r.Days90Plus), money(r.TotalBalance), money(r.AdvanceCredit), dateText(r.OldestDueDate), r.DaysPastDue, dateText(r.LastPaymentDate)]),
            [],
            ['Total', '', '', '', money(s.CurrentAmount), money(s.Days1To30Amount), money(s.Days31To60Amount), money(s.Days61To90Amount), money(s.Days90PlusAmount), money(s.TotalReceivables), money(s.AdvanceCreditAmount)],
        ];
    }
    return [
        ['Income Statement', `${f.dateFrom} to ${f.dateTo}`, s.IncludesUnposted ? 'Posted and unposted entries' : 'Posted entries only'],
        [],
        ['Section', 'Account Code', 'Account', 'Amount', '% of Net Revenue'],
        ...rows.map((r) => [r.Section, r.AccountCode, r.AccountName, money(r.Amount), r.Percentage]),
        [],
        ['Total Revenue', '', '', money(s.TotalRevenue)],
        ['Less: Contra-Revenue', '', '', money(s.ContraRevenue)],
        ['Net Revenue', '', '', money(s.NetRevenue)],
        ['Less: Direct Costs', '', '', money(s.DirectCosts)],
        ['Gross Profit', '', '', money(s.GrossProfit)],
        ['Less: Operating Expenses', '', '', money(s.OperatingExpenses)],
        ['Operating Income', '', '', money(s.OperatingIncome)],
        ['Less: Non-Operating Expenses', '', '', money(s.NonOperatingExpenses)],
        ['Net Income', '', '', money(s.NetIncome)],
    ];
};

const FinancialReports = () => {
    const dispatch = useDispatch();

    useEffect(() => {
        document.title = 'Financial Reports | Accountant';
    }, []);

    const breadcrumbItems = [
        { label: 'Accounting', href: '/accounting/dashboard' },
        { label: 'Financial Reports', href: '/accounting/financial-reports' }
    ];

    // Filters being edited, and the filters of the report on screen (set by Apply Filters or by choosing a report)
    const [selectedReport, setSelectedReport] = useState('daily-collection');
    const [dateFrom, setDateFrom]             = useState(monthStartIso());
    const [dateTo, setDateTo]                 = useState(todayIso());
    // Aging of Accounts is a snapshot: one As of Date, optionally one school year
    const [asOfDate, setAsOfDate]             = useState(todayIso());
    const [calendarId, setCalendarId]         = useState('');
    // Income Statement: posted entries only, or posted and unposted
    const [includeUnposted, setIncludeUnposted] = useState(false);
    const currentFilters = () => ({ dateFrom, dateTo, asOfDate, calendarId, includeUnposted });
    const [applied, setApplied] = useState(() => ({ reportType: 'daily-collection', ...currentFilters(), run: 1 }));
    const [exporting, setExporting] = useState(false);
    const [notice, setNotice] = useState('');

    const isAging = selectedReport === 'aging';
    const isIncome = selectedReport === 'income';
    const schoolYearState = useSelector((s) => s.shared?.schoolYearListState);
    const schoolYears = Array.isArray(schoolYearState?.data) ? schoolYearState.data : [];

    useEffect(() => { dispatch(fetchGetSchoolYearListData()); }, [dispatch]);

    // ── Report type config ──
    const reportTypes = [
        {
            key:         'daily-collection',
            label:       'Daily Collection Report',
            description: 'SIs collected per day and cashier: cash, check and bank / online',
            icon:        DollarSign,
        },
        {
            key:         'aging',
            label:       'Aging of Accounts',
            description: 'Student receivables aged by installment due date, as of a date',
            icon:        BarChart3,
        },
        {
            key:         'income',
            label:       'Income Statement',
            description: 'Revenue, costs and expenses from the journal entries',
            icon:        PieChart,
        },
    ];

    // ── Handlers ──
    const validate = (type) => {
        if (type === 'aging') return asOfDate ? '' : 'Choose the As of Date.';
        if (!dateFrom || !dateTo) return 'Choose the Date From and Date To.';
        if (dateFrom > dateTo) return 'Date From must be on or before Date To.';
        return '';
    };
    const apply = (type) => {
        const problem = validate(type);
        if (problem) { setNotice(problem); return; }
        setApplied((a) => ({ reportType: type, ...currentFilters(), run: a.run + 1 }));
    };
    const handleSelectReport = (key) => {
        setSelectedReport(key);
        const problem = validate(key);
        if (!problem) setApplied((a) => ({ reportType: key, ...currentFilters(), run: a.run + 1 }));
    };

    const handleExport = async () => {
        if (exporting) return;
        const problem = validate(applied.reportType);
        if (problem) { setNotice(problem); return; }
        setExporting(true);
        const res = await fetchFinancialReportForExport(applied.reportType, applied);
        setExporting(false);
        if (!res.ok) { setNotice(res.error || 'Could not export the report.'); return; }
        if (!(res.data?.Data ?? []).length && applied.reportType !== 'income') { setNotice('There is nothing to export for these filters.'); return; }
        const name = applied.reportType === 'aging'
            ? `aging-of-accounts-${applied.asOfDate}.csv`
            : `${applied.reportType === 'income' ? 'income-statement' : 'daily-collection'}-${applied.dateFrom}-to-${applied.dateTo}.csv`;
        downloadCsv(name, buildCsv(applied.reportType, res.data, applied));
    };

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4">
                <div className="mb-4">
                    <Breadcrumb items={breadcrumbItems} />
                    <h2 className="text-sm font-bold text-black mt-2">Financial Report</h2>
                </div>

                <section className="flex items-center justify-center h-[calc(100%-5rem)]">
                    <div className="flex flex-col space-y-4 h-full w-full">
                        <hr className="border-t-1 border-solid border-gray-400 my-6" />
                        <div className="flex justify-center">
                            <h2 className="text-2xl font-bold text-green-500 mt-2">
                                Financial Report
                            </h2>
                        </div>
                        <div className="bg-yellow-50 border border-yellow-400 text-yellow-700 px-4 py-3 rounded relative" role="alert">
                            <strong className="font-bold">Note: </strong>
                            <span className="block sm:inline">Choose a report, set the filters and click Apply Filters. Export downloads the whole report as a CSV file (opens in Excel).</span>
                        </div>

                        <div className="space-y-6">
                            {/* ── Report Type Selector ── */}
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                                <h3 className="text-lg font-bold text-gray-900 mb-4">Select Report Type</h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {reportTypes.map(({ key, label, description, icon: Icon }) => {
                                        const active = selectedReport === key;
                                        return (
                                            <button
                                                key={key}
                                                onClick={() => handleSelectReport(key)}
                                                className={`flex flex-col items-start p-5 rounded-xl border-2 transition-all text-left ${
                                                    active
                                                        ? 'border-green-600 bg-green-50 shadow-md'
                                                        : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
                                                }`}
                                            >
                                                <div className={`p-3 rounded-lg mb-3 ${active ? 'bg-green-100' : 'bg-gray-100'}`}>
                                                    <Icon size={24} className={active ? 'text-green-600' : 'text-gray-600'} />
                                                </div>
                                                <h4 className="font-bold text-gray-900 mb-1">{label}</h4>
                                                <p className="text-sm text-gray-600">{description}</p>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* ── Filters ── */}
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    <Filter size={20} />
                                    Report Filters
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {isAging ? (
                                    <>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">As of Date</label>
                                        <div className="relative">
                                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                            <input
                                                type="date"
                                                value={asOfDate}
                                                max={todayIso()}
                                                onChange={(e) => setAsOfDate(e.target.value || todayIso())}
                                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">School Year</label>
                                        <select
                                            value={calendarId}
                                            onChange={(e) => setCalendarId(e.target.value)}
                                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                        >
                                            <option value="">All School Years</option>
                                            {schoolYears.map((sy) => (
                                                <option key={sy.CalendarId ?? sy.calendarId} value={sy.CalendarId ?? sy.calendarId}>{sy.SchoolYear ?? sy.schoolYear}</option>
                                            ))}
                                        </select>
                                    </div>
                                    </>
                                    ) : (
                                    <>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Date From</label>
                                        <div className="relative">
                                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                            <input
                                                type="date"
                                                value={dateFrom}
                                                onChange={(e) => setDateFrom(e.target.value)}
                                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Date To</label>
                                        <div className="relative">
                                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                            <input
                                                type="date"
                                                value={dateTo}
                                                onChange={(e) => setDateTo(e.target.value)}
                                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                            />
                                        </div>
                                        {isIncome && (
                                            <label className="flex items-center gap-2 mt-2 text-xs text-gray-700">
                                                <input type="checkbox" checked={includeUnposted} onChange={(e) => setIncludeUnposted(e.target.checked)} className="w-4 h-4 accent-green-600" />
                                                Include unposted (pending) journal entries
                                            </label>
                                        )}
                                    </div>
                                    </>
                                    )}
                                    <div className="flex items-end gap-2">
                                        <button
                                            onClick={() => apply(selectedReport)}
                                            className="flex-1 bg-green-600 text-white py-2.5 rounded-lg font-semibold hover:bg-green-700 transition flex items-center justify-center gap-2 shadow-sm"
                                        >
                                            <Filter size={18} />
                                            Apply Filters
                                        </button>
                                        <button
                                            onClick={handleExport}
                                            disabled={exporting}
                                            className="flex-1 bg-white border-2 border-green-600 text-green-600 py-2.5 rounded-lg font-semibold hover:bg-green-50 transition flex items-center justify-center gap-2 disabled:opacity-60"
                                        >
                                            <Download size={18} />
                                            {exporting ? 'Exporting...' : 'Export'}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* ── Report ── */}
                            <FinancialReportDataTable
                                reportType={applied.reportType}
                                dateFrom={applied.dateFrom}
                                dateTo={applied.dateTo}
                                asOfDate={applied.asOfDate}
                                calendarId={applied.calendarId}
                                includeUnposted={applied.includeUnposted}
                                run={applied.run}
                            />
                        </div>
                    </div>
                </section>

                <ModalComponent
                    isOpen={!!notice}
                    onClose={() => setNotice('')}
                    title="Financial Reports"
                    body={<p className="text-sm text-gray-700 text-center">{notice}</p>}
                    buttons={[{ label: 'OK', type: 'yellow', onClick: () => setNotice('') }]}
                />
        </div>
    );
};

export default FinancialReports;
