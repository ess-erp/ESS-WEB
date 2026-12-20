import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import DataTable from 'react-data-table-component';
import { motion, AnimatePresence } from 'framer-motion';
import OutlineBlueBtn from '../ButtonsComponents/OutlineBlueBtn';
import BlueBtn from '../ButtonsComponents/BlueBtn';
import ModalComponent from '../ButtonsComponents/ModalComponent';
import SchoolYearDropdown from '../ButtonsComponents/SchoolYearDropdown';
import { FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { fetchEnrollmentTableData, exportStudentMasterList } from "../../states/SruState/Action";

const saveBlob = (blob, fileName) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const StudentDataTable = () => {
    const dispatch = useDispatch();
    const tableState = useSelector((state) => state.sru.tableState || {});
    const table = tableState.data.data || [];
    const totalRows = tableState.data.totalRecords || 0;
    const loading = tableState.loading || false;

    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [tempStartDate, setTempStartDate] = useState('');
    const [tempEndDate, setTempEndDate] = useState('');
    const [filterText, setFilterText] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedSchoolYear, setSelectedSchoolYear] = useState('');
    const [exporting, setExporting] = useState('');          // 'excel' | 'pdf' while a download is running
    const [exportError, setExportError] = useState('');

    // Downloads the whole filtered list (current date range, school year and search), not only this page
    const handleExport = async (format) => {
        if (exporting) return;
        setExporting(format);
        const res = await exportStudentMasterList({ startDate, endDate, search: filterText, schoolYear: selectedSchoolYear, format });
        setExporting('');
        if (!res.ok) { setExportError(res.error); return; }
        saveBlob(res.blob, res.fileName);
    };
    const columns = [
        { name: 'Student Number', selector: row => row.StudentNumber, sortable: true },
        { name: 'Fullname', selector: row => `${row.Lname}, ${row.Fname} ${row.Mname || ''}`, sortable: true },
        { name: 'Campus', selector: row => row.CampusName, sortable: true },
        { name: 'Level', selector: row => row.LevelName, sortable: true },
        {
            name: 'Status',
            cell: row => (
                row.ActiveStatus == "Y" ? "Enrolled" : "Not Enrolled"
            ),
            sortable: true,
        },
        { name: 'Student Type', selector: row => row.StudentType, sortable: true },
        { name: 'Date Created', selector: row => new Date(row.DateCreated).toLocaleDateString(), sortable: true },
        {
            name: 'Actions',
            cell: (row) => <BlueBtn label="View" onClick={() => handleButtonClick(row)} />,
            ignoreRowClick: true,
        }
    ];

    // Fetch server data whenever dependencies change
    useEffect(() => {
        dispatch(fetchEnrollmentTableData(
            startDate,
            endDate,
            //   selectedStatus,
            currentPage,
            rowsPerPage,
            filterText,
            selectedSchoolYear
        ));
    }, [startDate, endDate, currentPage, rowsPerPage, filterText, selectedSchoolYear, dispatch]);

    const handleButtonClick = (row) => {
        const url = `/sru/StudentMasterFile?StudentId=${row.StudentId}`;
        window.open(url, '_blank');
    };

    const handleSubmit = () => {
        setStartDate(tempStartDate);
        setEndDate(tempEndDate);
        setCurrentPage(1);
        setIsModalOpen(false);
    }

    return (
        <div>
            {/* Status buttons */}
            {/* <div className="flex flex-wrap justify-center gap-4 mb-4">
        {statuses.map((status) => (
          <button
            key={status.label}
            onClick={() => {
              setSelectedStatus(status.action);
              setCurrentPage(1);
              setStartDate('');
              setEndDate('');
              setTempStartDate('');
              setTempEndDate('');
            }}
            className={`flex items-center justify-center gap-3 w-48 h-20 rounded-lg shadow-sm ${status.bg} ${status.hover} transition-all duration-200`}
          >
            <div className="flex-shrink-0">
              {status.icon}
            </div>

            <div className="text-left">
              <p className="text-sm font-medium">{status.label}</p>
              <p className="text-lg font-bold">--</p>
            </div>
          </button>
        ))}
      </div> */}



            {/* Table */}
            <div className="overflow-x-auto pt-2">
                <div className="p-6 bg-white rounded shadow">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-green-500">
                            {`Student Master List`}
                        </h2>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => handleExport('excel')}
                                disabled={!!exporting || totalRows === 0}
                                title={totalRows === 0 ? 'No students to export' : 'Download the filtered list as Excel'}
                                className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold rounded border border-green-600 text-green-700 hover:bg-green-50 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                            >
                                {exporting === 'excel' ? <Loader2 size={16} className="animate-spin" /> : <FileSpreadsheet size={16} />} Excel
                            </button>
                            <button
                                type="button"
                                onClick={() => handleExport('pdf')}
                                disabled={!!exporting || totalRows === 0}
                                title={totalRows === 0 ? 'No students to export' : 'Download the filtered list as PDF'}
                                className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold rounded border border-red-600 text-red-700 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                            >
                                {exporting === 'pdf' ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />} PDF
                            </button>
                            <OutlineBlueBtn label="Date Range" onClick={() => setIsModalOpen(true)} />
                            <SchoolYearDropdown
                                value={selectedSchoolYear}
                                onChange={(e) => {
                                    setSelectedSchoolYear(e.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                            <input
                                type="text"
                                placeholder="Search..."
                                className="px-3 py-2 border border-gray-300 rounded w-full max-w-xs"
                                value={filterText}
                                onChange={(e) => {
                                    setFilterText(e.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                        </div>
                    </div>

                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentPage + filterText}
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -15 }}
                            transition={{ duration: 0.3 }}
                        >
                            <DataTable
                                columns={columns}
                                data={table}
                                progressPending={loading}
                                pagination
                                paginationServer
                                paginationTotalRows={totalRows}
                                paginationDefaultPage={currentPage}
                                onChangePage={(page) => setCurrentPage(page)}
                                onChangeRowsPerPage={(newPerPage, page) => {
                                    setRowsPerPage(newPerPage);
                                    setCurrentPage(page);
                                }}
                                highlightOnHover
                                responsive
                            />
                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>

            {/* Export error */}
            <ModalComponent
                isOpen={!!exportError}
                onClose={() => setExportError('')}
                title="Warning"
                body={exportError}
                buttons={[{ label: "OK", type: "yellow", onClick: () => setExportError('') }]}
            />

            {/* Date Range Modal */}
            <ModalComponent
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title="Please choose date range"
                body={
                    <div className="flex flex-col gap-2">
                        <label className="flex flex-col">
                            Start Date:
                            <input
                                type="date"
                                className="border p-2 rounded"
                                value={tempStartDate}
                                onChange={(e) => setTempStartDate(e.target.value)}
                            />
                        </label>
                        <label className="flex flex-col">
                            End Date:
                            <input
                                type="date"
                                className="border p-2 rounded"
                                value={tempEndDate}
                                onChange={(e) => setTempEndDate(e.target.value)}
                            />
                        </label>
                    </div>
                }
                buttons={[
                    { label: "Submit", type: "green", onClick: handleSubmit },
                    { label: "Cancel", type: "red", onClick: () => setIsModalOpen(false) },
                ]}
            />
        </div>
    );
};

export default StudentDataTable;
