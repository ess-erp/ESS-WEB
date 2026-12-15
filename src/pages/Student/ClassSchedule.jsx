import { useEffect } from 'react';
import Breadcrumb from '../../components/SharedComponents/Breadcrumb';
import ClassScheduleComponent from '../../components/StudentComponents/ClassScheduleComponent';

const ClassSchedule = () => {
    useEffect(() => {
        document.title = 'Class Schedule | Student';
    }, []);

    const breadcrumbItems = [
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Class Schedule', href: '/student/class-schedule' },
    ];

    return (
        <div className='flex-1 h-screen bg-gray-50 px-6 py-4 overflow-y-auto'>
            <div className='mb-4'>
                <Breadcrumb items={breadcrumbItems} />
                <h2 className='text-sm font-bold text-black mt-2'>Class Schedule</h2>
            </div>
            <section className='flex flex-col space-y-4'>
                <hr className='border-t-1 border-solid border-gray-400 my-2' />
                <div className='flex justify-center'>
                    <h2 className='text-2xl font-bold text-green-500'>My Class Schedule</h2>
                </div>
                <div className='pb-6'>
                    <ClassScheduleComponent />
                </div>
            </section>
        </div>
    );
};

export default ClassSchedule;
