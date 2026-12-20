import StudentHoldManager from "../SharedComponents/StudentHoldManager";
import { fetchHoldList, fetchHoldStudentSearch, fetchCreateHold, fetchClearHold, fetchHoldSubjects } from "../../states/AcademicState/Action";

// Academics Department (roles 6, 20): back-subject holds. An active hold keeps the student's ARC from being released.
const academicHoldApi = { list: fetchHoldList, search: fetchHoldStudentSearch, create: fetchCreateHold, clear: fetchClearHold, subjects: fetchHoldSubjects };

const StudentHoldDataTable = () => <StudentHoldManager office="ACADEMIC" api={academicHoldApi} />;

export default StudentHoldDataTable;
