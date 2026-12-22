import {
    FETCH_ENROLLMENTTABLE_REQUEST, FETCH_ENROLLMENTTABLE_SUCCESS, FETCH_ENROLLMENTTABLE_FAILURE,
    FETCH_STUDENT_INFO_REQUEST, FETCH_STUDENT_INFO_SUCCESS, FETCH_STUDENT_INFO_FAILURE,
    FETCH_UPDATE_STUDENT_INFO_REQUEST, FETCH_UPDATE_STUDENT_INFO_SUCCESS, FETCH_UPDATE_STUDENT_INFO_FAILURE,
    FETCH_INSERT_HOUSE_NAME_REQUEST, FETCH_INSERT_HOUSE_NAME_SUCCESS, FETCH_INSERT_HOUSE_NAME_FAILURE,
    FETCH_GET_HOUSE_NAME_REQUEST, FETCH_GET_HOUSE_NAME_SUCCESS, FETCH_GET_HOUSE_NAME_FAILURE,
    FETCH_GET_HOUSE_STUDENT_REQUEST, FETCH_GET_HOUSE_STUDENT_SUCCESS, FETCH_GET_HOUSE_STUDENT_FAILURE,
    FETCH_INSERT_STUDENT_HOUSE_REQUEST, FETCH_INSERT_STUDENT_HOUSE_SUCCESS, FETCH_INSERT_STUDENT_HOUSE_FAILURE,
    FETCH_GET_STUDENT_HOUSE_LIST_REQUEST, FETCH_GET_STUDENT_HOUSE_LIST_SUCCESS, FETCH_GET_STUDENT_HOUSE_LIST_FAILURE,
    FETCH_SCHOOL_CALENDAR_TABLE_REQUEST, FETCH_SCHOOL_CALENDAR_TABLE_SUCCESS, FETCH_SCHOOL_CALENDAR_TABLE_FAILURE,
    FETCH_SCHOOL_CALENDAR_ACTIVITY_REQUEST, FETCH_SCHOOL_CALENDAR_ACTIVITY_SUCCESS, FETCH_SCHOOL_CALENDAR_ACTIVITY_FAILURE,
    FETCH_INSERT_SCHOOL_CALENDAR_ACTIVITY_REQUEST, FETCH_INSERT_SCHOOL_CALENDAR_ACTIVITY_SUCCESS, FETCH_INSERT_SCHOOL_CALENDAR_ACTIVITY_FAILURE,
    FETCH_UPDATE_SCHOOL_CALENDAR_REQUEST, FETCH_UPDATE_SCHOOL_CALENDAR_SUCCESS, FETCH_UPDATE_SCHOOL_CALENDAR_FAILURE,
    FETCH_DELETE_SCHOOL_CALENDAR_REQUEST, FETCH_DELETE_SCHOOL_CALENDAR_SUCCESS, FETCH_DELETE_SCHOOL_CALENDAR_FAILURE,
    FETCH_ENROLLMENT_HISTORY_TABLE_REQUEST, FETCH_ENROLLMENT_HISTORY_TABLE_SUCCESS, FETCH_ENROLLMENT_HISTORY_TABLE_FAILURE,
    FETCH_INSERT_GRADE_REPORT_TEMPLATE_REQUEST, FETCH_INSERT_GRADE_REPORT_TEMPLATE_SUCCESS, FETCH_INSERT_GRADE_REPORT_TEMPLATE_FAILURE,
    FETCH_GRADE_REPORT_TEMPLATE_REQUEST, FETCH_GRADE_REPORT_TEMPLATE_SUCCESS, FETCH_GRADE_REPORT_TEMPLATE_FAILURE,
    FETCH_ROW_GRADE_REPORT_TEMPLATE_REQUEST, FETCH_ROW_GRADE_REPORT_TEMPLATE_SUCCESS, FETCH_ROW_GRADE_REPORT_TEMPLATE_FAILURE,
    FETCH_SUMMARY_SHEET_TABLE_REQUEST, FETCH_SUMMARY_SHEET_TABLE_SUCCESS, FETCH_SUMMARY_SHEET_TABLE_FAILURE,
    FETCH_GENERATE_SUMMARY_SHEET_REQUEST, FETCH_GENERATE_SUMMARY_SHEET_SUCCESS, FETCH_GENERATE_SUMMARY_SHEET_FAILURE,
    FETCH_SECTION_LIST_BY_LEVEL_ID_REQUEST, FETCH_SECTION_LIST_BY_LEVEL_ID_SUCCESS, FETCH_SECTION_LIST_BY_LEVEL_ID_FAILURE,
    FETCH_SCHOOL_CALENDAR_MASTER_REQUEST, FETCH_SCHOOL_CALENDAR_MASTER_SUCCESS, FETCH_SCHOOL_CALENDAR_MASTER_FAILURE,
    FETCH_INSERT_SCHOOL_CALENDAR_MASTER_REQUEST, FETCH_INSERT_SCHOOL_CALENDAR_MASTER_SUCCESS, FETCH_INSERT_SCHOOL_CALENDAR_MASTER_FAILURE,
    FETCH_SCHOOL_CALENDAR_CHILD_REQUEST, FETCH_SCHOOL_CALENDAR_CHILD_SUCCESS, FETCH_SCHOOL_CALENDAR_CHILD_FAILURE,
    FETCH_INSERT_SCHOOL_CALENDAR_CHILD_REQUEST, FETCH_INSERT_SCHOOL_CALENDAR_CHILD_SUCCESS, FETCH_INSERT_SCHOOL_CALENDAR_CHILD_FAILURE,
    FETCH_STUDENT_DOCUMENTS_LIST_REQUEST, FETCH_STUDENT_DOCUMENTS_LIST_SUCCESS, FETCH_STUDENT_DOCUMENTS_LIST_FAILURE,
    FETCH_STUDENT_DOCUMENT_DETAILS_REQUEST, FETCH_STUDENT_DOCUMENT_DETAILS_SUCCESS, FETCH_STUDENT_DOCUMENT_DETAILS_FAILURE,
    UPLOAD_STUDENT_DOCUMENT_REQUEST, UPLOAD_STUDENT_DOCUMENT_SUCCESS, UPLOAD_STUDENT_DOCUMENT_FAILURE,
    FETCH_UPDATE_SCHOOL_CALENDAR_CHILD_REQUEST, FETCH_UPDATE_SCHOOL_CALENDAR_CHILD_SUCCESS, FETCH_UPDATE_SCHOOL_CALENDAR_CHILD_FAILURE,
    FETCH_DELETE_SCHOOL_CALENDAR_CHILD_REQUEST, FETCH_DELETE_SCHOOL_CALENDAR_CHILD_SUCCESS, FETCH_DELETE_SCHOOL_CALENDAR_CHILD_FAILURE,
} from './ActionType';
import { getToken } from "../../services/tokenServices";

