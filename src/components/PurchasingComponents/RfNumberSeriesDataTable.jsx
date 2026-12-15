import { useState, useEffect, useCallback, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Search, X, Eye, Plus, Hash, CheckCircle, XCircle, CalendarDays } from 'lucide-react';
import DataTable from 'react-data-table-component';
import ModalComponent from '../ButtonsComponents/ModalComponent';
import SearchableSelect from '../ButtonsComponents/SearchableSelect';
import {
    fetchGetRfNumberSeriesData,
    createRfNumberSeriesData,
    fetchRfSeriesOptions,
} from '../../states/PurchasingState/Action';

// RF number series (RfSeriesTable): a range of RF numbers assigned to one Purchasing Staff / Purchasing Head
// for one school year (School Calendar). Only the Purchasing Head and Super Admin can create a series.

const STATUS_OPTIONS = [
    { value: '', label: 'All Status' },
    { value: 'Active', label: 'Active' },
    { value: 'Inactive', label: 'Inactive' },
];

const EMPTY_FORM = { calendar: null, user: null, startNumber: '', endNumber: '', remarks: '' };
const MAX_NUMBER = 9999999999;

const formatNumber = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString('en-PH'));
const formatDate = (d) => (d ? new Date(d).toLocaleDateString('en-PH') : '—');

