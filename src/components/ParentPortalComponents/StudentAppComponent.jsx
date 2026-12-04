import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaTimes, FaPen } from "react-icons/fa";
import Breadcrumb from "../SharedComponents/Breadcrumb";
import ApplicationFormComponent from "./ApplicationFormComponent";

const StudentAppComponent = () => {
    const navigate = useNavigate();

    useEffect(() => {
        document.title = "Student Application Information";
    }, []);

    const breadcrumbItems = [
        { label: "Dashboard", href: "/parent/dashboard" },
        { label: "List of Student", href: "/parent/List-of-student" },
        { label: "Student Application Information", href: "/parent/pendingliststudentform" },
    ];

    const { search } = useLocation();
    const query = new URLSearchParams(search);
    const AppId = query.get("AppId") || null;
    const [isEditing, setIsEditing] = useState(false);
    const [user] = useState(() => {
        const savedUser = localStorage.getItem("userData");
        return savedUser ? JSON.parse(savedUser) : null;
    });

    return (
        <div className="flex">
            <div className="flex-1 min-h-screen bg-gray-50 px-4 py-2">
                <div className="mb-2">
                    <Breadcrumb items={breadcrumbItems} />
                    <div className="flex items-center justify-between mt-1">
                        <h2 className="text-sm font-bold text-black">Student Application Information</h2>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => navigate(-1)}
                                className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 text-sm font-medium rounded-lg flex items-center gap-2 transition-all duration-200"
                            >
                                <FaTimes size={14} />
                                <span>Back</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsEditing((v) => !v)}
                                className={`px-3 py-1.5 text-sm font-medium rounded-lg flex items-center gap-2 transition-all duration-200 ${
                                    isEditing
                                        ? "bg-green-600 hover:bg-green-700 text-white"
                                        : "bg-white border border-green-600 text-green-700 hover:bg-green-50"
                                }`}
                            >
                                <FaPen size={12} />
                                <span>{isEditing ? "Editing On" : "Edit"}</span>
                            </button>
                        </div>
                    </div>
                </div>

                <div className="max-w-full mx-auto">
                    <ApplicationFormComponent isEditing={isEditing} appId={AppId} userId={user?.UserId} />
                </div>
            </div>
        </div>
    );
};

export default StudentAppComponent;
