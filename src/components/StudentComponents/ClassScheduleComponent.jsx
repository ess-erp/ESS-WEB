import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import DataTable from 'react-data-table-component';
import { CalendarX } from 'lucide-react';
import { fetchMySchedule } from '../../states/StudentState/Action';

const timeRange = (r) => (r.StartTime || r.EndTime ? ` - ${r.EndTime || '-'}` : 'TBA');

const columns = [
    { name: 'Time', selector: (r) => r.StartTime || '', sortable: true, minWidth: '160px', cell: (r) => <span className='text-xs font-semibold text-gray-900'>{timeRange(r)}</span> },
    { name: 'Subject', selector: (r) => r.SubjectName || '', sortable: true, grow: 2, minWidth: '220px',
        cell: (r) => (
            <div className='py-2'>
                <p className='text-sm font-semibold text-gray-900'>{r.SubjectName || '-'}</p>
                {r.SubjectCode && <p className='text-xs text-gray-500'>{r.SubjectCode}</p>}
            </div>
        ) },
    { name: 'Teacher', selector: (r) => r.Teacher || '', sortable: true, grow: 2, minWidth: '200px', cell: (r) => <span className='text-xs text-gray-800'>{r.Teacher || 'TBA'}</span> },
    { name: 'Room', selector: (r) => r.Room || '', sortable: true, minWidth: '100px', cell: (r) => <span className='text-xs text-gray-800'>{r.Room || 'TBA'}</span> },
];

const ClassScheduleComponent = () => {
    const dispatch = useDispatch();
    const { loading = false, data = null, error = '' } = useSelector((s) => s.student?.scheduleState || {});

    useEffect(() => {
        dispatch(fetchMySchedule());
    }, [dispatch]);

    const items = Array.isArray(data?.Items) ? data.Items : [];

    // Group rows by time slot so classes that meet at the same time sit together
    const groups = items.reduce((acc, r) => {
        const key = timeRange(r);
        (acc[key] = acc[key] || []).push(r);
        return acc;
    }, {});

    return (
        <div className='flex flex-col space-y-4'>
            {error && (
                <div className='bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-sm' role='alert'>{error}</div>
            )}

            {data && (
                <div className='bg-white border border-gray-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-sm'>
                    <div><p className='text-xs text-gray-500'>School Year</p><p className='font-semibold'>{data.SchoolYear || '-'}</p></div>
                    <div><p className='text-xs text-gray-500'>Level</p><p className='font-semibold'>{data.LevelName || '-'}</p></div>
                    <div><p className='text-xs text-gray-500'>Section</p><p className='font-semibold'>{data.SectionName || '-'}</p></div>
                    <div><p className='text-xs text-gray-500'>Adviser</p><p className='font-semibold'>{data.Adviser || '-'}</p></div>
                </div>
            )}

            {!loading && data && !data.HasSection && (
                <div className='flex flex-col items-center justify-center bg-white border border-gray-200 rounded-lg py-12 text-gray-500'>
                    <CalendarX size={36} className='mb-2' />
                    <p className='text-sm font-semibold'>You are not assigned to a section for this school year.</p>
                    <p className='text-xs'>Please contact the registrar if you think this is a mistake.</p>
                </div>
            )}

            {!loading && data?.HasSection && items.length === 0 && (
                <div className='flex flex-col items-center justify-center bg-white border border-gray-200 rounded-lg py-12 text-gray-500'>
                    <CalendarX size={36} className='mb-2' />
                    <p className='text-sm font-semibold'>No class schedule has been published for your section yet.</p>
                </div>
            )}

            {(loading || items.length > 0) && (
                <div className='bg-white border border-gray-200 rounded-lg overflow-hidden'>
                    <DataTable
                        columns={columns}
                        data={items}
                        progressPending={loading}
                        highlightOnHover
                        dense
                        noDataComponent={<div className='py-6 text-sm text-gray-500'>No schedule found.</div>}
                    />
                </div>
            )}

            {items.length > 0 && Object.keys(groups).length > 0 && (
                <p className='text-xs text-gray-500'>
                    Showing {items.length} class{items.length === 1 ? '' : 'es'} in {Object.keys(groups).length} time slot{Object.keys(groups).length === 1 ? '' : 's'}.
                    Days of the week are not recorded in the schedule data.
                </p>
            )}
        </div>
    );
};

export default ClassScheduleComponent;