const baseUrl = import.meta.env.VITE_BASE_URL;

export const fetchEnrollmentTableRequest = () => ({ type: FETCH_ENROLLMENTTABLE_REQUEST });
export const fetchEnrollmentTableSuccess = (data) => ({ type: FETCH_ENROLLMENTTABLE_SUCCESS, payload: data });
export const fetchEnrollmentTableFailure = (error) => ({ type: FETCH_ENROLLMENTTABLE_FAILURE, payload: error });

export const fetchEnrollmentTableData = (StartDate, EndDate, page, pageSize, search, schoolYear) => async (dispatch) => {
    dispatch(fetchEnrollmentTableRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            startDate: StartDate || '',
            endDate: EndDate || '',
            page: page,
            pageSize: pageSize,
            search: search || '',
            schoolYear: schoolYear || ''
        });
        const url = `${baseUrl}/sru/student-master-table?${params}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            },
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const res = await response.json();

        dispatch(fetchEnrollmentTableSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchEnrollmentTableFailure(error.message));
        return { ok: false, error: error.message };
    };
};


export const fetchStudentInfoRequest = () => ({ type: FETCH_STUDENT_INFO_REQUEST });
export const fetchStudentInfoSuccess = (data) => ({ type: FETCH_STUDENT_INFO_SUCCESS, payload: data });
export const fetchStudentInfoFailure = (error) => ({ type: FETCH_STUDENT_INFO_FAILURE, payload: error });

export const fetchStudentInfoData = (studentId) => async (dispatch) => {
    dispatch(fetchStudentInfoRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/student-data?studentId=${studentId}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchStudentInfoSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchStudentInfoFailure(error));
        return { ok: false, error };
    };
};

export const fetchUpdateStudentInfoRequest = () => ({ type: FETCH_UPDATE_STUDENT_INFO_REQUEST });
export const fetchUpdateStudentInfoSuccess = (data) => ({ type: FETCH_UPDATE_STUDENT_INFO_SUCCESS, payload: data });
export const fetchUpdateStudentInfoFailure = (error) => ({ type: FETCH_UPDATE_STUDENT_INFO_FAILURE, payload: error });

export const fetchUpdateStudentInfoData = (formData) => async (dispatch) => {
    dispatch(fetchStudentInfoRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/update-student-data`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData),
        });

        const res = await response.json();

        dispatch(fetchUpdateStudentInfoSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchUpdateStudentInfoFailure(error.message));
        return { ok: false, error };
    };
};


export const fetchInsertHouseNameRequest = () => ({ type: FETCH_INSERT_HOUSE_NAME_REQUEST });
export const fetchInsertHouseNameSuccess = (data) => ({ type: FETCH_INSERT_HOUSE_NAME_SUCCESS, payload: data });
export const fetchInsertHouseNameFailure = (error) => ({ type: FETCH_INSERT_HOUSE_NAME_FAILURE, payload: error });

export const fetchInsertHouseNameData = (formData) => async (dispatch) => {
    dispatch(fetchInsertHouseNameRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/insert-house-name`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData),
        });

        const res = await response.json();

        dispatch(fetchInsertHouseNameSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchInsertHouseNameFailure(error.message));
        return { ok: false, error };
    };
};

export const fetchGetHouseNameRequest = () => ({ type: FETCH_GET_HOUSE_NAME_REQUEST });
export const fetchGetHouseNameSuccess = (data) => ({ type: FETCH_GET_HOUSE_NAME_SUCCESS, payload: data });
export const fetchGetHouseNameFailure = (error) => ({ type: FETCH_GET_HOUSE_NAME_FAILURE, payload: error });

export const fetchGetHouseNameData = (page, pageSize, search) => async (dispatch) => {
    dispatch(fetchGetHouseNameRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            page: page,
            pageSize: pageSize,
            search: search || ''
        });
        const url = `${baseUrl}/sru/get-house-list?${params}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            },
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const res = await response.json();

        dispatch(fetchGetHouseNameSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchGetHouseNameFailure(error.message));
        return { ok: false, error: error.message };
    };
};

export const fetchGetHouseStudentRequest = () => ({ type: FETCH_GET_HOUSE_STUDENT_REQUEST });
export const fetchGetHouseStudentSuccess = (data) => ({ type: FETCH_GET_HOUSE_STUDENT_SUCCESS, payload: data });
export const fetchGetHouseStudentFailure = (error) => ({ type: FETCH_GET_HOUSE_STUDENT_FAILURE, payload: error });

export const fetchGetHouseStudentData = (levelId, page, pageSize, search) => async (dispatch) => {
    dispatch(fetchGetHouseStudentRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            levelId: levelId,
            page: page,
            pageSize: pageSize,
            search: search || ''
        });
        const url = `${baseUrl}/sru/get-house-student?${params}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            },
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const res = await response.json();

        dispatch(fetchGetHouseStudentSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchGetHouseStudentFailure(error.message));
        return { ok: false, error: error.message };
    };
};


export const fetchInsertStudentHouseRequest = () => ({ type: FETCH_INSERT_STUDENT_HOUSE_REQUEST });
export const fetchInsertStudentHouseSuccess = (data) => ({ type: FETCH_INSERT_STUDENT_HOUSE_SUCCESS, payload: data });
export const fetchInsertStudentHouseFailure = (error) => ({ type: FETCH_INSERT_STUDENT_HOUSE_FAILURE, payload: error });

export const fetchInsertStudentHouseData = (formData) => async (dispatch) => {
    dispatch(fetchInsertStudentHouseRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/insert-student-house`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData),
        });

        const res = await response.json();

        dispatch(fetchInsertStudentHouseSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchInsertStudentHouseFailure(error.message));
        return { ok: false, error };
    };
};

