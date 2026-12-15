import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import { Eye, Pencil, Plus, Power } from "lucide-react";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import {
    fetchWorkSchedulesData,
    fetchWorkSchedulePositionsData,
    saveWorkScheduleData,
    setWorkScheduleStatusData,
} from "../../states/HumanResourcesState/Action";

// 0 = Sunday ... 6 = Saturday (same as the API / .NET DayOfWeek)
const DAYS = [
    { dow: 0, name: "Sunday" },
    { dow: 1, name: "Monday" },
    { dow: 2, name: "Tuesday" },
    { dow: 3, name: "Wednesday" },
    { dow: 4, name: "Thursday" },
    { dow: 5, name: "Friday" },
    { dow: 6, name: "Saturday" },
];

const EM_DASH = "\u2014";

const emptyDay = () => ({ Working: false, TimeIn: "", TimeOut: "", BreakStart: "", BreakEnd: "" });

const emptyForm = () => ({
    WorkSchedId: 0,
    ScheduleName: "",
    PosChildId: null,
    GracePeriodMinutes: "0",
    Remarks: "",
    Days: DAYS.map(emptyDay),
});

const toMinutes = (value) => {
    if (!value) return null;
    const [h, m] = value.split(":").map(Number);
    return h * 60 + m;
};

const formatMinutes = (total) => {
    if (total == null || Number.isNaN(total)) return "";
    const h = Math.floor(total / 60);
    const m = total % 60;
    return m === 0 ? `${h}h` : `${h}h ${m}m`;
};

/** Mirrors the server rules (HrServices.WorkSchedule.cs). Returns { errors, valid }. */
const validateForm = (form) => {
    const errors = { Days: {} };
    const name = form.ScheduleName.trim();
    if (!name) errors.ScheduleName = "Schedule name is required.";
    else if (name.length > 100) errors.ScheduleName = "Schedule name must be at most 100 characters.";
    if (!form.PosChildId) errors.PosChildId = "Position is required.";

    const graceText = String(form.GracePeriodMinutes).trim();
    const grace = Number(graceText);
    if (graceText === "" || !Number.isInteger(grace) || grace < 0 || grace > 120) {
        errors.GracePeriodMinutes = "Grace period must be a whole number from 0 to 120.";
    }
    if (form.Remarks.trim().length > 255) errors.Remarks = "Remarks must be at most 255 characters.";

    let workingDays = 0;
    form.Days.forEach((day, dow) => {
        if (!day.Working) return;
        workingDays += 1;
        const tIn = toMinutes(day.TimeIn);
        const tOut = toMinutes(day.TimeOut);
        const bStart = toMinutes(day.BreakStart);
        const bEnd = toMinutes(day.BreakEnd);
        const dayErrors = [];
        if (tIn == null) dayErrors.push("Time In is required.");
        if (tOut == null) dayErrors.push("Time Out is required.");
        if (tIn != null && tOut != null && tOut <= tIn) dayErrors.push("Time Out must be later than Time In.");
        if ((bStart == null) !== (bEnd == null)) {
            dayErrors.push("Enter both Break Start and Break End, or leave both empty.");
        } else if (bStart != null && bEnd != null) {
            if (bEnd <= bStart) dayErrors.push("Break End must be later than Break Start.");
            else if (tIn != null && tOut != null && (bStart < tIn || bEnd > tOut)) {
                dayErrors.push("The break must be within Time In and Time Out.");
            }
        }
        if (dayErrors.length > 0) errors.Days[dow] = dayErrors;
    });
    if (workingDays === 0) errors.DaysGeneral = "Select at least one working day.";

    const valid = Object.keys(errors).filter((k) => k !== "Days").length === 0 && Object.keys(errors.Days).length === 0;
    return { errors, valid };
};

const buildPayload = (form) => ({
    WorkSchedId: form.WorkSchedId || 0,
    ScheduleName: form.ScheduleName.trim(),
    PosChildId: form.PosChildId,
    GracePeriodMinutes: Number(form.GracePeriodMinutes),
    Remarks: form.Remarks.trim() || null,
    Days: form.Days
        .map((day, dow) => ({ day, dow }))
        .filter(({ day }) => day.Working)
        .map(({ day, dow }) => ({
            DayOfWeek: dow,
            TimeIn: day.TimeIn,
            TimeOut: day.TimeOut,
            BreakStart: day.BreakStart || null,
            BreakEnd: day.BreakEnd || null,
        })),
});

