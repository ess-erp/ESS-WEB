import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Search, TrendingUp, TrendingDown, Scale, RefreshCw, Download, Eye } from 'lucide-react';
import DataTable from 'react-data-table-component';
import { fetchGeneralLedger, fetchGeneralLedgerDetail, fetchGetCoaFlatData } from '../../states/AccountingState/Action';
import { fetchGetSchoolYearListData } from '../../states/SharedState/Action';
import SearchableSelect from '../ButtonsComponents/SearchableSelect';
import ModalComponent from '../ButtonsComponents/ModalComponent';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) =>
    Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ─── Custom Table Styles ──────────────────────────────────────────────────────
const customStyles = {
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
            minHeight: '52px',
            '&:hover': { backgroundColor: '#f0fdf4' },
        },
    },
    cells: { style: { paddingLeft: '16px', paddingRight: '16px', fontSize: '13px' } },
};

const GeneralLedgerDataTable = () => {
    const dispatch = useDispatch();
    const { generalLedgerState, coaFlatState } = useSelector((state) => state.accounting);
    // The school year list lives in the shared state; the accounting state has no such key
    // (reading it from state.accounting made this page crash with "reading 'data'")
    const schoolYearListState = useSelector((state) => state.shared?.schoolYearListState);

    // Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedSchoolYear, setSelectedSchoolYear] = useState(null);
    const [selectedAccount, setSelectedAccount] = useState(null);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    
    // View details modal
    const [viewOpen, setViewOpen] = useState(false);
    const [viewLoading, setViewLoading] = useState(false);
    const [viewDetail, setViewDetail] = useState(null);
    const [viewError, setViewError] = useState('');

    const handleView = async (journalId) => {
        setViewOpen(true);
        setViewLoading(true);
        setViewDetail(null);
        setViewError('');
        const res = await dispatch(fetchGeneralLedgerDetail(journalId));
        if (res?.ok) setViewDetail(res.data);
        else setViewError(res?.err || 'Unable to load the journal entry.');
        setViewLoading(false);
    };

    // Pagination
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    // Bumped by Search and Reset so the list reloads with the current search text
    const [reloadKey, setReloadKey] = useState(0);

    // Load the two dropdown lists once
    useEffect(() => {
        dispatch(fetchGetSchoolYearListData());
        dispatch(fetchGetCoaFlatData());
    }, [dispatch]);

    // Fetch data on mount and when a filter, the page or a reload request changes
    useEffect(() => {
        loadData();
    }, [page, pageSize, selectedSchoolYear, selectedAccount, startDate, endDate, reloadKey]);

    const loadData = () => {
        dispatch(
            fetchGeneralLedger(
                page,
                pageSize,
                searchQuery || '',
                selectedSchoolYear?.value || null,
                selectedAccount?.value || null,
                startDate || null,
                endDate || null
            )
        );
    };

    const handleSearch = () => {
        setPage(1);
        setReloadKey((k) => k + 1);
    };

    const handleReset = () => {
        setSearchQuery('');
        setSelectedAccount(null);
        setStartDate('');
        setEndDate('');
        setPage(1);
        setReloadKey((k) => k + 1);
    };

    const handleExport = () => {
        // TODO: Implement export to Excel functionality
        alert('Export coming soon.');
    };

    // School year options: the shared school calendar list (CalendarId / SchoolYear)
    const schoolYearRows = Array.isArray(schoolYearListState?.data) ? schoolYearListState.data : [];
    const schoolYearOptions = schoolYearRows.map((sy) => ({
        value: sy.CalendarId ?? sy.calendarId,
        label: sy.SchoolYear ?? sy.schoolYear,
    }));

    // Account options: the chart of accounts, same fields CreditCoaDropdown uses
    const coaRows = Array.isArray(coaFlatState?.data) ? coaFlatState.data : [];
    const accountOptions = coaRows.map((acc) => ({
        value: acc.coaChildId ?? acc.CoaChildId,
        label: `${acc.accountCode ?? acc.AccountCode} - ${acc.accountName ?? acc.AccountName}`,
    }));

    // Running balances are computed by the server, per account
    const totalRecords = generalLedgerState.totalRecords || 0;

    // Summary from Redux state
    const summary = generalLedgerState.summary || {};
    const totalDebit = summary.totalDebit ?? summary.totalDebits ?? 0;
    const totalCredit = summary.totalCredit ?? summary.totalCredits ?? 0;
    const netChange = summary.netChange ?? summary.netBalance ?? 0;
    const entryCount = summary.entryCount ?? 0;
    const period = generalLedgerState.period || {};
    const toInput = (d) => (d ? String(d).slice(0, 10) : undefined);
    // No year picked yet: show the active year the server resolved
    const yearValue = selectedSchoolYear || schoolYearOptions.find((o) => o.value === period.schoolYearId) || null;

    // Columns
    const columns = [
        {
            name: 'Date',
            selector: (r) => r.EntryDate || r.entry_date,
            sortable: true,
            width: '120px',
            cell: (r) => {
                const date = r.EntryDate || r.entry_date;
                if (!date) return '—';
                return new Date(date).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
            },
        },
        {
            name: 'Account Code',
            selector: (r) => r.AccountCode || r.account_code,
            sortable: true,
            width: '130px',
            cell: (r) => (
                <span className="font-mono text-xs font-bold">
                    {r.AccountCode || r.account_code || '—'}
                </span>
            ),
        },
        {
            name: 'Account Title',
            selector: (r) => r.AccountTitle || r.account_title,
            sortable: true,
            grow: 2,
            wrap: true,
        },
        {
            name: 'Reference',
            selector: (r) => r.Reference || r.reference,
            sortable: true,
            width: '140px',
        },
        {
            name: 'Description',
            selector: (r) => r.Description || r.description,
            sortable: true,
            grow: 2,
            wrap: true,
        },
        {
            name: 'Debit',
            selector: (r) => Number(r.Debit || r.debit || 0),
            sortable: true,
            width: '140px',
            right: true,
            cell: (r) => {
                const val = r.Debit || r.debit;
                return val ? (
                    <span className="text-blue-600 font-semibold">₱{fmt(val)}</span>
                ) : '—';
            },
        },
        {
            name: 'Credit',
            selector: (r) => Number(r.Credit || r.credit || 0),
            sortable: true,
            width: '140px',
            right: true,
            cell: (r) => {
                const val = r.Credit || r.credit;
                return val ? (
                    <span className="text-green-600 font-semibold">₱{fmt(val)}</span>
                ) : '—';
            },
        },
        {
            name: 'Running Balance',
            selector: (r) => r.RunningBalance,
            sortable: false,
            width: '160px',
            right: true,
            cell: (r) => (
                <span className="font-bold text-gray-900">₱{fmt(r.RunningBalance)}</span>
            ),
        },
        {
            name: 'View',
            width: '80px',
            center: true,
            cell: (r) =>
                r.IsOpeningBalance || !r.JournalId ? null : (
                    <button
                        onClick={() => handleView(r.JournalId)}
                        title="View details"
                        className="p-2 rounded-lg text-green-700 hover:bg-green-100 transition-colors"
                    >
                        <Eye size={18} />
                    </button>
                ),
        },
    ];

    const statusClass = (s) =>
        s === 'POSTED' ? 'bg-green-100 text-green-700' : s === 'CANCELLED' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700';
    const fmtDate = (d) => (d ? new Date(d).toLocaleString('en-PH', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
    const Field = ({ label, children }) => (
        <div><span className="text-gray-500">{label}</span><div className="font-semibold">{children}</div></div>
    );

    const detailBody = viewLoading ? (
        <div className="py-10 flex flex-col items-center">
            <RefreshCw className="animate-spin text-green-600 mb-2" size={28} />
            <p className="text-gray-600 text-sm">Loading journal entry...</p>
        </div>
    ) : viewError ? (
        <p className="text-red-600 text-sm py-6">{viewError}</p>
    ) : viewDetail ? (
        <div className="text-left text-sm space-y-4">
            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                <Field label="Reference">{viewDetail.Reference}</Field>
                <Field label="Status">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusClass(viewDetail.Status)}`}>{viewDetail.Status}</span>
                </Field>
                <Field label={viewDetail.PartyType || 'Name'}>{viewDetail.PartyName || '—'}</Field>
                <Field label="School Year">{viewDetail.SchoolYear || '—'}</Field>
                <Field label="Prepared By">{viewDetail.CreatedBy || '—'}</Field>
                <Field label="Date Created">{fmtDate(viewDetail.DateCreated)}</Field>
                <Field label={viewDetail.Status === 'CANCELLED' ? 'Cancelled By' : 'Posted By'}>{viewDetail.PostedBy || '—'}</Field>
                <Field label={viewDetail.Status === 'CANCELLED' ? 'Date Cancelled' : 'Date Posted'}>{fmtDate(viewDetail.DatePosted)}</Field>
            </div>
            <div className="border border-gray-200 rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                    <thead className="bg-green-600 text-white uppercase">
                        <tr>
                            <th className="px-3 py-2 text-left">Account</th>
                            <th className="px-3 py-2 text-right">Debit</th>
                            <th className="px-3 py-2 text-right">Credit</th>
                        </tr>
                    </thead>
                    <tbody>
                        {viewDetail.Lines.map((l, i) => (
                            <tr key={i} className={`border-t border-gray-100 ${l.IsReversal ? 'bg-red-50' : ''}`}>
                                <td className="px-3 py-2">
                                    <span className="font-mono font-bold">{l.AccountCode}</span> {l.AccountTitle}
                                    {l.IsReversal && <span className="ml-2 text-red-600 font-semibold">(reversal)</span>}
                                    {l.Remarks && <p className="text-gray-500">{l.Remarks}</p>}
                                </td>
                                <td className="px-3 py-2 text-right">{l.Debit ? `₱${fmt(l.Debit)}` : '—'}</td>
                                <td className="px-3 py-2 text-right">{l.Credit ? `₱${fmt(l.Credit)}` : '—'}</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot className="bg-gray-50 font-bold">
                        <tr className="border-t border-gray-200">
                            <td className="px-3 py-2">Total</td>
                            <td className="px-3 py-2 text-right">₱{fmt(viewDetail.TotalDebit)}</td>
                            <td className="px-3 py-2 text-right">₱{fmt(viewDetail.TotalCredit)}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    ) : null;

    return (
        <div className="w-full space-y-4">
            <ModalComponent
                isOpen={viewOpen}
                onClose={() => setViewOpen(false)}
                title="Journal Entry Details"
                body={detailBody}
                size="w-full max-w-2xl"
                maxHeight="85vh"
                buttons={[{ label: 'Close', type: 'blue', onClick: () => setViewOpen(false) }]}
            />

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div 
                    className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm"
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs text-gray-600 mb-1 uppercase font-semibold">Total Entries</p>
                            <h3 className="text-2xl font-bold text-gray-900">{entryCount.toLocaleString()}</h3>
                        </div>
                        <div className="bg-blue-100 rounded-full p-3">
                            <Search size={24} className="text-blue-600" />
                        </div>
                    </div>
                </div>

                <div 
                    className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm"
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs text-gray-600 mb-1 uppercase font-semibold">Total Debit</p>
                            <h3 className="text-2xl font-bold text-blue-600">₱{fmt(totalDebit)}</h3>
                        </div>
                        <div className="bg-blue-100 rounded-full p-3">
                            <TrendingUp size={24} className="text-blue-600" />
                        </div>
                    </div>
                </div>

                <div 
                    className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm"
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs text-gray-600 mb-1 uppercase font-semibold">Total Credit</p>
                            <h3 className="text-2xl font-bold text-green-600">₱{fmt(totalCredit)}</h3>
                        </div>
                        <div className="bg-green-100 rounded-full p-3">
                            <TrendingDown size={24} className="text-green-600" />
                        </div>
                    </div>
                </div>

                <div 
                    className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm"
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs text-gray-600 mb-1 uppercase font-semibold">Net Change</p>
                            <h3 className={`text-2xl font-bold ${netChange >= 0 ? 'text-gray-900' : 'text-red-600'}`}>
                                ₱{fmt(netChange)}
                            </h3>
                        </div>
                        <div className="bg-purple-100 rounded-full p-3">
                            <Scale size={24} className="text-purple-600" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div 
                className="bg-green-600 text-white rounded-t-2xl p-5"
            >
                <h3 className="font-bold text-lg flex items-center gap-2">
                    <Search size={20} />
                    General Ledger Entries
                </h3>
                <p className="text-green-100 text-sm mt-1">
                    Statement of all accounting entries with filters
                </p>
            </div>

            {/* Search & Filters */}
            <div 
                className="bg-white rounded-b-2xl border border-gray-200 shadow-sm p-6 space-y-4"
            >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    {/* Search */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-2">Search</label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                                placeholder="By reference, description..."
                                className="pl-10 w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                            />
                        </div>
                    </div>

                    {/* School Year */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-2">School Year</label>
                        <SearchableSelect
                            options={schoolYearOptions}
                            value={yearValue}
                            onChange={(o) => { setSelectedSchoolYear(o); setStartDate(''); setEndDate(''); setPage(1); }}
                            placeholder="School Year"
                        />
                    </div>

                    {/* Account */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-2">Account</label>
                        <SearchableSelect
                            options={accountOptions}
                            value={selectedAccount}
                            onChange={setSelectedAccount}
                            placeholder="All Accounts"
                        />
                    </div>

                    {/* Start Date */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-2">Start Date</label>
                        <input
                            type="date"
                            value={startDate}
                            min={toInput(period.startDate)}
                            max={toInput(period.endDate)}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        />
                    </div>

                    {/* End Date */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-2">End Date</label>
                        <input
                            type="date"
                            value={endDate}
                            min={toInput(period.startDate)}
                            max={toInput(period.endDate)}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        />
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                    <button
                        onClick={handleSearch}
                        disabled={generalLedgerState.loading}
                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition-colors"
                    >
                        <RefreshCw size={16} className={generalLedgerState.loading ? 'animate-spin' : ''} />
                        Search
                    </button>
                    <button
                        onClick={handleReset}
                        className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white text-sm font-semibold rounded-lg hover:bg-gray-700 transition-colors"
                    >
                        Reset Filters
                    </button>
                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors ml-auto"
                    >
                        <Download size={16} />
                        Export to Excel
                    </button>
                </div>
            </div>

            {/* Data Table */}
            <div 
                className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
            >
                <DataTable
                    columns={columns}
                    data={generalLedgerState.data || []}
                    conditionalRowStyles={[{ when: (r) => r.IsOpeningBalance, style: { backgroundColor: '#f3f4f6', fontStyle: 'italic', fontWeight: 600 } }]}
                    customStyles={customStyles}
                    progressPending={generalLedgerState.loading}
                    progressComponent={
                        <div className="py-12 flex flex-col items-center">
                            <RefreshCw className="animate-spin text-green-600 mb-2" size={32} />
                            <p className="text-gray-600">Loading general ledger entries...</p>
                        </div>
                    }
                    noDataComponent={
                        <div className="py-12 text-center text-gray-500">
                            <p>No general ledger entries found</p>
                            <p className="text-xs text-gray-400 mt-1">Try adjusting your filters</p>
                        </div>
                    }
                    pagination
                    paginationServer
                    paginationTotalRows={totalRecords}
                    paginationPerPage={pageSize}
                    paginationRowsPerPageOptions={[10, 25, 50, 100]}
                    onChangePage={(newPage) => setPage(newPage)}
                    onChangeRowsPerPage={(newPageSize) => {
                        setPageSize(newPageSize);
                        setPage(1);
                    }}
                    paginationComponentOptions={{
                        rowsPerPageText: 'Rows per page:',
                        rangeSeparatorText: 'of',
                    }}
                />
            </div>
        </div>
    );
};

export default GeneralLedgerDataTable;