export const fetchGetStudentHouseListRequest = () => ({ type: FETCH_GET_STUDENT_HOUSE_LIST_REQUEST });
export const fetchGetStudentHouseListSuccess = (data) => ({ type: FETCH_GET_STUDENT_HOUSE_LIST_SUCCESS, payload: data });
export const fetchGetStudentHouseListFailure = (error) => ({ type: FETCH_GET_STUDENT_HOUSE_LIST_FAILURE, payload: error });

export const fetchGetStudentHouseListData = (page, pageSize, search) => async (dispatch) => {
    dispatch(fetchGetStudentHouseListRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            page: page,
            pageSize: pageSize,
            search: search || ''
        });
        const url = `${baseUrl}/sru/get-house-student-list?${params}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            },
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const res = await response.json();

        dispatch(fetchGetStudentHouseListSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchGetStudentHouseListFailure(error.message));
        return { ok: false, error: error.message };
    };
};

export const fetchSchoolCalendarTableRequest = () => ({ type: FETCH_SCHOOL_CALENDAR_TABLE_REQUEST });
export const fetchSchoolCalendarTableSuccess = (data) => ({ type: FETCH_SCHOOL_CALENDAR_TABLE_SUCCESS, payload: data });
export const fetchSchoolCalendarTableFailure = (error) => ({ type: FETCH_SCHOOL_CALENDAR_TABLE_FAILURE, payload: error });


export const fetchSchoolCalendarTableData = (page, pageSize, search) => async (dispatch) => {
    dispatch(fetchSchoolCalendarTableRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            page: page,
            pageSize: pageSize,
            search: search || ''
        });
        const url = `${baseUrl}/sru/get-school-calendar-table?${params}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            },
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const res = await response.json();

        dispatch(fetchSchoolCalendarTableSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchSchoolCalendarTableFailure(error.message));
        return { ok: false, error: error.message };
    };
};

export const fetchSchoolCalendarActivityRequest = () => ({ type: FETCH_SCHOOL_CALENDAR_ACTIVITY_REQUEST });
export const fetchSchoolCalendarActivitySuccess = (data) => ({ type: FETCH_SCHOOL_CALENDAR_ACTIVITY_SUCCESS, payload: data });
export const fetchSchoolCalendarActivityFailure = (error) => ({ type: FETCH_SCHOOL_CALENDAR_ACTIVITY_FAILURE, payload: error });


export const fetchSchoolCalendarActivityData = () => async (dispatch) => {
    dispatch(fetchSchoolCalendarActivityRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/get-school-calendary-activity`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchSchoolCalendarActivitySuccess(res));
        return { ok: true, data: res.data };
    }
    catch (error) {
        dispatch(fetchSchoolCalendarActivityFailure(error.message));
        return { ok: false, error };
    };
};

export const fetchInsertSchoolCalendarActivityRequest = () => ({ type: FETCH_INSERT_SCHOOL_CALENDAR_ACTIVITY_REQUEST });
export const fetchInsertSchoolCalendarActivitySuccess = (data) => ({ type: FETCH_INSERT_SCHOOL_CALENDAR_ACTIVITY_SUCCESS, payload: data });
export const fetchInsertSchoolCalendarActivityFailure = (error) => ({ type: FETCH_INSERT_SCHOOL_CALENDAR_ACTIVITY_FAILURE, payload: error });


export const fetchInsertSchoolCalendarActivityData = (formData) => async (dispatch) => {
    dispatch(fetchInsertSchoolCalendarActivityRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/insert-school-calendary-activity`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData),
        });

        const res = await response.json();

        dispatch(fetchInsertSchoolCalendarActivitySuccess(res));
        return { ok: true, data: res.data };
    }
    catch (error) {
        dispatch(fetchInsertSchoolCalendarActivityFailure(error.message));
        return { ok: false, error };
    };
};

export const fetchEnrollmentHistoryTableRequest = () => ({ type: FETCH_ENROLLMENT_HISTORY_TABLE_REQUEST });
export const fetchEnrollmentHistoryTableSuccess = (data) => ({ type: FETCH_ENROLLMENT_HISTORY_TABLE_SUCCESS, payload: data });
export const fetchEnrollmentHistoryTableFailure = (error) => ({ type: FETCH_ENROLLMENT_HISTORY_TABLE_FAILURE, payload: error });


export const fetchEnrollmentHistoryTableData = (studentId, page, pageSize, search) => async (dispatch) => {
    dispatch(fetchEnrollmentHistoryTableRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/get-enrollment-history-table?studentId=${studentId}&page=${page}&pageSize=${pageSize}&search=${search}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchEnrollmentHistoryTableSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchEnrollmentHistoryTableFailure(error.message));
        return { ok: false, error };
    };
};

export const fetchInsertGradeReportTemplateRequest = () => ({ type: FETCH_INSERT_GRADE_REPORT_TEMPLATE_REQUEST });
export const fetchInsertGradeReportTemplateSuccess = (data) => ({ type: FETCH_INSERT_GRADE_REPORT_TEMPLATE_SUCCESS, payload: data });
export const fetchInsertGradeReportTemplateFailure = (error) => ({ type: FETCH_INSERT_GRADE_REPORT_TEMPLATE_FAILURE, payload: error });


