import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import { fetchMyAttendanceData } from "../../states/SharedState/Action";
import { formatDate, formatTime } from "./sharedFormatters";

// Employee Portal: my daily time records (DTR). API: api/shared/get-my-attendance (the user comes from the JWT).
const listStyles = {
    headRow: { style: { borderBottom: "1px solid #e5e7eb", minHeight: "44px" } },
    headCells: { style: { fontSize: "12px", fontWeight: "700", color: "#374151" } },
    rows: { style: { minHeight: "44px", fontSize: "13px" } },
};

const MyAttendanceLog = () => {
    const dispatch = useDispatch();
    const state = useSelector((s) => s.shared.myAttendanceState);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    useEffect(() => {
        dispatch(fetchMyAttendanceData({ startDate, endDate, page, pageSize }));
    }, [dispatch, startDate, endDate, page, pageSize]);

    const columns = [
        { name: "Date", selector: (r) => formatDate(r.attendanceDate), minWidth: "140px" },
        { name: "Time In", selector: (r) => formatTime(r.timeIn), minWidth: "110px" },
        { name: "Time Out", selector: (r) => formatTime(r.timeOut), minWidth: "110px" },
        { name: "Total Hours", selector: (r) => (r.totalHours == null ? "-" : r.totalHours.toFixed(2)), minWidth: "110px", center: true },
        { name: "Remarks", selector: (r) => r.remarks || "-", grow: 2, wrap: true, minWidth: "160px" },
    ];

    const dateClass = "px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-green-400";

    return (
        <div className="bg-white rounded-lg shadow p-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
                <h3 className="text-lg font-bold text-green-600">My Attendance (DTR)</h3>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <label className="text-gray-600">From</label>
                    <input type="date" value={startDate} max={endDate || undefined} onChange={(e) => { setStartDate(e.target.value); setPage(1); }} className={dateClass} />
                    <label className="text-gray-600">To</label>
                    <input type="date" value={endDate} min={startDate || undefined} onChange={(e) => { setEndDate(e.target.value); setPage(1); }} className={dateClass} />
                    {(startDate || endDate) && (
                        <button type="button" onClick={() => { setStartDate(""); setEndDate(""); setPage(1); }} className="px-3 py-2 text-xs font-semibold text-gray-700 border border-gray-300 rounded hover:bg-gray-50">
                            Clear
                        </button>
                    )}
                </div>
            </div>
            {state?.error && <p className="text-sm text-red-600 mb-2">{state.error}</p>}
            <DataTable
                columns={columns}
                data={state?.data || []}
                progressPending={state?.loading}
                pagination
                paginationServer
                paginationTotalRows={state?.totalRecords || 0}
                paginationDefaultPage={page}
                onChangePage={setPage}
                onChangeRowsPerPage={(size, newPage) => { setPageSize(size); setPage(newPage); }}
                customStyles={listStyles}
                highlightOnHover
                responsive
                noDataComponent={<div className="py-10 text-sm text-gray-500">No attendance records found.</div>}
            />
        </div>
    );
};

export default MyAttendanceLog;
