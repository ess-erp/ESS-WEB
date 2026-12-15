import { useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { FaPlus, FaMinus } from 'react-icons/fa';
import ModalComponent from '../ButtonsComponents/ModalComponent';
import LeaveCreditDataTable from './LeaveCreditDataTable';
import { updateEmployeeLeaveCredits } from '../../states/HumanResourcesState/Action';

/**
 * LeaveCreditUpdater
 *
 * HR edits an employee's Work Leave and Medical Leave credits for the school year selected in the table
 * (EmployeeLeaveCreditMasterTable.CalendarId = SchoolCalendarMasterTable.CalendarId).
 *   GET  hr/get-employee-leave-credits     (LeaveCreditDataTable)
 *   POST hr/update-employee-leave-credits  { calendarId, employeeId, leaveCreditMasterId, details: [...] }
 * Remaining = allocated - used - pending. Pending days belong to filed leaves waiting for approval;
 * they are shown here but only change through the leave approval flow.
 */
const LEAVE_TYPES = [
  { key: 'work', label: 'Work Leave', match: ['work', 'vacation'], color: 'blue' },
  { key: 'medical', label: 'Medical Leave', match: ['medical', 'sick'], color: 'purple' },
];
const STEP = 0.5; // leaves can be filed in half days

const findDetail = (employee, matchWords) =>
  (employee?.leaveDetails || employee?.LeaveDetails || []).find((d) => {
    const type = (d.leaveType || d.LeaveType || '').toLowerCase();
    return matchWords.some((w) => type.includes(w));
  });
const EMPTY_CREDIT = { allocated: 0, used: 0, pending: 0 };
const EMPTY_CREDITS = Object.fromEntries(LEAVE_TYPES.map((t) => [t.key, { ...EMPTY_CREDIT }]));
const num = (v) => Number(v ?? 0) || 0;
const round = (v) => Math.round(v * 2) / 2;

const LeaveCreditUpdater = () => {
  const dispatch = useDispatch();
  const saveState = useSelector((state) => state.hr.updateLeaveCreditsState || {});

  const [selectedEmployee, setSelectedEmployee] = useState(null);
  // { work: { allocated, used, pending }, medical: {...} }; zeros until an employee is opened
  const [credits, setCredits] = useState(EMPTY_CREDITS);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [result, setResult] = useState({ open: false, success: true, message: '' });
  const [refreshKey, setRefreshKey] = useState(0);
  const isSubmitting = useRef(false);

  const handleEditClick = (employee) => {
    const next = {};
    LEAVE_TYPES.forEach((t) => {
      const d = findDetail(employee, t.match);
      next[t.key] = {
        allocated: num(d?.allocatedDays ?? d?.AllocatedDays),
        used: num(d?.usedDays ?? d?.UsedDays),
        pending: num(d?.pendingDays ?? d?.PendingDays),
      };
    });
    setCredits(next);
    setSelectedEmployee(employee);
  };

  const closeEdit = () => {
    if (saveState.loading) return;
    setSelectedEmployee(null);
    setConfirmOpen(false);
  };

  const setValue = (key, field, value) =>
    setCredits((prev) => ({ ...prev, [key]: { ...prev[key], [field]: Math.max(0, round(value)) } }));

  const validate = () => {
    for (const t of LEAVE_TYPES) {
      const c = credits[t.key];
      if (c.used > c.allocated) return `${t.label}: used days can't exceed allocated days.`;
      if (c.allocated < c.used + c.pending)
        return `${t.label}: allocated days can't be less than used (${c.used}) plus pending (${c.pending}) days.`;
      if (c.allocated > 365) return `${t.label}: allocated days must be 365 or less.`;
    }
    return null;
  };

  const handleSaveClick = () => {
    const problem = validate();
    if (problem) {
      setResult({ open: true, success: false, message: problem });
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmSave = async () => {
    if (!selectedEmployee || isSubmitting.current) return;
    isSubmitting.current = true;

    const calendarId = selectedEmployee.calendarId ?? selectedEmployee.CalendarId;
    const payload = {
      calendarId,
      employeeId: selectedEmployee.employeeId ?? selectedEmployee.EmployeeId,
      leaveCreditMasterId: selectedEmployee.leaveCreditMasterId ?? selectedEmployee.LeaveCreditMasterId ?? 0,
      details: LEAVE_TYPES.map((t) => {
        const d = findDetail(selectedEmployee, t.match);
        return {
          leaveCreditChildId: d?.leaveCreditChildId ?? d?.LeaveCreditChildId ?? 0,
          leaveType: t.label,
          allocatedDays: credits[t.key].allocated,
          usedDays: credits[t.key].used,
          activeStatus: d?.activeStatus ?? d?.ActiveStatus ?? 'Y',
        };
      }),
    };

    const res = await dispatch(updateEmployeeLeaveCredits(payload));
    isSubmitting.current = false;
    setConfirmOpen(false);
    if (res.ok) {
      setSelectedEmployee(null);
      setRefreshKey((k) => k + 1); // reload the table with the saved values
    }
    setResult({
      open: true,
      success: res.ok,
      message: res.ok ? (res.message || 'Leave credits updated successfully.') : (res.message || 'Failed to update leave credits.'),
    });
  };

  // Plain render function (not a component), so the input keeps focus while typing
  const renderStepper = (leaveKey, field, label) => (
    <div className="mb-4">
      <label className="block text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wide">{label}</label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setValue(leaveKey, field, credits[leaveKey][field] - STEP)}
          className="w-10 h-10 flex items-center justify-center bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
        >
          <FaMinus size={14} />
        </button>
        <input
          type="number"
          step={STEP}
          min="0"
          value={credits[leaveKey][field]}
          onChange={(e) => setValue(leaveKey, field, parseFloat(e.target.value) || 0)}
          className="flex-1 px-4 py-2.5 border-2 border-gray-200 rounded-lg text-center font-bold text-lg focus:outline-none focus:border-blue-400 transition-colors"
        />
        <button
          type="button"
          onClick={() => setValue(leaveKey, field, credits[leaveKey][field] + STEP)}
          className="w-10 h-10 flex items-center justify-center bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors"
        >
          <FaPlus size={14} />
        </button>
      </div>
    </div>
  );

  const creditOf = (key) => credits[key] || EMPTY_CREDIT;
  const remainingOf = (key) => creditOf(key).allocated - creditOf(key).used - creditOf(key).pending;
  const total = (field) => LEAVE_TYPES.reduce((sum, t) => sum + creditOf(t.key)[field], 0);
  const totalRemaining = LEAVE_TYPES.reduce((sum, t) => sum + remainingOf(t.key), 0);

  const renderEditModalBody = () => (
    <div className="space-y-5 text-left">
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-5 rounded-xl border border-blue-100">
        <h3 className="text-lg font-bold text-gray-800">
          {selectedEmployee?.employeeName || selectedEmployee?.EmployeeName}
        </h3>
        <p className="text-sm text-gray-600 mt-1">
          <span className="font-medium">{selectedEmployee?.employeeNo || selectedEmployee?.EmployeeNo || 'No employee number'}</span>
          <span className="mx-2">•</span>
          <span>{selectedEmployee?.department || selectedEmployee?.Department || 'No department'}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {LEAVE_TYPES.map((t) => (
          <div key={t.key} className={`border-2 ${t.color === 'blue' ? 'border-blue-100' : 'border-purple-100'} rounded-xl p-5 bg-white`}>
            <div className="flex items-center gap-2 mb-4">
              <div className={`w-3 h-3 rounded-full ${t.color === 'blue' ? 'bg-blue-500' : 'bg-purple-500'}`}></div>
              <h4 className="text-base font-bold text-gray-800">{t.label}</h4>
            </div>
            {renderStepper(t.key, "allocated", "Allocated Days")}
            {renderStepper(t.key, "used", "Used Days")}
            {credits[t.key].pending > 0 && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2 mb-2">
                {credits[t.key].pending} day(s) pending approval are reserved from this credit.
              </p>
            )}
            <div className={`mt-2 p-3 rounded-lg border ${t.color === 'blue' ? 'bg-blue-50 border-blue-100' : 'bg-purple-50 border-purple-100'}`}>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-600">Remaining:</span>
                <span className={`text-xl font-bold ${remainingOf(t.key) < 0 ? 'text-red-600' : t.color === 'blue' ? 'text-blue-600' : 'text-purple-600'}`}>
                  {remainingOf(t.key)} days
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-5 rounded-xl border border-green-200">
        <h4 className="text-sm font-bold text-gray-700 mb-3 uppercase tracking-wide">Summary</h4>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div><p className="text-xs text-gray-600 mb-1">Total Allocated</p><p className="text-2xl font-bold text-gray-800">{total('allocated')}</p></div>
          <div className="border-x border-green-200"><p className="text-xs text-gray-600 mb-1">Total Used</p><p className="text-2xl font-bold text-gray-800">{total('used')}</p></div>
          <div><p className="text-xs text-gray-600 mb-1">Total Remaining</p><p className="text-2xl font-bold text-green-600">{totalRemaining}</p></div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="p-6">
      <LeaveCreditDataTable onEdit={handleEditClick} refreshKey={refreshKey} />

      {/* Edit */}
      <ModalComponent
        isOpen={Boolean(selectedEmployee)}
        onClose={closeEdit}
        title="Edit Employee Leave Credits"
        body={selectedEmployee ? renderEditModalBody() : null}
        buttons={[
          { label: saveState.loading ? 'Saving...' : 'Save Changes', type: 'green', onClick: handleSaveClick, closeOnClick: false },
          { label: 'Cancel', type: 'red', onClick: closeEdit, closeOnClick: false },
        ]}
        size="max-w-4xl"
      />

      {/* Confirmation */}
      <ModalComponent
        isOpen={confirmOpen}
        onClose={() => { if (!saveState.loading) setConfirmOpen(false); }}
        title={<span className="font-bold text-lg text-red-700">Warning</span>}
        body={
          <div className="text-left space-y-2">
            <p className="text-center">Save the leave credits of <strong>{selectedEmployee?.employeeName || selectedEmployee?.EmployeeName}</strong>?</p>
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm space-y-1">
              {LEAVE_TYPES.map((t) => (
                <p key={t.key}>
                  <span className="text-gray-500">{t.label}:</span>{' '}
                  <strong>{credits[t.key]?.allocated ?? 0}</strong> allocated, <strong>{credits[t.key]?.used ?? 0}</strong> used
                </p>
              ))}
            </div>
          </div>
        }
        size="w-[95vw] max-w-md"
        buttons={[
          { label: saveState.loading ? 'Saving...' : 'Yes, Save', type: 'green', onClick: handleConfirmSave, closeOnClick: false },
          { label: 'Cancel', type: 'red', onClick: () => { if (!saveState.loading) setConfirmOpen(false); }, closeOnClick: false },
        ]}
      />

      {/* Success / error */}
      <ModalComponent
        isOpen={result.open}
        onClose={() => setResult((r) => ({ ...r, open: false }))}
        title={<span className={`font-bold text-lg ${result.success ? 'text-green-700' : 'text-red-700'}`}>{result.success ? 'Success' : 'Error'}</span>}
        body={result.message}
        buttons={[{ label: 'OK', type: result.success ? 'green' : 'red', onClick: () => setResult((r) => ({ ...r, open: false })), closeOnClick: false }]}
      />
    </div>
  );
};

export default LeaveCreditUpdater;