export const fetchInsertGradeReportTemplateData = (formData) => async (dispatch) => {
    dispatch(fetchInsertGradeReportTemplateRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/insert-grade-report-template`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData),
        });

        const res = await response.json();

        dispatch(fetchInsertGradeReportTemplateSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchInsertGradeReportTemplateFailure(error.message));
        return { ok: false, error };
    };
};

export const fetchGradeReportTemplateRequest = () => ({ type: FETCH_GRADE_REPORT_TEMPLATE_REQUEST });
export const fetchGradeReportTemplateSuccess = (data) => ({ type: FETCH_GRADE_REPORT_TEMPLATE_SUCCESS, payload: data });
export const fetchGradeReportTemplateFailure = (error) => ({ type: FETCH_GRADE_REPORT_TEMPLATE_FAILURE, payload: error });


export const fetchGradeReportTemplateData = (page, pageSize, search) => async (dispatch) => {
    dispatch(fetchGradeReportTemplateRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/get-grade-report-template?page=${page}&pageSize=${pageSize}&search=${search}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchGradeReportTemplateSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchGradeReportTemplateFailure(error.message));
        return { ok: false, error };
    };
};

export const fetchRowGradeReportTemplateRequest = () => ({ type: FETCH_ROW_GRADE_REPORT_TEMPLATE_REQUEST });
export const fetchRowGradeReportTemplateSuccess = (data) => ({ type: FETCH_ROW_GRADE_REPORT_TEMPLATE_SUCCESS, payload: data });
export const fetchRowGradeReportTemplateFailure = (error) => ({ type: FETCH_ROW_GRADE_REPORT_TEMPLATE_FAILURE, payload: error });


export const fetchRowGradeReportTemplateData = (reportId) => async (dispatch) => {
    dispatch(fetchRowGradeReportTemplateRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/get-row-grade-report-template?reportId=${reportId}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();
        console.log(res);

        dispatch(fetchRowGradeReportTemplateSuccess(res));
        return { ok: true, data: res.data };
    }
    catch (error) {
        dispatch(fetchRowGradeReportTemplateFailure(error.message));
        return { ok: false, error };
    };
};

export const fetchSummarySheetTableRequest = () => ({ type: FETCH_SUMMARY_SHEET_TABLE_REQUEST });
export const fetchSummarySheetTableSuccess = (data) => ({ type: FETCH_SUMMARY_SHEET_TABLE_SUCCESS, payload: data });
export const fetchSummarySheetTableFailure = (error) => ({ type: FETCH_SUMMARY_SHEET_TABLE_FAILURE, payload: error });


export const fetchSummarySheetTableData = (page, pageSize, search) => async (dispatch) => {
    dispatch(fetchSummarySheetTableRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/get-summary-sheet-table?page=${page}&pageSize=${pageSize}&search=${search}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchSummarySheetTableSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchSummarySheetTableFailure(error.message));
        return { ok: false, error };
    };
};

export const fetchGenerateSummarySheetRequest = () => ({ type: FETCH_GENERATE_SUMMARY_SHEET_REQUEST });
export const fetchGenerateSummarySheetSuccess = (data) => ({ type: FETCH_GENERATE_SUMMARY_SHEET_SUCCESS, payload: data });
export const fetchGenerateSummarySheetFailure = (error) => ({ type: FETCH_GENERATE_SUMMARY_SHEET_FAILURE, payload: error });


export const fetchGenerateSummarySheetData = (payload) => async (dispatch) => {
    dispatch(fetchGenerateSummarySheetRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/generate-summary-sheet`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();

        dispatch(fetchGenerateSummarySheetSuccess(res));
        return { ok: true, data: res.data, message: res.message };
    }
    catch (error) {
        dispatch(fetchGenerateSummarySheetFailure(error.message));
        return { ok: false, error: error.message };
    }
};

export const fetchSectionListByLevelIdRequest = () => ({ type: FETCH_SECTION_LIST_BY_LEVEL_ID_REQUEST });
export const fetchSectionListByLevelIdSuccess = (data) => ({ type: FETCH_SECTION_LIST_BY_LEVEL_ID_SUCCESS, payload: data });
export const fetchSectionListByLevelIdFailure = (error) => ({ type: FETCH_SECTION_LIST_BY_LEVEL_ID_FAILURE, payload: error });

export const fetchSectionListByLevelIdData = (levelId) => async (dispatch) => {
    dispatch(fetchSectionListByLevelIdRequest());
    try{
        const token = getToken();
        const url = `${baseUrl}/sru/get-section-list-by-level-id?levelId=${levelId}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        });

        const res = await response.json();

        dispatch(fetchSectionListByLevelIdSuccess(res));
        return { ok: true, data: res };
    }
    catch(error){
        dispatch(fetchSectionListByLevelIdFailure(error.message));
        return { ok: false, error };
    }
};

// ── Update School Calendar Activity ──────────────────────────────────────────
export const fetchUpdateSchoolCalendarRequest = () => ({ type: FETCH_UPDATE_SCHOOL_CALENDAR_REQUEST });
export const fetchUpdateSchoolCalendarSuccess = (data) => ({ type: FETCH_UPDATE_SCHOOL_CALENDAR_SUCCESS, payload: data });
export const fetchUpdateSchoolCalendarFailure = (error) => ({ type: FETCH_UPDATE_SCHOOL_CALENDAR_FAILURE, payload: error });

export const fetchUpdateSchoolCalendarData = (formData) => async (dispatch) => {
    dispatch(fetchUpdateSchoolCalendarRequest());
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/sru/update-school-calendar-activity`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(formData),
        });
        const res = await response.json();
        dispatch(fetchUpdateSchoolCalendarSuccess(res));
        return { ok: true, data: res };
    } catch (error) {
        dispatch(fetchUpdateSchoolCalendarFailure(error.message));
        return { ok: false, error };
    }
};

// ── Delete School Calendar Activity ──────────────────────────────────────────
export const fetchDeleteSchoolCalendarRequest = () => ({ type: FETCH_DELETE_SCHOOL_CALENDAR_REQUEST });
export const fetchDeleteSchoolCalendarSuccess = (data) => ({ type: FETCH_DELETE_SCHOOL_CALENDAR_SUCCESS, payload: data });
export const fetchDeleteSchoolCalendarFailure = (error) => ({ type: FETCH_DELETE_SCHOOL_CALENDAR_FAILURE, payload: error });

export const fetchDeleteSchoolCalendarData = (calendarId) => async (dispatch) => {
    dispatch(fetchDeleteSchoolCalendarRequest());
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/sru/delete-school-calendar-activity?calendarId=${calendarId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        });
        const res = await response.json();
        dispatch(fetchDeleteSchoolCalendarSuccess(res));
        return { ok: true, data: res };
    } catch (error) {
        dispatch(fetchDeleteSchoolCalendarFailure(error.message));
        return { ok: false, error };
    }
};




// ══════════════════════════════════════════════════════════════════════════════
// SCHOOL CALENDAR MASTER (School Year Management)
// ══════════════════════════════════════════════════════════════════════════════

// ── GET SCHOOL CALENDAR MASTER (School Year List) ────────────────────────────
export const fetchSchoolCalendarMasterRequest = () => ({ type: FETCH_SCHOOL_CALENDAR_MASTER_REQUEST });
export const fetchSchoolCalendarMasterSuccess = (data) => ({ type: FETCH_SCHOOL_CALENDAR_MASTER_SUCCESS, payload: data });
export const fetchSchoolCalendarMasterFailure = (error) => ({ type: FETCH_SCHOOL_CALENDAR_MASTER_FAILURE, payload: error });

