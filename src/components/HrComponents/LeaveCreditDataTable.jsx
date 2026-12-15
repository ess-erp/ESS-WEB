import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import DataTable from 'react-data-table-component';
import { motion, AnimatePresence } from 'framer-motion';
import BlueBtn from '../ButtonsComponents/BlueBtn';
import SchoolYearDropdown from '../ButtonsComponents/SchoolYearDropdown';
import { fetchEmployeeLeaveCredits, fetchDepartmentListData } from '../../states/HumanResourcesState/Action';

/**
 * LeaveCreditDataTable Component
 * 
 * Displays employee leave credit information in a data table with filters for School Year,
 * Department, and Search. Integrates with Redux for state management.
 * 
 * Database Schema:
 * - EmployeeLeaveCreditMasterTable: LeaveCreditMasterId, CalendarId, EmployeeId, TotalAllocatedDays, TotalUsedDays
 * - EmployeeLeaveCreditChildTable: LeaveCreditChildId, LeaveCreditMasterId, LeaveType (string: "Work Leave", "Medical Leave", "Sick Leave"), 
 *   AllocatedDays, UsedDays, PendingDays, ActiveStatus
 */
// refreshKey: change it to reload the table (e.g. after saving credits)
const LeaveCreditDataTable = ({ onEdit, refreshKey = 0 }) => {
  const dispatch = useDispatch();
  
  // Redux state
  const leaveCreditsState = useSelector((state) => state.hr.employeeLeaveCreditsState || {});
  
  const employees = leaveCreditsState.data || [];
  const totalRows = leaveCreditsState.totalRecords || 0;
  const loading = leaveCreditsState.loading || false;

  // Local state for filters
  const [selectedCalendarId, setSelectedCalendarId] = useState('');
  const [department, setDepartment] = useState('');
  const [filterText, setFilterText] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Departments from HrDepTempChildTable (GET hr/get-department-list); the filter sends DepChildId
  const departmentListState = useSelector((state) => state.hr.departmentListState || {});
  const departments = [
    { value: '', label: 'All Departments' },
    ...(Array.isArray(departmentListState.data) ? departmentListState.data : []).map((d) => ({
      value: d.DepChildId,
      label: d.DepTempName ? `${d.DepartmentName} (${d.DepTempName})` : d.DepartmentName,
    })),
  ];
  useEffect(() => {
    dispatch(fetchDepartmentListData());
  }, [dispatch]);

  // Fetch employee leave credits whenever filters change (and after a save, through refreshKey)
  useEffect(() => {
    if (selectedCalendarId) {
      dispatch(fetchEmployeeLeaveCredits(
        selectedCalendarId,
        department,
        filterText,
        currentPage,
        rowsPerPage
      ));
    }
  }, [selectedCalendarId, department, filterText, currentPage, rowsPerPage, refreshKey, dispatch]);

  // Leave credit of one type. Remaining comes from the server: allocated - used - pending.
  const getLeaveByType = (leaveDetails, type) => {
    if (!Array.isArray(leaveDetails)) return { allocated: 0, used: 0, pending: 0, remaining: 0 };
    
    const leave = leaveDetails.find(d => 
      (d.leaveType || d.LeaveType)?.toLowerCase().includes(type.toLowerCase())
    );
    
    return {
      allocated: Number(leave?.allocatedDays ?? leave?.AllocatedDays ?? 0),
      used: Number(leave?.usedDays ?? leave?.UsedDays ?? 0),
      pending: Number(leave?.pendingDays ?? leave?.PendingDays ?? 0),
      remaining: Number(leave?.remainingDays ?? leave?.RemainingDays ?? 0),
    };
  };
  const CreditCell = ({ credit }) => (
    <div className="text-sm">
      <div><strong>A:</strong> {credit.allocated}</div>
      <div><strong>U:</strong> {credit.used}</div>
      {credit.pending > 0 && <div className="text-amber-600"><strong>P:</strong> {credit.pending}</div>}
      <div><strong>R:</strong> {credit.remaining}</div>
    </div>
  );

  // DataTable columns
  const columns = [
    {
      name: 'Employee Number',
      selector: row => row.employeeNo || row.EmployeeNo,
      sortable: true,
      width: '150px'
    },
    {
      name: 'Employee Name',
      selector: row => row.employeeName || row.EmployeeName,
      sortable: true,
      width: '200px',
      wrap: true
    },
    {
      name: 'Department',
      selector: row => row.department || row.Department,
      sortable: true,
      width: '150px'
    },
    {
      name: 'Work Leave',
      cell: (row) => <CreditCell credit={getLeaveByType(row.leaveDetails || row.LeaveDetails, 'work')} />,
      width: '120px'
    },
    {
      name: 'Medical Leave',
      cell: (row) => <CreditCell credit={getLeaveByType(row.leaveDetails || row.LeaveDetails, 'medical')} />,
      width: '120px'
    },
    {
      name: 'Total',
      cell: (row) => {
        const details = row.leaveDetails || row.LeaveDetails || [];
        return (
          <CreditCell credit={{
            allocated: Number(row.totalAllocatedDays ?? row.TotalAllocatedDays ?? 0),
            used: Number(row.totalUsedDays ?? row.TotalUsedDays ?? 0),
            pending: details.reduce((sum, d) => sum + Number(d.pendingDays ?? d.PendingDays ?? 0), 0),
            remaining: Number(row.totalRemainingDays ?? row.TotalRemainingDays ?? 0),
          }} />
        );
      },
      width: '120px'
    },
    {
      name: 'Actions',
      cell: (row) => (
        <BlueBtn 
          label="Edit" 
          onClick={() => onEdit(row)}
        />
      ),
      ignoreRowClick: true,
      width: '100px'
    }
  ];

  return (
    <div className="overflow-x-auto pt-2">
      <div className="p-6 bg-white rounded shadow">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-green-500">Employee Leave Credits</h2>
        </div>

        {/* Filters Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          {/* School Year Dropdown - Using Reusable Component */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              School Year
            </label>
            <SchoolYearDropdown
              value={selectedCalendarId}
              onChange={(e) => {
                setSelectedCalendarId(e.target.value);
                setCurrentPage(1);
              }}
              includeAll={false}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Department Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Department
            </label>
            <select
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {departments.map((dept) => (
                <option key={dept.value} value={dept.value}>
                  {dept.label}
                </option>
              ))}
            </select>
          </div>

          {/* Search Box */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search
            </label>
            <input
              type="text"
              placeholder="Search by name or employee number..."
              value={filterText}
              onChange={(e) => {
                setFilterText(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* DataTable with Animation */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${selectedCalendarId}-${department}-${filterText}-${currentPage}`}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
          >
            <DataTable
              columns={columns}
              data={employees}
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
              noDataComponent={
                <div className="py-8 text-gray-500">
                  {selectedCalendarId 
                    ? 'No employee leave records found.' 
                    : 'Please select a School Year to view leave credits.'}
                </div>
              }
            />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default LeaveCreditDataTable;
