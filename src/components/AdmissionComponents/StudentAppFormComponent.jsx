import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, GraduationCap, CalendarClock, LayoutList } from "lucide-react";
import FormToolbar from "../SharedComponents/FormToolbar";
import ListOfDocsTableComponent from "./ListOfDocsTableComponent";
import GPATableComponent from "./GPATableComponent";
import ExamSchedulerComponent from "./ExamSchedulerComponent";
import AppFormOthersComponent from "./AppFormOthersComponent";
import StudentInfoComponent from "./StudentInfoComponent";
import {
    fetchStudentByIdData
} from "../../states/AdmissionState/Action";

const tabs = [
    { key: "one", label: "List of Documents", icon: FileText },
    { key: "two", label: "Grade Point Average", icon: GraduationCap },
    { key: "three", label: "Examination Scheduler", icon: CalendarClock },
    { key: "four", label: "Others", icon: LayoutList },
];

const StudentAppFormComponent = ({ header }) => {

    const { search } = useLocation();
    const dispatch = useDispatch();
    const query = new URLSearchParams(search);
    const appId = query.get("AppId");
    const [active, setActive] = useState("one");
    const [isEditing, setIsEditing] = useState(false);
    const [user] = useState(() => {
        const savedUser = localStorage.getItem("userData");
        return savedUser ? JSON.parse(savedUser) : null;
    });

    const studentData = useSelector(state => state.admission.studentDataState?.data || {});
    useEffect(() => {
        dispatch(fetchStudentByIdData(appId));
    }, [dispatch, appId]);

    return (
        <div className="space-y-3">
            <FormToolbar header={header} isEditing={isEditing} onToggleEdit={() => setIsEditing((v) => !v)} />
            <StudentInfoComponent isEditing={isEditing} appId={appId} userId={user?.UserId} />
            {/* Other information card */}
            <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
                <div className="px-6 pt-5">
                    <h2 className="text-lg font-bold text-green-700">Other Information</h2>
                    <div className="mt-4 flex flex-wrap gap-2 border-b border-gray-200">
                        {tabs.map(({ key, label, icon: Icon }) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setActive(key)}
                                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg border-b-2 -mb-px transition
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

                <div className="p-6 min-h-[150px]">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={active}
                            initial={{ x: 30, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -30, opacity: 0 }}
                            transition={{ duration: 0.25 }}
                        >
                            {active === "one" && <ListOfDocsTableComponent appId={studentData.AppId} />}
                            {active === "two" && <GPATableComponent divId={studentData.DivId} appId={studentData.AppId} />}
                            {active === "three" && <ExamSchedulerComponent appId={studentData.AppId} levelId={studentData.LevelId} />}
                            {active === "four" && <AppFormOthersComponent appId={studentData.AppId} />}
                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
};

export default StudentAppFormComponent;