export const fetchSchoolCalendarMasterData = (page, pageSize, search) => async (dispatch) => {
    dispatch(fetchSchoolCalendarMasterRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/get-school-calendar-table?page=${page}&pageSize=${pageSize}&search=${search ?? ''}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        });

        const res = await response.json();
        dispatch(fetchSchoolCalendarMasterSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchSchoolCalendarMasterFailure(error.message));
        return { ok: false, error };
    }
};

// ── INSERT SCHOOL CALENDAR MASTER (Create School Year Only) ──────────────────
export const fetchInsertSchoolCalendarMasterRequest = () => ({ type: FETCH_INSERT_SCHOOL_CALENDAR_MASTER_REQUEST });
export const fetchInsertSchoolCalendarMasterSuccess = (data) => ({ type: FETCH_INSERT_SCHOOL_CALENDAR_MASTER_SUCCESS, payload: data });
export const fetchInsertSchoolCalendarMasterFailure = (error) => ({ type: FETCH_INSERT_SCHOOL_CALENDAR_MASTER_FAILURE, payload: error });

export const fetchInsertSchoolCalendarMasterData = (formData) => async (dispatch) => {
    dispatch(fetchInsertSchoolCalendarMasterRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/insert-school-calendar-school-year`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(formData),
        });

        const res = await response.json();
        dispatch(fetchInsertSchoolCalendarMasterSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchInsertSchoolCalendarMasterFailure(error.message));
        return { ok: false, error };
    }
};

// ══════════════════════════════════════════════════════════════════════════════
// SCHOOL CALENDAR CHILD (Activities per School Year)
// ══════════════════════════════════════════════════════════════════════════════

// ── GET SCHOOL CALENDAR CHILD (Activities for specific SY) ───────────────────
export const fetchSchoolCalendarChildRequest = () => ({ type: FETCH_SCHOOL_CALENDAR_CHILD_REQUEST });
export const fetchSchoolCalendarChildSuccess = (data) => ({ type: FETCH_SCHOOL_CALENDAR_CHILD_SUCCESS, payload: data });
export const fetchSchoolCalendarChildFailure = (error) => ({ type: FETCH_SCHOOL_CALENDAR_CHILD_FAILURE, payload: error });

export const fetchSchoolCalendarChildData = (calendarId, page, pageSize, search) => async (dispatch) => {
    dispatch(fetchSchoolCalendarChildRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/get-row-school-calendar-table?calendarId=${calendarId}&page=${page}&pageSize=${pageSize}&search=${search ?? ''}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        });

        const res = await response.json();
        dispatch(fetchSchoolCalendarChildSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchSchoolCalendarChildFailure(error.message));
        return { ok: false, error };
    }
};

// ── INSERT SCHOOL CALENDAR CHILD (Create Activity) ───────────────────────────
export const fetchInsertSchoolCalendarChildRequest = () => ({ type: FETCH_INSERT_SCHOOL_CALENDAR_CHILD_REQUEST });
export const fetchInsertSchoolCalendarChildSuccess = (data) => ({ type: FETCH_INSERT_SCHOOL_CALENDAR_CHILD_SUCCESS, payload: data });
export const fetchInsertSchoolCalendarChildFailure = (error) => ({ type: FETCH_INSERT_SCHOOL_CALENDAR_CHILD_FAILURE, payload: error });

export const fetchInsertSchoolCalendarChildData = (formData) => async (dispatch) => {
    dispatch(fetchInsertSchoolCalendarChildRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/insert-school-calendary-activity`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(formData),
        });

        const res = await response.json();
        dispatch(fetchInsertSchoolCalendarChildSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchInsertSchoolCalendarChildFailure(error.message));
        return { ok: false, error };
    }
};

// ── UPDATE SCHOOL CALENDAR CHILD (Update Activity) ───────────────────────────
export const fetchUpdateSchoolCalendarChildRequest = () => ({ type: FETCH_UPDATE_SCHOOL_CALENDAR_CHILD_REQUEST });
export const fetchUpdateSchoolCalendarChildSuccess = (data) => ({ type: FETCH_UPDATE_SCHOOL_CALENDAR_CHILD_SUCCESS, payload: data });
export const fetchUpdateSchoolCalendarChildFailure = (error) => ({ type: FETCH_UPDATE_SCHOOL_CALENDAR_CHILD_FAILURE, payload: error });