const inputClass = "w-full px-2 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-500";

const WorkScheduleComponent = () => {
    const dispatch = useDispatch();
    const positionsState = useSelector((state) => state.hr.workSchedulePositionsState);

    // ---- table ----
    const [rows, setRows] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [loadingTable, setLoadingTable] = useState(false);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const requestId = useRef(0);

    // ---- modals ----
    const [formOpen, setFormOpen] = useState(false);
    const [mode, setMode] = useState("add"); // add | edit | view
    const [form, setForm] = useState(emptyForm);
    const [formErrors, setFormErrors] = useState({ Days: {} });
    const [editingRow, setEditingRow] = useState(null);
    const [saving, setSaving] = useState(false);
    const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
    const [successOpen, setSuccessOpen] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");
    const [errorOpen, setErrorOpen] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [statusTarget, setStatusTarget] = useState(null);
    const [statusConfirmOpen, setStatusConfirmOpen] = useState(false);

    const showError = (message) => {
        setErrorMessage(message || "Something went wrong. Please try again.");
        setErrorOpen(true);
    };

    const loadTable = useCallback(async () => {
        const id = ++requestId.current;
        setLoadingTable(true);
        const result = await dispatch(fetchWorkSchedulesData(page, pageSize, search, statusFilter));
        if (id !== requestId.current) return;
        if (result.ok) {
            setRows(result.data || []);
            setTotalRecords(result.totalRecords || 0);
        } else {
            setRows([]);
            setTotalRecords(0);
            setErrorMessage(result.error || "Could not load the work schedules.");
            setErrorOpen(true);
        }
        setLoadingTable(false);
    }, [dispatch, page, pageSize, search, statusFilter]);

    useEffect(() => {
        loadTable();
    }, [loadTable]);

    // Debounce the search box; a new search always goes back to page 1.
    useEffect(() => {
        const timer = setTimeout(() => {
            setSearch(searchInput.trim());
            setPage(1);
        }, 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    // ---- position dropdown ----
    const positionOptions = useMemo(() => {
        const ownPos = mode === "add" ? null : editingRow?.PosChildId;
        return (positionsState?.data || []).map((p) => {
            const isOwn = p.PosChildId === ownPos;
            const blocked = p.HasActiveSchedule && !isOwn;
            const base = `${p.PositionCode || ""} ${EM_DASH} ${p.PositionName || ""}`;
            return {
                value: p.PosChildId,
                label: blocked ? `${base} (has schedule: ${p.ActiveScheduleName})` : base,
                isDisabled: blocked, // react-select greys out and blocks options with isDisabled
            };
        });
    }, [positionsState?.data, mode, editingRow]);

    // ---- form helpers ----
    const readOnly = mode === "view";

    const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));
    const setDayField = (dow, field, value) =>
        setForm((prev) => ({
            ...prev,
            Days: prev.Days.map((d, i) => (i === dow ? { ...d, [field]: value } : d)),
        }));

    const copyMondayToWeekdays = () =>
        setForm((prev) => {
            const monday = prev.Days[1];
            return { ...prev, Days: prev.Days.map((d, i) => (i >= 2 && i <= 5 ? { ...monday } : d)) };
        });

    const openAdd = () => {
        setMode("add");
        setEditingRow(null);
        setForm(emptyForm());
        setFormErrors({ Days: {} });
        dispatch(fetchWorkSchedulePositionsData());
        setFormOpen(true);
    };

    const openRow = (row, nextMode) => {
        const days = DAYS.map(emptyDay);
        (row.Days || []).forEach((d) => {
            days[d.DayOfWeek] = {
                Working: true,
                TimeIn: d.TimeIn || "",
                TimeOut: d.TimeOut || "",
                BreakStart: d.BreakStart || "",
                BreakEnd: d.BreakEnd || "",
            };
        });
        setMode(nextMode);
        setEditingRow(row);
        setForm({
            WorkSchedId: row.WorkSchedId,
            ScheduleName: row.ScheduleName || "",
            PosChildId: row.PosChildId,
            GracePeriodMinutes: String(row.GracePeriodMinutes ?? 0),
            Remarks: row.Remarks || "",
            Days: days,
        });
        setFormErrors({ Days: {} });
        dispatch(fetchWorkSchedulePositionsData());
        setFormOpen(true);
    };

    const handleSaveClick = () => {
        const { errors, valid } = validateForm(form);
        setFormErrors(errors);
        if (valid) setConfirmSaveOpen(true);
    };

    const handleConfirmSave = async () => {
        setSaving(true);
        const result = await dispatch(saveWorkScheduleData(buildPayload(form)));
        setSaving(false);
        if (result.ok) {
            setFormOpen(false);
            setSuccessMessage(form.WorkSchedId > 0 ? "The work schedule has been updated." : "The work schedule has been created.");
            setSuccessOpen(true);
            loadTable();
        } else {
            showError(result.error);
        }
    };

    const askToggleStatus = (row) => {
        setStatusTarget(row);
        setStatusConfirmOpen(true);
    };

    const handleConfirmStatus = async () => {
        if (!statusTarget) return;
        const next = statusTarget.ActiveStatus === "Y" ? "N" : "Y";
        const result = await dispatch(setWorkScheduleStatusData(statusTarget.WorkSchedId, next));
        if (result.ok) {
            setSuccessMessage(result.message || "The work schedule status has been updated.");
            setSuccessOpen(true);
            loadTable();
        } else {
            showError(result.error);
        }
    };

    // ---- table columns ----
    const columns = [
        { name: "Schedule Name", selector: (row) => row.ScheduleName, sortable: true, wrap: true, minWidth: "180px" },
        {
            name: "Position",
            selector: (row) => `${row.PositionCode || ""} ${EM_DASH} ${row.PositionName || ""}`,
            sortable: true,
            wrap: true,
            minWidth: "200px",
        },
        { name: "Days", selector: (row) => row.DaysSummary || EM_DASH, wrap: true, minWidth: "240px" },
        { name: "Grace (min)", selector: (row) => row.GracePeriodMinutes, sortable: true, width: "120px", center: true },
        { name: "Employees", selector: (row) => row.AssignedEmployeeCount, sortable: true, width: "120px", center: true },
        {
            name: "Status",
            width: "110px",
            center: true,
            cell: (row) => (
                <span
                    className={`px-2 py-1 rounded-full text-xs font-semibold ${row.ActiveStatus === "Y" ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-600"}`}
                >
                    {row.ActiveStatus === "Y" ? "Active" : "Inactive"}
                </span>
            ),
        },
        {
            name: "Actions",
            width: "150px",
            ignoreRowClick: true,
            cell: (row) => (
                <div className="flex gap-3 items-center">
                    <button type="button" title="View" className="p-1 text-blue-600 hover:text-blue-800" onClick={() => openRow(row, "view")}>
                        <Eye size={18} />
                    </button>
                    <button type="button" title="Edit" className="p-1 text-yellow-600 hover:text-yellow-800" onClick={() => openRow(row, "edit")}>
                        <Pencil size={18} />
                    </button>
                    <button
                        type="button"
                        title={row.ActiveStatus === "Y" ? "Deactivate" : "Activate"}
                        className={`p-1 ${row.ActiveStatus === "Y" ? "text-red-600 hover:text-red-800" : "text-green-600 hover:text-green-800"}`}
                        onClick={() => askToggleStatus(row)}
                    >
                        <Power size={18} />
                    </button>
                </div>
            ),
        },
    ];

    // ---- weekly grid + form body ----
    const dayRowError = (dow) => formErrors.Days?.[dow];

    const formBody = (
        <div className="text-left space-y-4 max-h-[65vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block mb-2 text-sm font-medium text-gray-900">
                        <strong>Schedule Name <span className="text-red-500">*</span></strong>
                    </label>
                    <input
                        type="text"
                        value={form.ScheduleName}
                        maxLength={100}
                        disabled={readOnly}
                        onChange={(e) => setField("ScheduleName", e.target.value)}
                        className={inputClass}
                        placeholder="e.g. Teaching staff regular schedule"
                    />
                    {formErrors.ScheduleName && <p className="text-red-500 text-sm mt-1">{formErrors.ScheduleName}</p>}
                </div>
                <div>
                    <SearchableSelect
                        label="Position"
                        required
                        options={positionOptions}
                        value={positionOptions.find((o) => o.value === form.PosChildId) || null}
                        onChange={(option) => setField("PosChildId", option?.value ?? null)}
                        placeholder="Search position..."
                        isLoading={positionsState?.loading}
                        isDisabled={readOnly}
                        noOptionsMessage="No positions found"
                        showSearchIcon={false}
                    />
                    {formErrors.PosChildId && <p className="text-red-500 text-sm mt-1">{formErrors.PosChildId}</p>}
                </div>
                <div>
                    <label className="block mb-2 text-sm font-medium text-gray-900">
                        <strong>Grace Period (minutes) <span className="text-red-500">*</span></strong>
                    </label>
                    <input
                        type="number"
                        min={0}
                        max={120}
                        step={1}
                        value={form.GracePeriodMinutes}
                        disabled={readOnly}
                        onChange={(e) => setField("GracePeriodMinutes", e.target.value)}
                        className={inputClass}
                    />
                    {formErrors.GracePeriodMinutes && <p className="text-red-500 text-sm mt-1">{formErrors.GracePeriodMinutes}</p>}
                </div>
                <div>
                    <label className="block mb-2 text-sm font-medium text-gray-900"><strong>Remarks</strong></label>
                    <input
                        type="text"
                        value={form.Remarks}
                        maxLength={255}
                        disabled={readOnly}
                        onChange={(e) => setField("Remarks", e.target.value)}
                        className={inputClass}
                    />
                    {formErrors.Remarks && <p className="text-red-500 text-sm mt-1">{formErrors.Remarks}</p>}
                </div>
            </div>

            <div>
                <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-900"><strong>Weekly Schedule <span className="text-red-500">*</span></strong></p>
                    {!readOnly && (
                        <button
                            type="button"
                            onClick={copyMondayToWeekdays}
                            className="px-3 py-1.5 text-sm font-semibold text-blue-700 border border-blue-600 rounded-lg hover:bg-blue-50"
                        >
                            Copy Monday to Tue{"\u2013"}Fri
                        </button>
                    )}
                </div>
                {formErrors.DaysGeneral && <p className="text-red-500 text-sm mb-2">{formErrors.DaysGeneral}</p>}
                <div className="overflow-x-auto border border-gray-200 rounded-lg">
                    <table className="w-full text-sm">
                        <thead className="bg-green-700 text-white">
                            <tr>
                                <th className="px-3 py-2 text-left">Day</th>
                                <th className="px-3 py-2 text-center">Working day</th>
                                <th className="px-3 py-2 text-left">Time In</th>
                                <th className="px-3 py-2 text-left">Time Out</th>
                                <th className="px-3 py-2 text-left">Break Start</th>
                                <th className="px-3 py-2 text-left">Break End</th>
                                <th className="px-3 py-2 text-left">Hours</th>
                            </tr>
                        </thead>
                        <tbody>
                            {DAYS.map(({ dow, name }) => {
                                const day = form.Days[dow];
                                const off = readOnly || !day.Working;
                                const tIn = toMinutes(day.TimeIn);
                                const tOut = toMinutes(day.TimeOut);
                                const bStart = toMinutes(day.BreakStart);
                                const bEnd = toMinutes(day.BreakEnd);
                                const workMinutes = day.Working && tIn != null && tOut != null && tOut > tIn
                                    ? tOut - tIn - (bStart != null && bEnd != null && bEnd > bStart ? bEnd - bStart : 0)
                                    : null;
                                const errs = dayRowError(dow);
                                return (
                                    <tr key={dow} className={`border-t border-gray-200 ${day.Working ? "" : "bg-gray-50"}`}>
                                        <td className="px-3 py-2 font-medium align-top">
                                            {name}
                                            {errs && (
                                                <ul className="mt-1 text-xs font-normal text-red-500 list-disc pl-4">
                                                    {errs.map((m) => <li key={m}>{m}</li>)}
                                                </ul>
                                            )}
                                        </td>
                                        <td className="px-3 py-2 text-center align-top">
                                            <input
                                                type="checkbox"
                                                checked={day.Working}
                                                disabled={readOnly}
                                                onChange={(e) => setDayField(dow, "Working", e.target.checked)}
                                                className="h-4 w-4 mt-2"
                                                aria-label={`${name} working day`}
                                            />
                                        </td>
                                        {["TimeIn", "TimeOut", "BreakStart", "BreakEnd"].map((field) => (
                                            <td key={field} className="px-2 py-2 align-top">
                                                <input
                                                    type="time"
                                                    value={day[field]}
                                                    disabled={off}
                                                    onChange={(e) => setDayField(dow, field, e.target.value)}
                                                    className={inputClass}
                                                    aria-label={`${name} ${field}`}
                                                />
                                            </td>
                                        ))}
                                        <td className="px-3 py-2 align-top whitespace-nowrap pt-3">
                                            {day.Working ? (workMinutes != null ? formatMinutes(workMinutes) : EM_DASH) : "Rest day"}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <p className="text-xs text-gray-500 mt-2">Break times are optional. Days that are not checked are rest days.</p>
            </div>
        </div>
    );

    const formTitle = mode === "add" ? "Add Work Schedule" : mode === "edit" ? "Edit Work Schedule" : "View Work Schedule";
    const formButtons = readOnly
        ? [{ label: "Close", type: "blue", onClick: () => setFormOpen(false) }]
        : [
            { label: saving ? "Saving..." : "Save", type: "green", onClick: handleSaveClick, closeOnClick: false, disabled: saving },
            { label: "Cancel", type: "red", onClick: () => setFormOpen(false), disabled: saving },
        ];

    const toggling = statusTarget?.ActiveStatus === "Y" ? "deactivate" : "activate";

    return (
        <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div className="flex flex-col sm:flex-row gap-3 flex-1">
                    <input
                        type="text"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Search schedule or position..."
                        className="w-full sm:max-w-sm px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <select
                        value={statusFilter}
                        onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="">All status</option>
                        <option value="Y">Active</option>
                        <option value="N">Inactive</option>
                    </select>
                </div>
                <button
                    type="button"
                    onClick={openAdd}
                    className="flex items-center justify-center gap-1 px-4 py-2 text-sm font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700"
                >
                    <Plus size={16} /> Add Work Schedule
                </button>
            </div>

            <DataTable
                columns={columns}
                data={rows}
                keyField="WorkSchedId"
                progressPending={loadingTable}
                pagination
                paginationServer
                paginationTotalRows={totalRecords}
                paginationDefaultPage={page}
                onChangePage={(newPage) => setPage(newPage)}
                onChangeRowsPerPage={(newPerPage, newPage) => { setPageSize(newPerPage); setPage(newPage); }}
                highlightOnHover
                striped
                responsive
                noDataComponent="No work schedules found."
            />

            <ModalComponent
                isOpen={formOpen}
                onClose={() => setFormOpen(false)}
                title={formTitle}
                body={formBody}
                size="w-[95vw] max-w-[1000px]"
                maxHeight="100vh"
                buttons={formButtons}
            />

            <ModalComponent
                isOpen={confirmSaveOpen}
                onClose={() => setConfirmSaveOpen(false)}
                title="Warning"
                body="Are you sure you want to continue?"
                buttons={[
                    { label: "Yes", type: "green", onClick: handleConfirmSave },
                    { label: "No", type: "red" },
                ]}
            />

            <ModalComponent
                isOpen={statusConfirmOpen}
                onClose={() => setStatusConfirmOpen(false)}
                title="Warning"
                body={`Are you sure you want to ${toggling} "${statusTarget?.ScheduleName || ""}"?`}
                buttons={[
                    { label: "Yes", type: "green", onClick: handleConfirmStatus },
                    { label: "No", type: "red" },
                ]}
            />

            <ModalComponent
                isOpen={successOpen}
                onClose={() => setSuccessOpen(false)}
                title="Success"
                body={successMessage}
                buttons={[{ label: "OK", type: "green" }]}
            />

            <ModalComponent
                isOpen={errorOpen}
                onClose={() => setErrorOpen(false)}
                title="Warning"
                body={errorMessage}
                buttons={[{ label: "OK", type: "red" }]}
            />
        </div>
    );
};

export default WorkScheduleComponent;
