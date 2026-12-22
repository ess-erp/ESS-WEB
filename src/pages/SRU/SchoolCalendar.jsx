import React, { useCallback, useEffect, useState } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import SchoolYearDataTable from "../../components/SruComponents/SchoolYearDataTable";
import SchoolYearActivitiesModal from "../../components/SruComponents/SchoolYearActivitiesModal";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import { fetchEnrollmentActivities, saveEnrollmentActivity, deleteEnrollmentActivity } from "../../states/SruState/Action";

const toInputDate = (d) => (d ? String(d).substring(0, 10) : "");
const showDate = (d) => (d ? new Date(d).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : "-");
const emptyForm = { CalendarChildId: null, CampusId: "", StartDate: "", EndDate: "", Remarks: "" };

// Enrollment window: the School Calendar "Enrollment" activity of a school year, per campus.
// While it is open, parents of New, Old and Returnee students can choose an Assessment Plan online.
// Finance, Finance Head, Accounting and Super Admin manage it (api/sru/enrollment-activity).
const EnrollmentWindowSection = () => {
    const [page, setPage] = useState(null);
    const [calendarId, setCalendarId] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [form, setForm] = useState(null);           // null = closed; emptyForm = new; row = edit
    const [formError, setFormError] = useState("");
    const [saving, setSaving] = useState(false);
    const [confirmRemove, setConfirmRemove] = useState(null);
    const [notice, setNotice] = useState(null);       // { title, message }

    const load = useCallback(async (id) => {
        setLoading(true);
        setError("");
        const res = await fetchEnrollmentActivities(id);
        setLoading(false);
        if (!res.ok) { setError(res.error); return; }
        setPage(res.data);
        setCalendarId(res.data?.CalendarId || 0);
    }, []);

    useEffect(() => { load(0); }, [load]);

    const openNew = () => { setFormError(""); setForm({ ...emptyForm }); };
    const openEdit = (row) => {
        setFormError("");
        setForm({
            CalendarChildId: row.CalendarChildId,
            CampusId: row.CampusId ?? "",
            StartDate: toInputDate(row.StartDate),
            EndDate: toInputDate(row.EndDate),
            Remarks: row.Remarks || "",
        });
    };

    const save = async () => {
        if (saving) return;
        if (!form.StartDate || !form.EndDate) { setFormError("Enter the start and end dates."); return; }
        if (form.EndDate < form.StartDate) { setFormError("The end date is before the start date."); return; }
        setSaving(true);
        const res = await saveEnrollmentActivity({
            CalendarChildId: form.CalendarChildId,
            CalendarId: calendarId,
            CampusId: form.CampusId === "" ? null : Number(form.CampusId),
            StartDate: form.StartDate,
            EndDate: form.EndDate,
            Remarks: form.Remarks,
        });
        setSaving(false);
        if (!res.ok) { setFormError(res.error); return; }
        setForm(null);
        setNotice({ title: "Saved", message: res.data?.Message || "Enrollment window saved." });
        load(calendarId);
    };

    const remove = async () => {
        const row = confirmRemove;
        setConfirmRemove(null);
        const res = await deleteEnrollmentActivity(row.CalendarChildId);
        setNotice(res.ok
            ? { title: "Removed", message: res.data?.Message || "Enrollment window removed." }
            : { title: "Error", message: res.error });
        if (res.ok) load(calendarId);
    };

    const campuses = page?.Campuses || [];
    const formBody = form && (
        <div className="space-y-3 text-left text-sm">
            <div>
                <label className="mb-1 block font-medium text-gray-700">Campus</label>
                <select value={form.CampusId} onChange={(e) => setForm({ ...form, CampusId: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2">
                    <option value="">All campuses</option>
                    {campuses.map((c) => <option key={c.CampusId} value={c.CampusId}>{c.CampusName}</option>)}
                </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="mb-1 block font-medium text-gray-700">Start date</label>
                    <input type="date" value={form.StartDate} onChange={(e) => setForm({ ...form, StartDate: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                </div>
                <div>
                    <label className="mb-1 block font-medium text-gray-700">End date</label>
                    <input type="date" value={form.EndDate} onChange={(e) => setForm({ ...form, EndDate: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                </div>
            </div>
            <div>
                <label className="mb-1 block font-medium text-gray-700">Remarks</label>
                <input type="text" maxLength={500} value={form.Remarks} onChange={(e) => setForm({ ...form, Remarks: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2" />
            </div>
            {formError && <p className="text-red-600">{formError}</p>}
        </div>
    );

    return (
        <div className="rounded-xl border border-green-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="text-lg font-semibold text-green-700">Enrollment Window</h3>
                    <p className="text-xs text-gray-500">
                        While open, parents of New, Old and Returnee students can choose an Assessment Plan and pay online. It closes after the end date.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <select value={calendarId} onChange={(e) => load(Number(e.target.value))} disabled={loading}
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
                        {(page?.SchoolYears || []).map((y) => (
                            <option key={y.CalendarId} value={y.CalendarId}>S.Y. {y.SchoolYear}{y.IsActive ? " (active)" : ""}</option>
                        ))}
                    </select>
                    <button type="button" onClick={openNew} disabled={loading || !page?.ActivityTypeExists}
                        className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:bg-gray-300">
                        Add window
                    </button>
                </div>
            </div>

            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            {page && !page.ActivityTypeExists && (
                <p className="mt-3 rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
                    The "Enrollment" activity type does not exist yet. Run docs/OnlinePayment_Schema.sql or add it in Super Admin &gt; School Calendar Activities.
                </p>
            )}

            <div className="mt-3 overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                        <tr>
                            <th className="px-3 py-2">Campus</th>
                            <th className="px-3 py-2">Start</th>
                            <th className="px-3 py-2">End</th>
                            <th className="px-3 py-2">Status</th>
                            <th className="px-3 py-2">Remarks</th>
                            <th className="px-3 py-2 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan={6} className="px-3 py-6 text-center text-gray-400">Loading...</td></tr>
                        ) : (page?.Rows || []).length === 0 ? (
                            <tr><td colSpan={6} className="px-3 py-6 text-center text-gray-400">No enrollment window for this school year.</td></tr>
                        ) : page.Rows.map((r) => (
                            <tr key={r.CalendarChildId} className="border-t border-gray-100">
                                <td className="px-3 py-2">{r.CampusName}</td>
                                <td className="px-3 py-2">{showDate(r.StartDate)}</td>
                                <td className="px-3 py-2">{showDate(r.EndDate)}</td>
                                <td className="px-3 py-2">
                                    <span className={`rounded px-2 py-0.5 text-xs font-medium ${r.IsOpen ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                                        {r.IsOpen ? "Open" : "Closed"}
                                    </span>
                                </td>
                                <td className="px-3 py-2 text-gray-600">{r.Remarks || ""}</td>
                                <td className="px-3 py-2 text-right whitespace-nowrap">
                                    <button type="button" onClick={() => openEdit(r)} className="mr-3 text-blue-600 hover:underline">Edit</button>
                                    <button type="button" onClick={() => setConfirmRemove(r)} className="text-red-600 hover:underline">Remove</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <ModalComponent
                isOpen={!!form}
                onClose={() => !saving && setForm(null)}
                title={form?.CalendarChildId ? "Edit Enrollment Window" : "Add Enrollment Window"}
                size="w-[90vw] max-w-md"
                body={formBody}
                buttons={[
                    { label: "Cancel", type: "red", closeOnClick: false, onClick: () => !saving && setForm(null) },
                    { label: saving ? "Saving..." : "Save", type: "green", closeOnClick: false, onClick: save },
                ]}
            />
            <ModalComponent
                isOpen={!!confirmRemove}
                onClose={() => setConfirmRemove(null)}
                title="Remove Enrollment Window"
                body={confirmRemove ? `Remove the enrollment window of ${confirmRemove.CampusName} (${showDate(confirmRemove.StartDate)} to ${showDate(confirmRemove.EndDate)})? Parents can no longer choose an Assessment Plan online for that campus.` : ""}
                buttons={[
                    { label: "Cancel", type: "red", onClick: () => setConfirmRemove(null) },
                    { label: "Remove", type: "green", closeOnClick: false, onClick: remove },
                ]}
            />
            <ModalComponent
                isOpen={!!notice}
                onClose={() => setNotice(null)}
                title={notice?.title}
                body={notice?.message}
                buttons={[{ label: "OK", type: "green" }]}
            />
        </div>
    );
};

// Shared by the SRU and Accounting modules (same school years and activities).
// showEnrollment: the Enrollment window section (Accounting, Finance, Finance Head, Super Admin).
// enrollmentOnly: only that section (Finance and Finance Head manage the Enrollment window, not the rest of the calendar).
const SchoolCalendar = ({
    documentTitle = 'School Calendar | SRU',
    breadcrumbItems = [
        { label: 'Dashboard', href: '/sru/dashboard' },
        { label: 'School Calendar', href: '/sru/schoolcalendar' }
    ],
    showEnrollment = false,
    enrollmentOnly = false,
}) => {
    useEffect(() => {
        document.title = documentTitle;
    }, [documentTitle]);
    // Modal state for viewing activities
    const [isActivitiesModalOpen, setIsActivitiesModalOpen] = useState(false);
    const [selectedCalendarId, setSelectedCalendarId] = useState(null);
    const [selectedSchoolYear, setSelectedSchoolYear] = useState('');
    const handleViewActivities = (calendarId, schoolYear) => {
        setSelectedCalendarId(calendarId);
        setSelectedSchoolYear(schoolYear);
        setIsActivitiesModalOpen(true);
    };
    const handleCloseActivitiesModal = () => {
        setIsActivitiesModalOpen(false);
        setSelectedCalendarId(null);
        setSelectedSchoolYear('');
    };
    return (
        <div className="flex-1 h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
                <div className="mb-4">
                    <Breadcrumb items={breadcrumbItems} />
                    <h2 className="text-sm font-bold text-black mt-2">{enrollmentOnly ? 'Enrollment Window' : 'School Calendar'}</h2>
                </div>
                <section className="flex items-center justify-center">
                    <div className="flex flex-col space-y-4 w-full pb-8">
                        <hr className="border-t-1 border-solid border-gray-400 my-6" />
                        <div className="flex justify-center">
                            <h2 className="text-2xl font-bold text-green-500 mt-2">
                                {enrollmentOnly ? 'Enrollment Window' : 'School Calendar Management'}
                            </h2>
                        </div>
                        {(showEnrollment || enrollmentOnly) && <EnrollmentWindowSection />}
                        {!enrollmentOnly && (
                            <>
                                <div className="bg-blue-50 border border-blue-400 text-blue-700 px-4 py-3 rounded relative" role="alert">
                                    <strong className="font-bold">Note: </strong>
                                    <span className="block sm:inline">Manage school years and their activities. Click "Add New School Year" to create a new school year, then click "View Activities" to manage activities for that school year.</span>
                                </div>
                                <div>
                                    <SchoolYearDataTable onViewActivities={handleViewActivities} />
                                </div>
                            </>
                        )}
                    </div>
                </section>
            {/* Activities Modal */}
            {!enrollmentOnly && (
                <SchoolYearActivitiesModal
                    isOpen={isActivitiesModalOpen}
                    onClose={handleCloseActivitiesModal}
                    calendarId={selectedCalendarId}
                    schoolYear={selectedSchoolYear}
                />
            )}
        </div>
    );
};
export default SchoolCalendar;
