import StudentHoldManager from "../SharedComponents/StudentHoldManager";
import { fetchHoldList, fetchHoldStudentSearch, fetchCreateHold, fetchClearHold } from "../../states/CfwState/Action";

// CFW office (role 2): Guidance Counselor holds. An active hold keeps the student's ARC from being released.
const cfwHoldApi = { list: fetchHoldList, search: fetchHoldStudentSearch, create: fetchCreateHold, clear: fetchClearHold };

const StudentHoldDataTable = () => <StudentHoldManager office="CFW" api={cfwHoldApi} />;

export default StudentHoldDataTable;
