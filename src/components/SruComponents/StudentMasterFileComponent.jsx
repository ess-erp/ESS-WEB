import { useState } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { History, FileText } from "lucide-react";
import FormToolbar from "../SharedComponents/FormToolbar";
import StudentInfoComponent from "./StudentInfoComponent";
import EnrollmentHistoryComponent from "./EnrollmentHistoryComponent";
import StudentDocumentsTableComponent from "./StudentDocumentsTableComponent";

const tabs = [
    { key: "one", label: "Enrollment History", icon: History },
    { key: "two", label: "List of Documents", icon: FileText },
];

const StudentMasterFileComponent = ({ header }) => {
    const { search } = useLocation();
    const query = new URLSearchParams(search);
    const studentId = query.get("StudentId");
    const [isEditing, setIsEditing] = useState(false);
    const [active, setActive] = useState("one");
    const [user] = useState(() => {
        const savedUser = localStorage.getItem("userData");
        return savedUser ? JSON.parse(savedUser) : null;
    });

    return (
        <div className="space-y-3">
            <FormToolbar header={header} isEditing={isEditing} onToggleEdit={() => setIsEditing((v) => !v)} />
            <StudentInfoComponent studentId={studentId} isEditing={isEditing} userId={user?.UserId} />

            <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
                <div className="px-4 pt-3">
                    <h3 className="text-sm font-bold text-gray-800">Other Information</h3>
                    <div className="mt-2 flex flex-wrap gap-2 border-b border-gray-200">
                        {tabs.map(({ key, label, icon: Icon }) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setActive(key)}
                                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 -mb-px transition
                                    ${active === key
                                        ? "border-green-600 text-green-700 bg-green-50"
                                        : "border-transparent text-gray-500 hover:text-green-700 hover:bg-gray-50"}`}
                            >
                                <Icon size={16} />
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="p-4 min-h-[150px]">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={active}
                            initial={{ x: 30, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -30, opacity: 0 }}
                            transition={{ duration: 0.25 }}
                        >
                            {active === "one" && <EnrollmentHistoryComponent studentId={studentId} />}
                            {active === "two" && <StudentDocumentsTableComponent studentId={studentId} />}
                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
};

export default StudentMasterFileComponent;
