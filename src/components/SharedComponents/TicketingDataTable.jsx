import { useState, useEffect, useCallback, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Search, X, Eye, Plus, MessageSquare, AlertCircle, CheckCircle, Clock, XCircle, Paperclip, Download } from 'lucide-react';
import { motion } from 'framer-motion';
import DataTable from 'react-data-table-component';
import ModalComponent from '../ButtonsComponents/ModalComponent';
import SearchableSelect from '../ButtonsComponents/SearchableSelect';
import {
    fetchTickets,
    fetchTicketDetail,
    createTicket,
    updateTicket,
    fetchTicketAssignees,
    downloadTicketAttachment,
} from '../../states/SharedState/Action';
import { extractUserRoles } from '../../utils/roleUtils';

// Only the Super Admin can see everyone's tickets, edit them and assign them.
// This only shows or hides the controls; the server enforces the same rule.
// Ticket admins (see every ticket of their campus, assign, update): Super Admin 20 and TSG Officer 25.
// Must match the API's TicketAdminRoleIds.
const TICKET_ADMIN_ROLE_IDS = [20, 25];

// ─── Constants ────────────────────────────────────────────────────────────────
const TICKET_STATUS = [
    { value: '', label: 'All Status' },
    { value: 'OPEN', label: 'Open' },
    { value: 'IN_PROGRESS', label: 'In Progress' },
    { value: 'RESOLVED', label: 'Resolved' },
    { value: 'CLOSED', label: 'Closed' },
];

const TICKET_PRIORITY = [
    { value: '', label: 'All Priority' },
    { value: 'LOW', label: 'Low' },
    { value: 'MEDIUM', label: 'Medium' },
    { value: 'HIGH', label: 'High' },
    { value: 'URGENT', label: 'Urgent' },
];

const EMPTY_TICKET_FORM = { subject: '', priority: null, description: '' };

// Attachment rules (the backend enforces the same limits)
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_ATTACHMENT_EXTENSIONS = ['png', 'jpg', 'jpeg', 'pdf', 'docx'];
const ATTACHMENT_ACCEPT = ALLOWED_ATTACHMENT_EXTENSIONS.map((ext) => `.${ext}`).join(',');

const fmtFileSize = (bytes) => {
    const n = Number(bytes);
    if (!n && n !== 0) return '';
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
};

// Returns an error message, or '' when the file is allowed
const validateAttachment = (file) => {
    const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '';
    if (!ALLOWED_ATTACHMENT_EXTENSIONS.includes(ext)) return 'Only PNG, JPG, PDF or DOCX files are allowed.';
    if (file.size > MAX_ATTACHMENT_BYTES) return 'The file is larger than 10 MB.';
    if (file.size === 0) return 'The file is empty.';
    return '';
};

const statusConfig = {
    OPEN: { bg: 'bg-blue-100', text: 'text-blue-700', icon: AlertCircle },
    IN_PROGRESS: { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: Clock },
    RESOLVED: { bg: 'bg-green-100', text: 'text-green-700', icon: CheckCircle },
    CLOSED: { bg: 'bg-gray-100', text: 'text-gray-600', icon: XCircle },
};

const priorityConfig = {
    LOW: { bg: 'bg-gray-100', text: 'text-gray-600' },
    MEDIUM: { bg: 'bg-blue-100', text: 'text-blue-700' },
    HIGH: { bg: 'bg-orange-100', text: 'text-orange-700' },
    URGENT: { bg: 'bg-red-100', text: 'text-red-700' },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmtDate = (raw) => {
    if (!raw) return '—';
    const date = new Date(raw);
    return isNaN(date) ? '—' : date.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: '2-digit' });
};