export const fetchUpdateSchoolCalendarChildData = (calendarChildId, formData) => async (dispatch) => {
    dispatch(fetchUpdateSchoolCalendarChildRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/update-school-calendar-activity/${calendarChildId}`;

        const response = await fetch(url, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(formData),
        });

        const res = await response.json();
        dispatch(fetchUpdateSchoolCalendarChildSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchUpdateSchoolCalendarChildFailure(error.message));
        return { ok: false, error };
    }
};

// ── DELETE SCHOOL CALENDAR CHILD (Delete Activity) ───────────────────────────
export const fetchDeleteSchoolCalendarChildRequest = () => ({ type: FETCH_DELETE_SCHOOL_CALENDAR_CHILD_REQUEST });
export const fetchDeleteSchoolCalendarChildSuccess = (data) => ({ type: FETCH_DELETE_SCHOOL_CALENDAR_CHILD_SUCCESS, payload: data });
export const fetchDeleteSchoolCalendarChildFailure = (error) => ({ type: FETCH_DELETE_SCHOOL_CALENDAR_CHILD_FAILURE, payload: error });

export const fetchDeleteSchoolCalendarChildData = (calendarChildId, userId) => async (dispatch) => {
    dispatch(fetchDeleteSchoolCalendarChildRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/delete-school-calendar-activity?calendarChildId=${calendarChildId}&userId=${userId}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        });

        const res = await response.json();
        dispatch(fetchDeleteSchoolCalendarChildSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchDeleteSchoolCalendarChildFailure(error.message));
        return { ok: false, error };
    }
};


// ══════════════════════════════════════════════════════════════════════════════
// Student Documents List
// ══════════════════════════════════════════════════════════════════════════════

export const fetchStudentDocumentsListRequest = () => ({ type: FETCH_STUDENT_DOCUMENTS_LIST_REQUEST });
export const fetchStudentDocumentsListSuccess = (data) => ({ type: FETCH_STUDENT_DOCUMENTS_LIST_SUCCESS, payload: data });
export const fetchStudentDocumentsListFailure = (error) => ({ type: FETCH_STUDENT_DOCUMENTS_LIST_FAILURE, payload: error });

export const fetchStudentDocumentsListData = (studentId, page, pageSize, search) => async (dispatch) => {
    dispatch(fetchStudentDocumentsListRequest());
    
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/get-student-documents-with-template-list?studentId=${studentId}&page=${page}&pageSize=${pageSize}&search=${search}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        const res = await response.json();
        
        dispatch(fetchStudentDocumentsListSuccess(res));
        
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchStudentDocumentsListFailure(error.message));
        
        return { ok: false, error };
    }
};

// ── Student Document Details (for preview/download) ──────────────────────────
export const fetchStudentDocumentDetailsRequest = () => ({ type: FETCH_STUDENT_DOCUMENT_DETAILS_REQUEST });
export const fetchStudentDocumentDetailsSuccess = (data) => ({ type: FETCH_STUDENT_DOCUMENT_DETAILS_SUCCESS, payload: data });
export const fetchStudentDocumentDetailsFailure = (error) => ({ type: FETCH_STUDENT_DOCUMENT_DETAILS_FAILURE, payload: error });

export const fetchStudentDocumentDetailsData = (rowDocChildId) => async (dispatch) => {
    dispatch(fetchStudentDocumentDetailsRequest());
    
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/get-student-document-details?rowDocChildId=${rowDocChildId}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        const res = await response.json();
        
        dispatch(fetchStudentDocumentDetailsSuccess(res));
        
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchStudentDocumentDetailsFailure(error.message));
        
        return { ok: false, error };
    }
};

// ── Upload Student Document ──────────────────────────────────────────────────
export const uploadStudentDocumentRequest = () => ({ type: UPLOAD_STUDENT_DOCUMENT_REQUEST });
export const uploadStudentDocumentSuccess = (data) => ({ type: UPLOAD_STUDENT_DOCUMENT_SUCCESS, payload: data });
export const uploadStudentDocumentFailure = (error) => ({ type: UPLOAD_STUDENT_DOCUMENT_FAILURE, payload: error });

export const uploadStudentDocumentData = (docTempChildId, studentId, userId, file) => async (dispatch) => {
    dispatch(uploadStudentDocumentRequest());
    
    try {
        const token = getToken();
        const formData = new FormData();
        formData.append('DocTempChildId', docTempChildId);
        formData.append('StudentId', studentId);
        formData.append('UserId', userId);
        formData.append('file', file);

        const url = `${baseUrl}/sru/upload-student-document`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        const res = await response.json().catch(() => null);
        if (!response.ok) {
            const message = res?.message || res?.Message || (typeof res === 'string' ? res : 'Failed to upload the document.');
            dispatch(uploadStudentDocumentFailure(message));
            return { ok: false, message };
        }
        dispatch(uploadStudentDocumentSuccess(res));
        return { ok: true, data: res, message: res?.message || res?.Message };
    }
    catch (error) {
        dispatch(uploadStudentDocumentFailure(error.message));
        return { ok: false, error, message: error.message };
    }
};

// ============================================================================
// ARC Releasing (plain async helpers: PDFs/exports are blobs, the page keeps its own state)
// ============================================================================
const arcErrorMessage = async (response, fallback) => {
    const errorData = await response.json().catch(() => ({}));
    return errorData.message || `${fallback} (status ${response.status}).`;
};
const arcFileName = (response, fallback) => {
    const disposition = response.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
    return match ? decodeURIComponent(match[1]) : fallback;
};
const arcQuery = (params) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.append(k, String(v));
    });
    return qs.toString();
};
// School years, sections of the school year and grading periods. calendarId empty = active school year.
export const fetchArcFilters = async (calendarId = '') => {
    try {
        const response = await fetch(`${baseUrl}/sru/get-arc-filters?${arcQuery({ calendarId })}`, { method: 'GET' });
        if (!response.ok) throw new Error(await arcErrorMessage(response, 'Could not load the filters'));
        const res = await response.json();
        return { ok: true, data: res.data };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
// Students of a section with grade status and release state
export const fetchArcList = async ({ calendarId, sectionId, term, search = '', page = 1, pageSize = 10 }) => {
    try {
        const response = await fetch(`${baseUrl}/sru/get-arc-list?${arcQuery({ calendarId, sectionId, term, search, page, pageSize })}`, { method: 'GET' });
        if (!response.ok) throw new Error(await arcErrorMessage(response, 'Could not load the ARC list'));
        const res = await response.json();
        return {
            ok: true,
            data: res.data || [],
            totalRecords: res.totalRecords || 0,
            studentCount: res.studentCount || 0,
            releasedCount: res.releasedCount || 0,
            notReleasedCount: res.notReleasedCount || 0,
        };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
export const fetchArcPdf = async ({ studentId, calendarId, term, download = false }) => {
    try {
        const response = await fetch(`${baseUrl}/sru/arc-pdf/${studentId}?${arcQuery({ calendarId, term, download })}`, { method: 'GET' });
        if (!response.ok) throw new Error(await arcErrorMessage(response, 'Could not load the ARC'));
        const blob = await response.blob();
        return { ok: true, blob, fileName: arcFileName(response, `ARC-${studentId}-${term}.pdf`) };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
// format: 'excel' | 'pdf'. Exports the whole filtered list (no paging).
export const exportArcList = async ({ calendarId, sectionId, term, search = '', format }) => {
    try {
        const response = await fetch(`${baseUrl}/sru/export-arc-list?${arcQuery({ calendarId, sectionId, term, search, format })}`, { method: 'GET' });
        if (!response.ok) throw new Error(await arcErrorMessage(response, 'Could not export the list'));
        const blob = await response.blob();
        return { ok: true, blob, fileName: arcFileName(response, `ARC-Release.${format === 'pdf' ? 'pdf' : 'xlsx'}`) };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
// Releases the ARC of every student listed in the section. Already released students are skipped.
export const releaseArc = async ({ calendarId, sectionId, term }) => {
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/sru/release-arc`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ CalendarId: calendarId, SectionId: sectionId, Term: term }),
        });
        if (!response.ok) throw new Error(await arcErrorMessage(response, 'Could not release the ARC'));
        const res = await response.json();
        return { ok: true, releasedCount: res.releasedCount || 0, alreadyReleasedCount: res.alreadyReleasedCount || 0, blockedCount: res.blockedCount || 0 };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
