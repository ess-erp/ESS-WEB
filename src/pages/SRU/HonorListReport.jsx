import React, { useEffect } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import HonorListReportComponent from "../../components/SruComponents/HonorListReportComponent";

const HonorListReport = () => {

    useEffect(() => {
        document.title = 'Honor List Report';
    }, []);

    const breadcrumbItems = [
        { label: 'Dashboard', href: '/sru/dashboard' },
        { label: 'Honor List Report', href: '/sru/honorlistreport' }
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-6 py-4">
            <div className="mb-4">
                <Breadcrumb items={breadcrumbItems} />
                <h2 className="text-sm font-bold text-black mt-2">Honor List Report</h2>
            </div>

            <section className="flex justify-center">
                <div className="flex flex-col space-y-4 w-full">
                    <hr className="border-t-1 border-solid border-gray-400 my-6" />
                    <div className="flex justify-center">
                        <h2 className="text-2xl font-bold text-green-500 mt-2">
                            Honor List Report
                        </h2>
                    </div>
                    <div className="bg-blue-50 border border-blue-400 text-blue-700 px-4 py-3 rounded relative" role="alert">
                        <strong className="font-bold">Note: </strong>
                        <span className="block sm:inline">Fill in the filters below and click "Generate Honor List" to view the report.</span>
                    </div>
                    <div>
                        <HonorListReportComponent />
                    </div>
                </div>
            </section>
        </div>
    );
};

export default HonorListReport;