const fmtDateTime = (raw) => {
    if (!raw) return '—';
    const date = new Date(raw);
    return isNaN(date)
        ? '—'
        : date.toLocaleString('en-PH', { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
};

const labelOf = (value) => (value ?? '').toString().replace(/_/g, ' ');

// The API may return camelCase or PascalCase; the table and modals use one shape
const normalizeTicket = (t = {}) => ({
    ticketId: t.ticketId ?? t.TicketId,
    ticketNo: t.ticketNo ?? t.TicketNo ?? '',
    subject: t.subject ?? t.Subject ?? '',
    department: t.departmentName ?? t.DepartmentName ?? '',
    priority: (t.priority ?? t.Priority ?? '').toString().toUpperCase(),
    status: (t.status ?? t.Status ?? '').toString().toUpperCase(),
    createdDate: t.createdDate ?? t.dateCreated ?? t.DateCreated ?? null,
    lastUpdated: t.lastUpdated ?? t.dateModified ?? t.DateModified ?? t.dateCreated ?? t.DateCreated ?? null,
    assignedTo: t.assignedTo ?? t.assignedToName ?? t.AssignedTo ?? '',
    assignedToUserId: t.assignedToUserId ?? t.AssignedToUserId ?? null,
    filedBy: t.filedByName ?? t.FiledByName ?? t.filedBy ?? '',
    filedByUserId: t.filedByUserId ?? t.FiledByUserId ?? t.createdByUserId ?? null,
    description: t.description ?? t.Description ?? '',
    history: t.history ?? t.History ?? [],
    attachments: t.attachments ?? t.Attachments ?? [],
});

const StatusBadge = ({ status }) => {
    const s = (status ?? 'OPEN').toUpperCase().replace(' ', '_');
    const cfg = statusConfig[s] ?? statusConfig.OPEN;
    const Icon = cfg.icon;
    return (
        <span className={`px-3 py-1 rounded-full text-xs font-bold ${cfg.bg} ${cfg.text} flex items-center gap-1 w-fit`}>
            <Icon className="w-3 h-3" />
            {labelOf(status)}
        </span>
    );
};

const PriorityBadge = ({ priority }) => {
    const p = (priority ?? 'MEDIUM').toUpperCase();
    const cfg = priorityConfig[p] ?? priorityConfig.MEDIUM;
    return (
        <span className={`px-3 py-1 rounded-full text-xs font-bold ${cfg.bg} ${cfg.text}`}>
            {priority}
        </span>
    );
};

// ─── Table styles ─────────────────────────────────────────────────────────────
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
    headCells: { style: { paddingLeft: '14px', paddingRight: '14px' } },
    rows: {
        style: {
            minHeight: '60px',
            '&:hover': { backgroundColor: '#f0fdf4', cursor: 'pointer' },
        },
    },
    cells: { style: { paddingLeft: '14px', paddingRight: '14px' } },
};

// ─── Main Component ───────────────────────────────────────────────────────────
const TicketingDataTable = () => {
    const dispatch = useDispatch();

    const {
        ticketsState = { loading: false, data: [], error: '', totalRecords: 0, summary: null },
        ticketDetailState = { loading: false, data: null, error: '' },
        createTicketState = { loading: false },
        updateTicketState = { loading: false },
        ticketAssigneesState = { loading: false, data: [], error: '' },
    } = useSelector((state) => state.shared || {});

    const isSuperAdmin = useMemo(() => {
        try {
            const userData = JSON.parse(localStorage.getItem('userData') || 'null');
            return extractUserRoles(userData).some((role) => TICKET_ADMIN_ROLE_IDS.includes(role));
        } catch {
            return false;
        }
    }, []);

    // ── Pagination & filters (the server does the searching and paging) ───────
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState(null);
    const [priorityFilter, setPriorityFilter] = useState(null);

    // ── Modal state ───────────────────────────────────────────────────────────
    const [viewModal, setViewModal] = useState(false);
    const [createTicketModal, setCreateTicketModal] = useState(false);
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [resultModal, setResultModal] = useState({ isOpen: false, message: '' });

    // ── Create Ticket form ────────────────────────────────────────────────────
    const [ticketForm, setTicketForm] = useState(EMPTY_TICKET_FORM);
    const [formErrors, setFormErrors] = useState({});
    const [submitError, setSubmitError] = useState('');
    const [attachment, setAttachment] = useState(null);
    const [attachmentError, setAttachmentError] = useState('');
    const [downloadError, setDownloadError] = useState('');

    // ── Super Admin: edit / assign the opened ticket ──────────────────────────
    const [editForm, setEditForm] = useState({ status: '', priority: '', assignedToUserId: '' });
    const [editError, setEditError] = useState('');
    const [editSuccess, setEditSuccess] = useState('');

    // ── Data ──────────────────────────────────────────────────────────────────
    const tickets = useMemo(() => ticketsState.data.map(normalizeTicket), [ticketsState.data]);
    const summary = ticketsState.summary || {};

    const loadTickets = useCallback(() => {
        dispatch(fetchTickets(page, pageSize, search, statusFilter?.value ?? '', priorityFilter?.value ?? ''));
    }, [dispatch, page, pageSize, search, statusFilter, priorityFilter]);

    useEffect(() => {
        loadTickets();
    }, [loadTickets]);

    // Wait for the user to stop typing before asking the server
    useEffect(() => {
        const timer = setTimeout(() => {
            setSearch(searchInput.trim());
            setPage(1);
        }, 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    // ── Summary KPIs (counts come from the list response) ─────────────────────
    const summaryKPIs = {
        openTickets: summary.open ?? summary.openTickets ?? 0,
        inProgress: summary.inProgress ?? 0,
        resolvedTickets: summary.resolved ?? summary.resolvedTickets ?? 0,
    };

    // ── Columns ───────────────────────────────────────────────────────────────
    // "Filed By" is only useful to the Super Admin, who sees every user's tickets
    const filedByColumn = {
        name: 'Filed By',
        selector: (row) => row.filedBy,
        sortable: true,
        cell: (row) => <span className="text-sm">{row.filedBy || '—'}</span>,
        wrap: true,
    };

    const columns = [
        {
            name: 'Ticket #',
            selector: (row) => row.ticketNo,
            sortable: true,
            cell: (row) => <span className="font-semibold text-blue-600">{row.ticketNo}</span>,
            width: '130px',
        },
        {
            name: 'Subject',
            selector: (row) => row.subject,
            sortable: true,
            cell: (row) => (
                <div className="py-2">
                    <p className="font-medium text-sm">{row.subject}</p>
                    <p className="text-xs text-gray-500">{row.department}</p>
                </div>
            ),
            wrap: true,
            width: '300px',
        },
        ...(isSuperAdmin ? [filedByColumn] : []),
        {
            name: 'Priority',
            selector: (row) => row.priority,
            sortable: true,
            cell: (row) => <PriorityBadge priority={row.priority} />,
            center: true,
        },
        {
            name: 'Status',
            selector: (row) => row.status,
            sortable: true,
            cell: (row) => <StatusBadge status={row.status} />,
        },
        {
            name: 'Created Date',
            selector: (row) => row.createdDate,
            sortable: true,
            cell: (row) => <span className="text-sm text-gray-600">{fmtDate(row.createdDate)}</span>,
        },
        {
            name: 'Assigned To',
            selector: (row) => row.assignedTo,
            cell: (row) => <span className="text-sm">{row.assignedTo || 'Unassigned'}</span>,
        },
        {
            name: 'Actions',
            cell: (row) => (
                <button
                    onClick={() => handleView(row)}
                    className="text-green-600 hover:text-green-800 p-2 rounded-lg hover:bg-green-50 transition-colors"
                    title="View Details"
                >
                    <Eye className="w-4 h-4" />
                </button>
            ),
            button: true,
            width: '100px',
        },
    ];

    // ── View one ticket ───────────────────────────────────────────────────────
    const handleView = (row) => {
        setSelectedTicket(row);
        setDownloadError('');
        setEditError('');
        setEditSuccess('');
        setEditForm({
            status: row.status,
            priority: row.priority,
            assignedToUserId: row.assignedToUserId ?? '',
        });
        setViewModal(true);
        dispatch(fetchTicketDetail(row.ticketId));
        if (isSuperAdmin && !ticketAssigneesState.data.length) dispatch(fetchTicketAssignees());
    };

    const handleDownload = async (file) => {
        setDownloadError('');
        const id = file.attachmentId ?? file.AttachmentId;
        const name = file.fileName ?? file.FileName;
        const result = await dispatch(downloadTicketAttachment(id, name));
        if (!result.ok) setDownloadError(result.error || 'Failed to download the file.');
    };

    // The row is shown right away; the details fill in when the request finishes
    const viewTicket = useMemo(() => {
        if (!selectedTicket) return null;
        const detail = ticketDetailState.data ? normalizeTicket(ticketDetailState.data) : null;
        if (!detail || detail.ticketId !== selectedTicket.ticketId) return selectedTicket;
        // These can legitimately be empty (for example after un-assigning), so the detail always wins
        const alwaysFromDetail = ['assignedTo', 'assignedToUserId', 'department', 'filedBy', 'filedByUserId'];
        const merged = { ...selectedTicket };
        Object.entries(detail).forEach(([key, value]) => {
            const empty = value === '' || value === null || value === undefined || (Array.isArray(value) && value.length === 0);
            if (!empty || alwaysFromDetail.includes(key)) merged[key] = value;
        });
        return merged;
    }, [selectedTicket, ticketDetailState.data]);

    // ── Super Admin: edit / assign ────────────────────────────────────────────
    const assigneeOptions = useMemo(
        () => [
            { value: '', label: 'Unassigned' },
            ...ticketAssigneesState.data.map((u) => ({
                value: u.userId ?? u.UserId,
                label: u.fullName ?? u.FullName,
            })),
        ],
        [ticketAssigneesState.data]
    );

    const currentAssigneeValue = String(viewTicket?.assignedToUserId ?? '');
    const hasEditChanges =
        !!viewTicket &&
        (editForm.status !== viewTicket.status ||
            editForm.priority !== viewTicket.priority ||
            String(editForm.assignedToUserId ?? '') !== currentAssigneeValue);

    const updateEditField = (field, value) => {
        setEditForm((prev) => ({ ...prev, [field]: value }));
        setEditError('');
        setEditSuccess('');
    };

    const handleSaveTicket = async () => {
        if (!isSuperAdmin || !viewTicket || updateTicketState.loading) return;
        if (!hasEditChanges) {
            setEditError('There are no changes to save.');
            return;
        }

        const result = await dispatch(
            updateTicket({
                ticketId: viewTicket.ticketId,
                status: editForm.status,
                priority: editForm.priority,
                assignedToUserId: editForm.assignedToUserId === '' ? null : Number(editForm.assignedToUserId),
            })
        );

        if (result.ok) {
            const newAssigneeId = editForm.assignedToUserId === '' ? null : Number(editForm.assignedToUserId);
            const newAssignee = assigneeOptions.find((o) => String(o.value) === String(editForm.assignedToUserId));

            // Show the saved values at once; the details (history) reload in the background
            setSelectedTicket((prev) => ({
                ...prev,
                status: editForm.status,
                priority: editForm.priority,
                assignedToUserId: newAssigneeId,
                assignedTo: newAssigneeId === null ? '' : newAssignee?.label ?? prev.assignedTo,
            }));
            setEditError('');
            setEditSuccess(result.message || 'Ticket updated.');
            loadTickets();
            dispatch(fetchTicketDetail(viewTicket.ticketId));
        } else {
            setEditSuccess('');
            setEditError(result.error || 'Failed to update the ticket. Please try again.');
        }
    };

    // ── Create ticket ─────────────────────────────────────────────────────────
    const openCreateModal = () => {
        setTicketForm(EMPTY_TICKET_FORM);
        setFormErrors({});
        setSubmitError('');
        setAttachment(null);
        setAttachmentError('');
        setCreateTicketModal(true);
    };

    const closeCreateModal = () => {
        if (createTicketState.loading) return;
        setCreateTicketModal(false);
        setTicketForm(EMPTY_TICKET_FORM);
        setFormErrors({});
        setSubmitError('');
        setAttachment(null);
        setAttachmentError('');
    };

    const handleAttachmentChange = (e) => {
        const file = e.target.files?.[0];
        e.target.value = ''; // lets the same file be picked again after removing it
        if (!file) return;

        const error = validateAttachment(file);
        if (error) {
            setAttachment(null);
            setAttachmentError(error);
            return;
        }
        setAttachment(file);
        setAttachmentError('');
        setSubmitError('');
    };

    const updateTicketField = (field, value) => {
        setTicketForm((prev) => ({ ...prev, [field]: value }));
        setFormErrors((prev) => ({ ...prev, [field]: undefined }));
        setSubmitError('');
    };

    const validateTicketForm = () => {
        const errors = {};
        if (!ticketForm.subject?.trim()) errors.subject = 'Subject is required';
        if (!ticketForm.priority) errors.priority = 'Priority is required';
        if (!ticketForm.description?.trim()) errors.description = 'Description is required';

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmitTicket = async () => {
        if (createTicketState.loading) return;
        if (!validateTicketForm()) return;

        const result = await dispatch(
            createTicket(
                {
                    subject: ticketForm.subject.trim(),
                    priority: ticketForm.priority.value,
                    description: ticketForm.description.trim(),
                },
                attachment
            )
        );

        if (result.ok) {
            const ticketNo = result.data?.ticketNo ?? result.data?.TicketNo;
            setCreateTicketModal(false);
            setTicketForm(EMPTY_TICKET_FORM);
            setFormErrors({});
            setSubmitError('');
            setAttachment(null);
            setAttachmentError('');
            setResultModal({
                isOpen: true,
                message: result.message || (ticketNo ? `Ticket ${ticketNo} was created.` : 'Your ticket was created.'),
            });

            // Show the new ticket: go back to page 1 (or reload it if already there)
            if (page === 1) loadTickets();
            else setPage(1);
        } else {
            setSubmitError(result.error || 'Failed to create the ticket. Please try again.');
        }
    };

    // ── Filter handlers (always go back to page 1) ────────────────────────────
    const handleStatusChange = (option) => {
        setStatusFilter(option);
        setPage(1);
    };

    const handlePriorityChange = (option) => {
        setPriorityFilter(option);
        setPage(1);
    };

    const fieldClass = (hasError) =>
        `w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent ${hasError ? 'border-red-400' : 'border-gray-300'}`;

    return (
        <div className="space-y-6">
            {/* Summary KPI Cards */}
            <motion.div
                className="grid grid-cols-1 md:grid-cols-3 gap-4"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
            >
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-5 border border-blue-200">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs font-medium text-blue-700 mb-1">Open Tickets</p>
                            <p className="text-2xl font-bold text-blue-900">{summaryKPIs.openTickets}</p>
                            <p className="text-xs text-blue-600 mt-1">awaiting response</p>
                        </div>
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                            <AlertCircle className="w-6 h-6 text-blue-600" />
                        </div>
                    </div>
                </div>

                <div className="bg-gradient-to-br from-yellow-50 to-amber-50 rounded-xl p-5 border border-yellow-200">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs font-medium text-yellow-700 mb-1">In Progress</p>
                            <p className="text-2xl font-bold text-yellow-900">{summaryKPIs.inProgress}</p>
                            <p className="text-xs text-yellow-600 mt-1">being worked on</p>
                        </div>
                        <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                            <Clock className="w-6 h-6 text-yellow-600" />
                        </div>
                    </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-5 border border-green-200">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs font-medium text-green-700 mb-1">Resolved</p>
                            <p className="text-2xl font-bold text-green-900">{summaryKPIs.resolvedTickets}</p>
                            <p className="text-xs text-green-600 mt-1">this month</p>
                        </div>
                        <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                            <CheckCircle className="w-6 h-6 text-green-600" />
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* Filters and Action Buttons */}
            <motion.div
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-5"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.1 }}
            >
                <div className="flex flex-col md:flex-row gap-4 items-center md:items-end justify-between">
                    {/* items-end: SearchableSelect reserves space for an (empty) label above the select,
                        so the fields are aligned on their bottom edge. h-10 matches the select's 40px height. */}
                    <div className="flex flex-col md:flex-row md:items-end gap-3 w-full md:w-auto">
                        {/* Search */}
                        <div className="relative w-full md:w-64">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                            <input
                                type="text"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Search tickets..."
                                className="w-full h-10 pl-9 pr-9 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
                            />
                            {searchInput && (
                                <button
                                    onClick={() => setSearchInput('')}
                                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>

                        {/* Status Filter */}
                        <div className="w-full md:w-40">
                            <SearchableSelect
                                options={TICKET_STATUS}
                                value={statusFilter}
                                onChange={handleStatusChange}
                                placeholder="Status"
                            />
                        </div>

                        {/* Priority Filter */}
                        <div className="w-full md:w-40">
                            <SearchableSelect
                                options={TICKET_PRIORITY}
                                value={priorityFilter}
                                onChange={handlePriorityChange}
                                placeholder="Priority"
                            />
                        </div>
                    </div>

                    {/* Action Button */}
                    <button
                        onClick={openCreateModal}
                        className="w-full md:w-auto bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                    >
                        <Plus className="w-4 h-4" />
                        Create New Ticket
                    </button>
                </div>
            </motion.div>

            {ticketsState.error && (
                <div className="flex items-center justify-between gap-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
                    <span className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        Couldn't load tickets. {ticketsState.error}
                    </span>
                    <button type="button" onClick={loadTickets} className="font-semibold underline hover:text-red-800">
                        Retry
                    </button>
                </div>
            )}

            {/* DataTable */}
            <motion.div
                className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
            >
                <DataTable
                    columns={columns}
                    data={tickets}
                    keyField="ticketId"
                    progressPending={ticketsState.loading}
                    pagination
                    paginationServer
                    paginationTotalRows={ticketsState.totalRecords ?? 0}
                    paginationDefaultPage={page}
                    paginationPerPage={pageSize}
                    paginationRowsPerPageOptions={[10, 20, 30, 50]}
                    onChangePage={(newPage) => setPage(newPage)}
                    onChangeRowsPerPage={(newPageSize, newPage) => {
                        setPageSize(newPageSize);
                        setPage(newPage);
                    }}
                    onRowClicked={handleView}
                    customStyles={customStyles}
                    highlightOnHover
                    pointerOnHover
                    responsive
                    noDataComponent={
                        <div className="py-12 text-center">
                            <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                            <p className="text-gray-500 font-medium">No tickets found</p>
                        </div>
                    }
                />
            </motion.div>

            {/* View Ticket Details Modal */}
            <ModalComponent
                isOpen={viewModal}
                onClose={() => setViewModal(false)}
                title="Ticket Details"
                size="w-[700px]"
                body={
                    viewTicket && (
                        <div className="space-y-5 text-left">
                            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4 border border-green-200">
                                <div className="flex items-start justify-between mb-2">
                                    <div>
                                        <p className="font-bold text-lg text-gray-900">{viewTicket.ticketNo}</p>
                                        <p className="text-sm text-gray-600 mt-1">{viewTicket.subject}</p>
                                    </div>
                                    <StatusBadge status={viewTicket.status} />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-xs text-gray-500 mb-1">Department</p>
                                    <p className="font-semibold">{viewTicket.department || '—'}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 mb-1">Priority</p>
                                    <PriorityBadge priority={viewTicket.priority} />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-xs text-gray-500 mb-1">Created Date</p>
                                    <p className="font-semibold text-sm">{fmtDateTime(viewTicket.createdDate)}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 mb-1">Last Updated</p>
                                    <p className="font-semibold text-sm">{fmtDateTime(viewTicket.lastUpdated)}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                {isSuperAdmin && (
                                    <div>
                                        <p className="text-xs text-gray-500 mb-1">Filed By</p>
                                        <p className="font-semibold">{viewTicket.filedBy || '—'}</p>
                                    </div>
                                )}
                                <div>
                                    <p className="text-xs text-gray-500 mb-1">Assigned To</p>
                                    <p className="font-semibold">{viewTicket.assignedTo || 'Unassigned'}</p>
                                </div>
                            </div>

                            {/* Super Admin only: change status and priority, assign the ticket */}
                            {isSuperAdmin && (
                                <div className="border border-blue-200 bg-blue-50/50 rounded-lg p-4 space-y-4">
                                    <p className="text-sm font-semibold text-gray-900">Manage Ticket</p>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs text-gray-600 mb-1">Status</label>
                                            <SearchableSelect
                                                options={TICKET_STATUS.filter((s) => s.value !== '')}
                                                value={TICKET_STATUS.find((s) => s.value === editForm.status) ?? null}
                                                onChange={(option) => updateEditField('status', option.value)}
                                                placeholder="Select status"
                                                showSearchIcon={false}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs text-gray-600 mb-1">Priority</label>
                                            <SearchableSelect
                                                options={TICKET_PRIORITY.filter((p) => p.value !== '')}
                                                value={TICKET_PRIORITY.find((p) => p.value === editForm.priority) ?? null}
                                                onChange={(option) => updateEditField('priority', option.value)}
                                                placeholder="Select priority"
                                                showSearchIcon={false}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs text-gray-600 mb-1">Assign To</label>
                                        <SearchableSelect
                                            options={assigneeOptions}
                                            value={assigneeOptions.find((o) => String(o.value) === String(editForm.assignedToUserId ?? '')) ?? null}
                                            onChange={(option) => updateEditField('assignedToUserId', option.value)}
                                            placeholder={ticketAssigneesState.loading ? 'Loading people...' : 'Select a person'}
                                            showSearchIcon={false}
                                        />
                                        {ticketAssigneesState.error && (
                                            <p className="text-red-500 text-xs mt-1">Couldn't load the list of people. {ticketAssigneesState.error}</p>
                                        )}
                                    </div>
                                    {editError && <p className="text-sm text-red-600">{editError}</p>}
                                    {editSuccess && <p className="text-sm text-green-700">{editSuccess}</p>}
                                </div>
                            )}

                            <div className="border-t pt-4">
                                <p className="text-xs text-gray-500 mb-2">Description</p>
                                <div className="bg-gray-50 rounded-lg p-4 min-h-[64px]">
                                    {ticketDetailState.loading && !viewTicket.description ? (
                                        <p className="text-sm text-gray-400">Loading details...</p>
                                    ) : ticketDetailState.error && !viewTicket.description ? (
                                        <p className="text-sm text-red-600">Couldn't load the details. {ticketDetailState.error}</p>
                                    ) : (
                                        <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                                            {viewTicket.description || 'No description provided.'}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {(viewTicket.attachments || []).length > 0 && (
                                <div className="border-t pt-4">
                                    <p className="text-sm font-semibold text-gray-900 mb-3">Attachments</p>
                                    <div className="space-y-2">
                                        {viewTicket.attachments.map((file, index) => (
                                            <div
                                                key={file.attachmentId ?? file.AttachmentId ?? index}
                                                className="flex items-center justify-between gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg"
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <Paperclip className="w-4 h-4 text-green-600 flex-shrink-0" />
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-medium text-gray-700 truncate">{file.fileName ?? file.FileName}</p>
                                                        <p className="text-xs text-gray-500">{fmtFileSize(file.fileSize ?? file.FileSize)}</p>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDownload(file)}
                                                    className="text-green-600 hover:text-green-800 p-2 rounded-lg hover:bg-green-50 transition-colors flex-shrink-0"
                                                    title="Download"
                                                >
                                                    <Download className="w-4 h-4" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                    {downloadError && <p className="text-red-500 text-xs mt-2">{downloadError}</p>}
                                </div>
                            )}

                            <div className="border-t pt-4">
                                <p className="text-sm font-semibold text-gray-900 mb-3">Activity Timeline</p>
                                <div className="space-y-3">
                                    <div className="flex gap-3">
                                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                            <AlertCircle className="w-4 h-4 text-blue-600" />
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-sm font-medium">Ticket Created</p>
                                            <p className="text-xs text-gray-500">{fmtDateTime(viewTicket.createdDate)}</p>
                                        </div>
                                    </div>
                                    {(viewTicket.history || []).map((h, index) => {
                                        const field = h.fieldName ?? h.FieldName;
                                        const from = h.oldValue ?? h.OldValue;
                                        const to = h.newValue ?? h.NewValue;
                                        const by = h.changedByName ?? h.ChangedByName;
                                        return (
                                            <div key={h.historyId ?? h.HistoryId ?? index} className="flex gap-3">
                                                <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0">
                                                    <Clock className="w-4 h-4 text-yellow-600" />
                                                </div>
                                                <div className="flex-1">
                                                    <p className="text-sm font-medium">
                                                        {field} changed{from ? ` from ${labelOf(from)}` : ''} to {labelOf(to)}
                                                    </p>
                                                    <p className="text-xs text-gray-500">
                                                        {fmtDateTime(h.dateChanged ?? h.DateChanged)}{by ? ` · ${by}` : ''}
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )
                }
                buttons={[
                    ...(isSuperAdmin
                        ? [{
                            label: updateTicketState.loading ? 'Saving...' : 'Save Changes',
                            type: 'green',
                            onClick: handleSaveTicket,
                            closeOnClick: false,
                        }]
                        : []),
                    { label: 'Close', type: 'red', onClick: () => setViewModal(false) },
                ]}
            />

            {/* Create Ticket Modal */}
            <ModalComponent
                isOpen={createTicketModal}
                onClose={closeCreateModal}
                title="Create New Ticket"
                size="w-[650px]"
                body={
                    <div className="space-y-4 text-left">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Subject <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={ticketForm.subject}
                                onChange={(e) => updateTicketField('subject', e.target.value)}
                                maxLength={200}
                                placeholder="Brief description of your issue"
                                className={fieldClass(formErrors.subject)}
                            />
                            {formErrors.subject && <p className="text-red-500 text-xs mt-1">{formErrors.subject}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Priority <span className="text-red-500">*</span>
                            </label>
                            <SearchableSelect
                                options={TICKET_PRIORITY.filter((p) => p.value !== '')}
                                value={ticketForm.priority}
                                onChange={(option) => updateTicketField('priority', option)}
                                placeholder="Select priority"
                                showSearchIcon={false}
                            />
                            {formErrors.priority && <p className="text-red-500 text-xs mt-1">{formErrors.priority}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Description <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                value={ticketForm.description}
                                onChange={(e) => updateTicketField('description', e.target.value)}
                                rows={6}
                                className={`${fieldClass(formErrors.description)} resize-none`}
                                placeholder="Please provide detailed information about your issue or request..."
                            />
                            {formErrors.description && <p className="text-red-500 text-xs mt-1">{formErrors.description}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Attachment <span className="text-gray-400 font-normal">(optional)</span>
                            </label>
                            {attachment ? (
                                <div className="flex items-center justify-between gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="p-2 bg-white rounded shadow-sm flex-shrink-0">
                                            <Paperclip className="w-4 h-4 text-green-600" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-gray-700 truncate">{attachment.name}</p>
                                            <p className="text-xs text-gray-500">{fmtFileSize(attachment.size)}</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setAttachment(null)}
                                        disabled={createTicketState.loading}
                                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors disabled:opacity-50"
                                        title="Remove file"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            ) : (
                                <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors">
                                    <Paperclip className="w-5 h-5 mb-1 text-gray-400" />
                                    <p className="text-sm text-gray-600">
                                        <span className="font-semibold">Click to upload</span> a file
                                    </p>
                                    <p className="text-xs text-gray-400 mt-0.5">PNG, JPG, PDF or DOCX (max. 10 MB)</p>
                                    <input type="file" accept={ATTACHMENT_ACCEPT} className="hidden" onChange={handleAttachmentChange} />
                                </label>
                            )}
                            {attachmentError && <p className="text-red-500 text-xs mt-1">{attachmentError}</p>}
                        </div>

                        {submitError && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                <p className="text-sm text-red-700">{submitError}</p>
                            </div>
                        )}

                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                            <p className="text-xs text-blue-700">
                                <strong>Note:</strong> Our support team will review your ticket and respond within 24-48 hours during business days.
                            </p>
                        </div>
                    </div>
                }
                buttons={[
                    {
                        label: createTicketState.loading ? 'Submitting...' : 'Submit Ticket',
                        type: 'green',
                        onClick: handleSubmitTicket,
                        closeOnClick: false,
                    },
                    { label: 'Cancel', type: 'red', onClick: closeCreateModal, closeOnClick: false },
                ]}
            />

            {/* Ticket created */}
            <ModalComponent
                isOpen={resultModal.isOpen}
                onClose={() => setResultModal({ isOpen: false, message: '' })}
                title={<span className="text-green-700">Ticket Created</span>}
                body={resultModal.message}
                buttons={[{ label: 'OK', type: 'green' }]}
            />
        </div>
    );
};

export default TicketingDataTable;