const StatusBadge = ({ status }) => {
    const isActive = status === 'Active';
    return (
        <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit ${
            isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
        }`}>
            {isActive ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
            {status}
        </span>
    );
};

const customStyles = {
    headRow: {
        style: {
            backgroundColor: '#059669', color: '#ffffff', fontSize: '11px', fontWeight: '700',
            textTransform: 'uppercase', minHeight: '48px',
        },
    },
    headCells: { style: { paddingLeft: '14px', paddingRight: '14px' } },
    rows: { style: { minHeight: '60px', '&:hover': { backgroundColor: '#f0fdf4', cursor: 'pointer' } } },
    cells: { style: { paddingLeft: '14px', paddingRight: '14px' } },
};

// Validates the create form; returns { field: message }
const validate = (form) => {
    const errors = {};
    const start = Number(form.startNumber);
    const end = Number(form.endNumber);
    if (!form.calendar) errors.calendar = 'School calendar is required.';
    if (!form.user) errors.user = 'Assigned purchasing user is required.';
    if (form.startNumber === '' || !Number.isInteger(start) || start <= 0) errors.startNumber = 'Enter a whole number greater than 0.';
    if (form.endNumber === '' || !Number.isInteger(end) || end <= 0) errors.endNumber = 'Enter a whole number greater than 0.';
    else if (end > MAX_NUMBER) errors.endNumber = 'End number is too large.';
    else if (!errors.startNumber && end < start) errors.endNumber = 'End number must be equal to or greater than the start number.';
    if (form.remarks.length > 255) errors.remarks = 'Remarks can be at most 255 characters.';
    return errors;
};

const RfNumberSeriesDataTable = () => {
    const dispatch = useDispatch();
    const { loading = false, data: listResponse, error = '' } = useSelector((s) => s.purchasing?.rfNumberSeriesState || {});
    const seriesList = Array.isArray(listResponse?.data) ? listResponse.data : [];
    const totalRecords = listResponse?.totalRecords ?? 0;

    // ── Table state ──────────────────────────────────────────────────────────
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState(null);
    const [calendarFilter, setCalendarFilter] = useState(null);

    // ── Dropdown options (school calendars, purchasing users) ────────────────
    const [options, setOptions] = useState({ calendars: [], employees: [] });
    const [optionsLoading, setOptionsLoading] = useState(true);

    // ── Modals ───────────────────────────────────────────────────────────────
    const [viewSeries, setViewSeries] = useState(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [result, setResult] = useState({ open: false, success: false, message: '' });

    const [form, setForm] = useState(EMPTY_FORM);
    const [formErrors, setFormErrors] = useState({});

    const calendarOptions = useMemo(
        () => options.calendars.map((c) => ({
            value: c.CalendarId,
            label: `${c.SchoolYear || `Calendar ${c.CalendarId}`}${c.IsCurrent ? ' (current)' : ''}`,
        })),
        [options.calendars]
    );
    const userOptions = useMemo(
        () => options.employees.map((u) => ({
            value: u.UserId,
            label: `${u.Name}${u.EmployeeNumber ? ` (${u.EmployeeNumber})` : ''} — ${u.Role}`,
        })),
        [options.employees]
    );

    const fetchData = useCallback(() => {
        dispatch(fetchGetRfNumberSeriesData(page, pageSize, search, statusFilter?.value || '', calendarFilter?.value || ''));
    }, [dispatch, page, pageSize, search, statusFilter, calendarFilter]);

    useEffect(() => { fetchData(); }, [fetchData]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            const res = await fetchRfSeriesOptions();
            if (cancelled) return;
            setOptionsLoading(false);
            if (res.ok) {
                // The API keeps C# property names (PascalCase)
                setOptions({
                    calendars: res.data.Calendars || res.data.calendars || [],
                    employees: res.data.Employees || res.data.employees || [],
                });
            } else {
                setResult({ open: true, success: false, message: res.error || 'Could not load the school calendars and employees.' });
            }
        })();
        return () => { cancelled = true; };
    }, []);

    // ── Handlers ─────────────────────────────────────────────────────────────
    const openCreate = () => {
        const current = options.calendars.find((c) => c.IsCurrent);
        const preset = current ? calendarOptions.find((o) => o.value === current.CalendarId) : null;
        setForm({ ...EMPTY_FORM, calendar: preset || null });
        setFormErrors({});
        setCreateOpen(true);
    };

    const setField = (field, value) => {
        setForm((f) => ({ ...f, [field]: value }));
        setFormErrors((e) => ({ ...e, [field]: undefined }));
    };

    // Numbers only (no signs, decimals or exponents)
    const setNumberField = (field, raw) => setField(field, raw.replace(/\D/g, '').slice(0, 10));

    const handleReview = () => {
        const errors = validate(form);
        setFormErrors(errors);
        if (Object.keys(errors).length > 0) {
            setResult({ open: true, success: false, message: `Please complete the form: ${Object.values(errors).join(' ')}` });
            return;
        }
        setConfirmOpen(true);
    };

    const handleSave = async () => {
        if (saving) return;
        setSaving(true);
        const res = await dispatch(createRfNumberSeriesData({
            CalendarId: form.calendar.value,
            AssignedUserId: form.user.value,
            StartNumber: Number(form.startNumber),
            EndNumber: Number(form.endNumber),
            Remarks: form.remarks.trim() || null,
        }));
        setSaving(false);
        setConfirmOpen(false);
        if (res.ok) {
            setCreateOpen(false);
            setResult({ open: true, success: true, message: res.data?.message || 'The RF series was created.' });
            setPage(1);
            fetchData();
        } else {
            // Keep the create modal open so the user can fix the range
            setResult({ open: true, success: false, message: res.error || 'Could not create the RF series.' });
        }
    };

    const rangeSize = (() => {
        const start = Number(form.startNumber);
        const end = Number(form.endNumber);
        return form.startNumber && form.endNumber && end >= start ? end - start + 1 : null;
    })();

    // ── Columns ──────────────────────────────────────────────────────────────
    const columns = [
        {
            name: 'School Year',
            selector: (r) => r.SchoolYear,
            sortable: true,
            minWidth: '120px',
            cell: (r) => <span className="text-sm font-semibold text-gray-900">{r.SchoolYear || '—'}</span>,
        },
        {
            name: 'Assigned To',
            selector: (r) => r.AssignedUserName,
            sortable: true,
            minWidth: '180px',
            grow: 2,
            cell: (r) => <span className="text-sm font-medium text-gray-900">{r.AssignedUserName || '—'}</span>,
        },
        {
            name: 'Start No.',
            selector: (r) => r.StartNumber,
            sortable: true,
            minWidth: '110px',
            cell: (r) => <span className="font-mono text-sm font-semibold">{formatNumber(r.StartNumber)}</span>,
        },
        {
            name: 'End No.',
            selector: (r) => r.EndNumber,
            sortable: true,
            minWidth: '110px',
            cell: (r) => <span className="font-mono text-sm font-semibold">{formatNumber(r.EndNumber)}</span>,
        },
        {
            name: 'Next No.',
            selector: (r) => r.NextNumber,
            minWidth: '110px',
            cell: (r) => (
                <span className="font-mono text-sm text-green-700 font-semibold">
                    {r.RemainingCount > 0 ? formatNumber(r.NextNumber) : 'Used up'}
                </span>
            ),
        },
        {
            name: 'Remaining',
            selector: (r) => r.RemainingCount,
            minWidth: '100px',
            omit: window.innerWidth < 1280,
            cell: (r) => <span className="text-sm">{formatNumber(r.RemainingCount)}</span>,
        },
        {
            name: 'Status',
            selector: (r) => r.ActiveStatus,
            sortable: true,
            center: true,
            minWidth: '110px',
            cell: (r) => <StatusBadge status={r.ActiveStatus} />,
        },
        {
            name: 'Date Created',
            selector: (r) => r.DateCreated,
            sortable: true,
            minWidth: '120px',
            omit: window.innerWidth < 1024,
            cell: (r) => <span className="text-sm">{formatDate(r.DateCreated)}</span>,
        },
        {
            name: 'Action',
            button: true,
            cell: (r) => (
                <button
                    onClick={() => setViewSeries(r)}
                    className="text-blue-600 hover:text-blue-800 p-2 rounded-lg hover:bg-blue-50 transition-colors"
                    title="View Details"
                >
                    <Eye className="w-4 h-4" />
                </button>
            ),
        },
    ];

    const inputClass = (hasError) =>
        `w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400 ${
            hasError ? 'border-red-400' : 'border-gray-300'
        }`;

    const Detail = ({ label, value, mono }) => (
        <div>
            <p className="text-xs text-gray-500 font-medium">{label}</p>
            <p className={`text-sm font-semibold text-gray-900 ${mono ? 'font-mono' : ''}`}>{value ?? '—'}</p>
        </div>
    );

    return (
        <div className="w-full pt-2">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                {/* Header */}
                <div className="bg-gradient-to-r from-green-600 to-green-500 px-4 sm:px-6 py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                            <Hash size={20} /> RF Number Series
                        </h2>
                        <p className="text-green-100 text-xs sm:text-sm mt-1">
                            RF number ranges assigned to employees per school year
                        </p>
                    </div>
                    <button
                        onClick={openCreate}
                        disabled={optionsLoading}
                        className="flex items-center justify-center gap-2 bg-white text-green-700 font-semibold text-sm px-4 py-2.5 rounded-lg hover:bg-green-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        <Plus size={16} /> New Series
                    </button>
                </div>

                {/* Filters */}
                <div className="border-b border-gray-200 bg-gray-50 px-4 sm:px-6 py-3 sm:py-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                        <div className="relative md:col-span-2">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                            <input
                                type="text"
                                placeholder="Search by purchasing user, school year, number, remarks..."
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                            />
                        </div>
                        <SearchableSelect
                            options={[{ value: '', label: 'All School Years' }, ...calendarOptions]}
                            value={calendarFilter}
                            onChange={(opt) => { setCalendarFilter(opt?.value ? opt : null); setPage(1); }}
                            placeholder="School year..."
                            isLoading={optionsLoading}
                            showSearchIcon={false}
                        />
                        <SearchableSelect
                            options={STATUS_OPTIONS}
                            value={statusFilter}
                            onChange={(opt) => { setStatusFilter(opt?.value ? opt : null); setPage(1); }}
                            placeholder="Status..."
                            showSearchIcon={false}
                        />
                    </div>
                    {(search || statusFilter || calendarFilter) && (
                        <button
                            onClick={() => { setSearch(''); setStatusFilter(null); setCalendarFilter(null); setPage(1); }}
                            className="mt-3 flex items-center gap-1.5 px-3 py-1.5 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-medium hover:bg-red-100"
                        >
                            <X size={14} /> Clear filters
                        </button>
                    )}
                </div>

                {error && (
                    <div className="mx-4 sm:mx-6 mt-4 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg flex items-center justify-between">
                        <span>Could not load the RF series: {error}</span>
                        <button onClick={fetchData} className="font-semibold hover:underline">Retry</button>
                    </div>
                )}

                <DataTable
                    columns={columns}
                    data={seriesList}
                    progressPending={loading}
                    pagination
                    paginationServer
                    paginationTotalRows={totalRecords}
                    paginationDefaultPage={page}
                    onChangePage={(p) => setPage(p)}
                    onChangeRowsPerPage={(size, p) => { setPageSize(size); setPage(p); }}
                    onRowClicked={(r) => setViewSeries(r)}
                    highlightOnHover
                    pointerOnHover
                    responsive
                    customStyles={customStyles}
                    noDataComponent={
                        <div className="py-12 text-center px-4">
                            <Hash className="mx-auto text-gray-300 mb-3" size={44} />
                            <p className="text-gray-500 font-medium">No RF series yet</p>
                            <p className="text-gray-400 text-sm mt-1">Click "New Series" to create an RF number series and assign it to an employee.</p>
                        </div>
                    }
                />
            </div>

            {/* View */}
            <ModalComponent
                isOpen={!!viewSeries}
                onClose={() => setViewSeries(null)}
                title={<span className="font-bold text-base sm:text-lg text-gray-900">RF Series Details</span>}
                size="w-[95vw] max-w-2xl"
                body={viewSeries && (
                    <div className="grid grid-cols-2 gap-4 p-4">
                        <Detail label="School Year" value={viewSeries.SchoolYear} />
                        <div>
                            <p className="text-xs text-gray-500 font-medium">Status</p>
                            <StatusBadge status={viewSeries.ActiveStatus} />
                        </div>
                        <Detail label="Assigned To" value={viewSeries.AssignedUserName} />
                        <Detail label="Created By" value={viewSeries.CreatedByName} />
                        <Detail label="Start Number" value={formatNumber(viewSeries.StartNumber)} mono />
                        <Detail label="End Number" value={formatNumber(viewSeries.EndNumber)} mono />
                        <Detail label="Next Number" value={viewSeries.RemainingCount > 0 ? formatNumber(viewSeries.NextNumber) : 'Used up'} mono />
                        <Detail label="Used / Remaining" value={`${formatNumber(viewSeries.UsedCount)} / ${formatNumber(viewSeries.RemainingCount)}`} />
                        <Detail label="Date Created" value={formatDate(viewSeries.DateCreated)} />
                        <div className="col-span-2">
                            <Detail label="Remarks" value={viewSeries.Remarks || '—'} />
                        </div>
                    </div>
                )}
                buttons={[{ label: 'Close', type: 'blue', onClick: () => setViewSeries(null) }]}
            />

            {/* Create */}
            <ModalComponent
                isOpen={createOpen}
                onClose={() => !saving && setCreateOpen(false)}
                title={
                    <span className="font-bold text-base sm:text-lg text-gray-900 flex items-center gap-2">
                        <Plus size={18} /> New RF Series
                    </span>
                }
                size="w-[95vw] max-w-2xl"
                body={
                    <div className="p-4 space-y-4 text-left">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <SearchableSelect
                                    label="School Calendar"
                                    required
                                    options={calendarOptions}
                                    value={form.calendar}
                                    onChange={(opt) => setField('calendar', opt)}
                                    placeholder="Select school year..."
                                    isLoading={optionsLoading}
                                    noOptionsMessage="No school calendar found. Add one in SRU > School Calendar."
                                    errors={!!formErrors.calendar}
                                    errorMessage={formErrors.calendar}
                                />
                            </div>
                            <div>
                                <SearchableSelect
                                    label="Assign To (Employee)"
                                    required
                                    options={userOptions}
                                    value={form.user}
                                    onChange={(opt) => setField('user', opt)}
                                    placeholder="Search employee name or number..."
                                    isLoading={optionsLoading}
                                    noOptionsMessage="No employee with an active user account found."
                                    errors={!!formErrors.user}
                                    errorMessage={formErrors.user}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Start Number <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    value={form.startNumber}
                                    onChange={(e) => setNumberField('startNumber', e.target.value)}
                                    placeholder="e.g. 155001"
                                    className={inputClass(!!formErrors.startNumber)}
                                />
                                {formErrors.startNumber && <p className="text-xs text-red-600 mt-1">{formErrors.startNumber}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    End Number <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    value={form.endNumber}
                                    onChange={(e) => setNumberField('endNumber', e.target.value)}
                                    placeholder="e.g. 155500"
                                    className={inputClass(!!formErrors.endNumber)}
                                />
                                {formErrors.endNumber && <p className="text-xs text-red-600 mt-1">{formErrors.endNumber}</p>}
                            </div>
                        </div>
                        {rangeSize !== null && (
                            <p className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2 flex items-center gap-2">
                                <CalendarDays size={14} /> {formatNumber(rangeSize)} RF numbers. The first RF number given out will be {formatNumber(Number(form.startNumber))}.
                            </p>
                        )}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
                            <textarea
                                rows={2}
                                maxLength={255}
                                value={form.remarks}
                                onChange={(e) => setField('remarks', e.target.value)}
                                placeholder="Optional"
                                className={inputClass(!!formErrors.remarks)}
                            />
                            {formErrors.remarks && <p className="text-xs text-red-600 mt-1">{formErrors.remarks}</p>}
                        </div>
                    </div>
                }
                buttons={[
                    { label: 'Cancel', type: 'red', disabled: saving, onClick: () => setCreateOpen(false) },
                    { label: 'Save Series', type: 'green', disabled: saving, closeOnClick: false, onClick: handleReview },
                ]}
            />

            {/* Confirm */}
            <ModalComponent
                isOpen={confirmOpen}
                onClose={() => !saving && setConfirmOpen(false)}
                title="Warning"
                body={
                    <div className="p-4 text-sm text-gray-700 space-y-1 text-left">
                        <p className="text-center font-semibold text-gray-900 mb-3">Are you sure you want to create this RF series?</p>
                        <p><span className="font-semibold">School year:</span> {form.calendar?.label}</p>
                        <p><span className="font-semibold">Assigned to:</span> {form.user?.label}</p>
                        <p><span className="font-semibold">RF numbers:</span> {formatNumber(Number(form.startNumber))} – {formatNumber(Number(form.endNumber))}</p>
                    </div>
                }
                buttons={[
                    { label: saving ? 'Saving...' : 'Yes', type: 'green', disabled: saving, closeOnClick: false, onClick: handleSave },
                    { label: 'No', type: 'red', disabled: saving, onClick: () => setConfirmOpen(false) },
                ]}
            />

            {/* Result: Success after saving; Warning for missing fields or when the API refuses (overlap, duplicate, no permission) */}
            <ModalComponent
                isOpen={result.open}
                onClose={() => setResult((r) => ({ ...r, open: false }))}
                title={
                    <span className={`font-bold text-base ${result.success ? 'text-green-700' : 'text-yellow-600'}`}>
                        {result.success ? 'Success' : 'Warning'}
                    </span>
                }
                body={<p className="p-4 text-sm text-gray-700">{result.message}</p>}
                buttons={[{ label: 'OK', type: 'blue', onClick: () => setResult((r) => ({ ...r, open: false })) }]}
            />
        </div>
    );
};

export default RfNumberSeriesDataTable;
