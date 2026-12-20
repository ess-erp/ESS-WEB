import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import DataTable from 'react-data-table-component';
import ModalComponent from '../ButtonsComponents/ModalComponent';
import { fetchMyArcPdf, fetchMyReportCard, fetchMyReportCardFilters } from '../../states/StudentState/Action';

const show = (v) => (v === null || v === undefined ? '-' : v);
const ordinal = (n) => ['1st', '2nd', '3rd', '4th'][n - 1] || `${n}th`;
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

const ReportCardComponent = () => {
    const dispatch = useDispatch();
    const filters = useSelector((s) => s.student?.reportCardFiltersState?.data);
    const { loading = false, data = null, totalRecords = 0, error = '' } = useSelector((s) => s.student?.reportCardState || {});

    const [calendarId, setCalendarId] = useState('');
    const [term, setTerm] = useState(0);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [viewer, setViewer] = useState({ open: false, loading: false, url: '', blob: null, fileName: '', term: 0, error: '' });

    useEffect(() => {
        dispatch(fetchMyReportCardFilters()).then((r) => {
            if (r?.ok && r.data?.ActiveCalendarId) setCalendarId(String(r.data.ActiveCalendarId));
        });
    }, [dispatch]);

    useEffect(() => {
        if (!calendarId) return;
        dispatch(fetchMyReportCard(calendarId, term, page, pageSize));
    }, [dispatch, calendarId, term, page, pageSize]);

    const rows = Array.isArray(data?.Data) ? data.Data : [];
    // Grading periods whose ARC (PDF) SRU has released
    const arcTerms = term > 0 ? (data?.IsReleased ? [term] : []) : (data?.ReleasedTerms || []);
    const notReleased = data && !data.IsReleased;
    const closeViewer = () => {
        setViewer((v) => {
            if (v.url) URL.revokeObjectURL(v.url);
            return { open: false, loading: false, url: '', blob: null, fileName: '', term: 0, error: '' };
        });
    };
    const viewArc = async (t) => {
        setViewer({ open: true, loading: true, url: '', blob: null, fileName: '', term: t, error: '' });
        const res = await fetchMyArcPdf(calendarId, t);
        if (!res.ok) {
            setViewer((v) => ({ ...v, loading: false, error: res.error }));
            return;
        }
        const url = URL.createObjectURL(new Blob([res.blob], { type: 'application/pdf' }));
        setViewer((v) => ({ ...v, loading: false, url, blob: res.blob, fileName: res.fileName }));
    };
    const downloadArc = async (t) => {
        const res = await fetchMyArcPdf(calendarId, t, true);
        if (res.ok) saveBlob(res.blob, res.fileName);
        else setViewer({ open: true, loading: false, url: '', blob: null, fileName: '', term: t, error: res.error });
    };
    const singleTerm = term > 0;

    const columns = [
        { name: 'Subject', grow: 3, minWidth: '240px',
            cell: (r) => (
                <div className='py-2'>
                    <p className='text-sm font-semibold text-gray-900'>{r.SubjectName || '-'}</p>
                    {r.SubjectCode && <p className='text-xs text-gray-500'>{r.SubjectCode}</p>}
                </div>
            ) },
        ...(singleTerm
            ? [{ name: `Term ${term} Grade`, center: true, minWidth: '130px', cell: (r) => <span className='text-sm font-bold'>{show(r.Grade)}</span> }]
            : [
                { name: '1st Term', center: true, minWidth: '90px', cell: (r) => show(r.Term1) },
                { name: '2nd Term', center: true, minWidth: '90px', cell: (r) => show(r.Term2) },
                { name: '3rd Term', center: true, minWidth: '90px', cell: (r) => show(r.Term3) },
                { name: '4th Term', center: true, minWidth: '90px', cell: (r) => show(r.Term4) },
                { name: 'Final Grade', center: true, minWidth: '110px', cell: (r) => <span className='text-sm font-bold'>{show(r.FinalGrade)}</span> },
                { name: 'Remarks', center: true, minWidth: '110px',
                    cell: (r) => r.Remarks
                        ? <span className={`text-xs font-bold px-2 py-1 rounded-full ${r.Remarks === 'Passed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{r.Remarks}</span>
                        : '-' },
            ]),
    ];

    return (
        <div className='flex flex-col space-y-4'>
            <div className='bg-white border border-gray-200 rounded-lg p-4 flex flex-wrap gap-4 items-end'>
                <label className='text-xs font-semibold text-gray-600 flex flex-col gap-1'>
                    School Year
                    <select
                        className='border border-gray-300 rounded px-3 py-2 text-sm font-normal min-w-[180px]'
                        value={calendarId}
                        onChange={(e) => { setCalendarId(e.target.value); setPage(1); }}
                    >
                        {(filters?.SchoolYears || []).map((y) => (
                            <option key={y.CalendarId} value={y.CalendarId}>{y.SchoolYear}{y.IsActive ? ' (Active)' : ''}</option>
                        ))}
                    </select>
                </label>
                <label className='text-xs font-semibold text-gray-600 flex flex-col gap-1'>
                    Term
                    <select
                        className='border border-gray-300 rounded px-3 py-2 text-sm font-normal min-w-[160px]'
                        value={term}
                        onChange={(e) => { setTerm(Number(e.target.value)); setPage(1); }}
                    >
                        <option value={0}>All Terms</option>
                        {(filters?.Terms || []).map((t) => (
                            <option key={t.TermNumber} value={t.TermNumber}>{t.Term}</option>
                        ))}
                    </select>
                </label>
            </div>

            {error && (
                <div className='bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-sm' role='alert'>{error}</div>
            )}

            {notReleased && (data.HoldReasons || []).length === 0 && (
                <div className='bg-yellow-50 border border-yellow-400 text-yellow-800 px-4 py-3 rounded-lg text-sm' role='status'>
                    {data.Message || 'Your report card for this grading period has not been released yet.'}
                </div>
            )}
            {(data?.HoldReasons || []).length > 0 && (
                <div className='bg-red-50 border border-red-300 text-red-800 px-4 py-3 rounded-lg text-sm space-y-1' role='status'>
                    <p className='font-bold'>Your report card (ARC) is on hold</p>
                    {data.HoldReasons.map((h, i) => (
                        <p key={i}><b>{h.Title}:</b> {h.Message}</p>
                    ))}
                </div>
            )}
            {arcTerms.length > 0 && (
                <div className='bg-white border border-gray-200 rounded-lg p-4 flex flex-wrap gap-3 items-center'>
                    <p className='text-sm font-semibold text-gray-700'>Academic Report Card (ARC)</p>
                    {arcTerms.map((t) => (
                        <div key={t} className='flex items-center gap-2'>
                            <button type='button' onClick={() => viewArc(t)} className='px-3 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-semibold'>
                                View ARC (PDF) - {ordinal(t)} Term
                            </button>
                            <button type='button' onClick={() => downloadArc(t)} className='px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold'>
                                Download
                            </button>
                        </div>
                    ))}
                </div>
            )}
            {data && (
                <div className='bg-white border border-gray-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-sm'>
                    <div><p className='text-xs text-gray-500'>Student</p><p className='font-semibold'>{data.StudentName || '-'}</p></div>
                    <div><p className='text-xs text-gray-500'>Level / Section</p><p className='font-semibold'>{[data.LevelName, data.SectionName].filter(Boolean).join(' - ') || '-'}</p></div>
                    <div><p className='text-xs text-gray-500'>School Year</p><p className='font-semibold'>{data.SchoolYear || '-'}</p></div>
                    <div><p className='text-xs text-gray-500'>General Average</p><p className='font-semibold'>{show(data.GeneralAverage)}</p></div>
                </div>
            )}

            <div className='bg-white border border-gray-200 rounded-lg overflow-hidden'>
                <DataTable
                    columns={columns}
                    data={rows}
                    progressPending={loading}
                    pagination
                    paginationServer
                    paginationTotalRows={totalRecords}
                    paginationPerPage={pageSize}
                    paginationDefaultPage={page}
                    onChangePage={(p) => setPage(p)}
                    onChangeRowsPerPage={(n, p) => { setPageSize(n); setPage(p); }}
                    highlightOnHover
                    noDataComponent={<div className='py-6 text-sm text-gray-500'>{notReleased ? (data.Message || 'Your report card has not been released yet.') : 'No finalized grades are available for this selection yet.'}</div>}
                />
            </div>
            <ModalComponent
                isOpen={viewer.open}
                onClose={closeViewer}
                title={`Academic Report Card - ${ordinal(viewer.term)} Term`}
                size='w-[900px] max-w-[95vw]'
                body={
                    <div className='mt-2'>
                        {viewer.loading && <p className='text-sm text-gray-500 py-10 text-center'>Loading your report card...</p>}
                        {viewer.error && <p className='text-sm text-red-600 py-10 text-center'>{viewer.error}</p>}
                        {viewer.url && <iframe src={viewer.url} title='ARC PDF' className='w-full h-[70vh] border border-gray-200 rounded' />}
                    </div>
                }
                buttons={[
                    { label: 'Download', type: 'green', disabled: !viewer.blob, closeOnClick: false, onClick: () => viewer.blob && saveBlob(viewer.blob, viewer.fileName || 'ARC.pdf') },
                    { label: 'Close', type: 'blue', onClick: closeViewer },
                ]}
            />
            <p className='text-xs text-gray-500'>Only grades from finalized grade sheets of released grading periods are shown. Final grade is the average of the released terms; a final grade of 75 or higher is Passed.</p>
        </div>
    );
};

export default ReportCardComponent;
