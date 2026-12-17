import { useEffect } from 'react';
import Breadcrumb from '../../components/SharedComponents/Breadcrumb';
import EmployeeCreateComponent from '../../components/HrComponents/EmployeeCreateComponent';
const EmployeeCreate = () => {
    useEffect(() => {
        document.title = 'Add Employee | HRD';
    }, []);
    const breadcrumbItems = [
        { label: 'Human Resources', href: '/hrd/dashboard' },
        { label: 'Employee Directory', href: '/hrd/employee-list' },
        { label: 'Add Employee', href: '/hrd/employee/create' },
    ];
    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4">
            <div className="mb-4">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-sm font-bold text-black mt-2">Add Employee</h2>
            </div>
            <EmployeeCreateComponent />
        </div>
    );
};
export default EmployeeCreate;