// ============================================================================
// Pre-Sectioning (plain async helpers; the pages keep their own state)
//   Adviser Teacher: status, my-students, save-my-assignments (403 when the
//   "Pre-Section" School Calendar activity is closed).
//   SRU: filters, list, search-students, add-student, remove, export (.xlsx).
// ============================================================================
const preSectionJson = async (url, options, fallback) => {
    try {
        const response = await fetch(url, options);
        if (!response.ok) {
            return { ok: false, status: response.status, error: await arcErrorMessage(response, fallback) };
        }
        const res = await response.json();
        return { ok: true, data: res.data, message: res.message };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
const preSectionPost = (path, body, fallback) => {
    const token = getToken();
    return preSectionJson(`${baseUrl}/sru/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: body === undefined ? undefined : JSON.stringify(body),
    }, fallback);
};
export const fetchPreSectionStatus = () =>
    preSectionJson(`${baseUrl}/sru/pre-section/status`, { method: 'GET' }, 'Could not load the pre-sectioning status');
export const fetchAdviserPreSection = () =>
    preSectionJson(`${baseUrl}/sru/pre-section/my-students`, { method: 'GET' }, 'Could not load your students');
// assignments: [{ StudentId, TargetSectionId }] (TargetSectionId null removes the assignment)
export const saveAdviserPreSection = (assignments) =>
    preSectionPost('pre-section/save-my-assignments', { Assignments: assignments }, 'Could not save the assignments');
export const fetchPreSectionFilters = () =>
    preSectionJson(`${baseUrl}/sru/pre-section/filters`, { method: 'GET' }, 'Could not load the filters');
// query: { TargetSchoolYear, LevelId, StrandId, AdviserUserId, TargetSectionId, Enrollment, Classification, Search, Page, PageSize }
export const fetchPreSectionList = (query) =>
    preSectionJson(`${baseUrl}/sru/pre-section/list?${arcQuery(query)}`, { method: 'GET' }, 'Could not load the pre-section list');
export const searchPreSectionStudents = (search, targetSchoolYear) =>
    preSectionJson(`${baseUrl}/sru/pre-section/search-students?${arcQuery({ search, targetSchoolYear })}`, { method: 'GET' }, 'Could not search students');
// body: { StudentId, TargetSectionId, TargetSchoolYear, Classification, Remarks }
export const addPreSectionStudent = (body) =>
    preSectionPost('pre-section/add-student', body, 'Could not add the student');
export const removePreSection = (preSectionId) =>
    preSectionPost(`pre-section/remove/${preSectionId}`, undefined, 'Could not remove the student');
export const exportPreSection = async (query) => {
    try {
        const response = await fetch(`${baseUrl}/sru/pre-section/export?${arcQuery(query)}`, { method: 'GET' });
        if (!response.ok) throw new Error(await arcErrorMessage(response, 'Could not download the report'));
        const blob = await response.blob();
        return { ok: true, blob, fileName: arcFileName(response, 'Pre-Section-Report.xlsx') };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};

// Super Admin: School Calendar activities (Active / Draft list, view, create, edit, archive).
// Every call returns { ok, data, message }.
const activityTypeCall = async (path, method = "GET", body) => {
    try {
        const res = await fetch(`${baseUrl}/sru/${path}`, {
            method,
            headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
            return { ok: false, data, message: res.status === 403 ? "Only the Super Admin can manage School Calendar activities." : data?.message || `Request failed (${res.status})` };
        }
        return { ok: true, data, message: data?.Message || data?.message || "" };
    } catch (err) {
        return { ok: false, data: null, message: err.message };
    }
};

export const fetchSchoolCalendarActivityTypes = (status = "active", search = "", page = 1, pageSize = 10) =>
    activityTypeCall(`school-calendar-activity-types?status=${status}&search=${encodeURIComponent(search)}&page=${page}&pageSize=${pageSize}`);
export const fetchSchoolCalendarActivityType = (actId) => activityTypeCall(`school-calendar-activity-types/${actId}`);

// Create / update / archive also refresh the activity list used by the SRU School Calendar dropdown
export const fetchCreateSchoolCalendarActivityType = (body) => async (dispatch) => {
    const res = await activityTypeCall("create-school-calendar-activity-type", "POST", body);
    if (res.ok) dispatch(fetchSchoolCalendarActivityData());
    return res;
};
export const fetchUpdateSchoolCalendarActivityType = (actId, body) => async (dispatch) => {
    const res = await activityTypeCall(`update-school-calendar-activity-type/${actId}`, "POST", body);
    if (res.ok) dispatch(fetchSchoolCalendarActivityData());
    return res;
};
export const fetchArchiveSchoolCalendarActivityType = (actId) => async (dispatch) => {
    const res = await activityTypeCall(`archive-school-calendar-activity-type/${actId}`, "POST");
    if (res.ok) dispatch(fetchSchoolCalendarActivityData());
    return res;
};
// Student Master List: the whole filtered list (no paging) as format 'excel' (.xlsx) or 'pdf'.
// Same filters as fetchEnrollmentTableData. Returns { ok, blob, fileName } or { ok: false, error }.
export const exportStudentMasterList = async ({ startDate = '', endDate = '', search = '', schoolYear = '', format }) => {
    try {
        const response = await fetch(`${baseUrl}/sru/export-student-master-list?${arcQuery({ startDate, endDate, search, schoolYear, format })}`, { method: 'GET' });
        if (!response.ok) throw new Error(await arcErrorMessage(response, 'Could not export the Student Master List'));
        const blob = await response.blob();
        return { ok: true, blob, fileName: arcFileName(response, `Student-Master-List.${format === 'pdf' ? 'pdf' : 'xlsx'}`) };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};

// ============================================================================
// Student Master File: manual entry, Excel template, bulk upload, import logs
// Every call returns { ok, data, message } (blob calls: { ok, blob, fileName, message }).
// ============================================================================
const studentMasterJson = async (path, method = 'GET', body = null) => {
    try {
        const isForm = body instanceof FormData;
        const res = await fetch(`${baseUrl}/sru/${path}`, {
            method,
            headers: isForm ? { Authorization: `Bearer ${getToken()}` } : { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
            body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) return { ok: false, data, message: data?.message || data?.Message || `Request failed (${res.status})` };
        return { ok: true, data, message: data?.Message || data?.message || '' };
    } catch (err) {
        return { ok: false, data: null, message: err.message };
    }
};
export const fetchStudentMasterOptions = () => studentMasterJson('student-master-options');

export const createStudentMaster = (body) => studentMasterJson('create-student-master', 'POST', body);
export const uploadStudentMaster = (file) => {
    const form = new FormData();
    form.append('file', file);
    return studentMasterJson('upload-student-master', 'POST', form);
};
export const fetchStudentImportLogs = ({ batchId = '', result = 'All', search = '', page = 1, pageSize = 20 } = {}) =>
    studentMasterJson(`student-import-logs?${batchId ? `batchId=${batchId}&` : ''}result=${encodeURIComponent(result)}&search=${encodeURIComponent(search)}&page=${page}&pageSize=${pageSize}`);
export const downloadStudentMasterTemplate = async () => {
    try {
        const res = await fetch(`${baseUrl}/sru/student-master-template`, { method: 'GET', headers: { Authorization: `Bearer ${getToken()}` } });
        if (!res.ok) {
            const data = await res.json().catch(() => null);
            return { ok: false, message: data?.message || `Could not download the template (${res.status}).` };
        }
        const disposition = res.headers.get('Content-Disposition') || '';
        const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
        return { ok: true, blob: await res.blob(), fileName: match ? decodeURIComponent(match[1]) : 'Student-Master-File-Template.xlsx' };
    } catch (err) {
        return { ok: false, message: err.message };
    }
};

// ============================================================================
// Generate Student ID (photo capture, card data, print history)
// ============================================================================
const idCardQs = (params = {}) => {
    const qs = Object.entries(params)
        .filter(([, v]) => v !== undefined && v !== null && v !== '')
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
        .join('&');
    return qs ? `?${qs}` : '';
};
export const ID_CARD_BATCH_MAX = 100;
export const fetchIdCardFilters = (calendarId) => studentMasterJson(`id-card/filters${idCardQs({ calendarId })}`);
export const fetchIdCardStudents = (params) => studentMasterJson(`id-card/students${idCardQs(params)}`);
export const fetchIdCardPhoto = (studentId) => studentMasterJson(`id-card/students/${studentId}/photo`);
export const saveIdCardPhoto = (studentId, blob, source, calendarId) => {
    const form = new FormData();
    form.append('photo', blob, `student-${studentId}.jpg`);
    form.append('source', source);
    if (calendarId) form.append('calendarId', calendarId);
    return studentMasterJson(`id-card/students/${studentId}/photo`, 'POST', form);
};
export const fetchIdCards = (body) => studentMasterJson('id-card/cards', 'POST', body);
export const saveIdCardPrintResult = (batchId, printed, remarks = '') =>
    studentMasterJson('id-card/print-result', 'POST', { BatchId: batchId, Printed: printed, Remarks: remarks });
export const fetchIdCardHistory = (studentId) => studentMasterJson(`id-card/students/${studentId}/history`);

// ============================================================================
// SRU Grade Encoding (any section, any term; saved as final, teachers notified)
// ============================================================================
export const fetchGradeEncodingFilters = (calendarId) => studentMasterJson(`grade-encoding/filters${idCardQs({ calendarId })}`);
export const fetchSruGradeSheet = ({ calendarId, term, divId, levelId, sectionId }) =>
    studentMasterJson(`grade-encoding/sheet${idCardQs({ calendarId, term, divId, levelId, sectionId })}`);
export const saveSruGrades = (body) => studentMasterJson('grade-encoding/save', 'POST', body);

// ARC of any school year and term (Student Master File > Enrollment History). -> { ok, blob, message }
export const fetchArcPdfForTerm = async (studentId, calendarId, term) => {
    try {
        const res = await fetch(`${baseUrl}/sru/arc-pdf-term/${studentId}?calendarId=${calendarId}&term=${term}`, {
            method: 'GET',
            headers: { Authorization: `Bearer ${getToken()}` },
        });
        if (!res.ok) {
            const data = await res.json().catch(() => null);
            return { ok: false, message: data?.message || `Could not load the ARC (${res.status}).` };
        }
        return { ok: true, blob: await res.blob() };
    } catch (err) {
        return { ok: false, message: err.message };
    }
};

// ============================================================================
// Enrollment window (School Calendar "Enrollment" activity, per campus): Finance, Finance Head, Accounting, Super Admin
// While a window is open for a campus, parents can choose an Assessment Plan online. -> { ok, data, error }
// ============================================================================
const enrollmentError = async (response, fallback) => {
    const text = await response.text().catch(() => '');
    try { const json = JSON.parse(text); if (json?.message) return json.message; } catch { /* plain text */ }
    return text || `${fallback} (status ${response.status}).`;
};
// GET /sru/enrollment-activity?calendarId= (0 = active school year)
export const fetchEnrollmentActivities = async (calendarId = 0) => {
    try {
        const response = await fetch(`${baseUrl}/sru/enrollment-activity?calendarId=${encodeURIComponent(calendarId || 0)}`, { method: 'GET' });
        if (!response.ok) throw new Error(await enrollmentError(response, 'Could not load the enrollment windows'));
        return { ok: true, data: await response.json() };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
// POST /sru/enrollment-activity { CalendarChildId?, CalendarId, CampusId?, StartDate, EndDate, Remarks }
export const saveEnrollmentActivity = async (payload) => {
    try {
        const response = await fetch(`${baseUrl}/sru/enrollment-activity`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        if (!response.ok) throw new Error(await enrollmentError(response, 'Could not save the enrollment window'));
        return { ok: true, data: await response.json() };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};
// DELETE /sru/enrollment-activity/{calendarChildId}
export const deleteEnrollmentActivity = async (calendarChildId) => {
    try {
        const response = await fetch(`${baseUrl}/sru/enrollment-activity/${encodeURIComponent(calendarChildId)}`, { method: 'DELETE' });
        if (!response.ok) throw new Error(await enrollmentError(response, 'Could not remove the enrollment window'));
        return { ok: true, data: await response.json() };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};