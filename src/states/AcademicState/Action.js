import {
    FETCH_INSERT_GENERAL_OFFERED_SUBJECTS_REQUEST, FETCH_INSERT_GENERAL_OFFERED_SUBJECTS_SUCCESS, FETCH_INSERT_GENERAL_OFFERED_SUBJECTS_FAILURE,
    FETCH_GENERAL_OFFERED_SUBJECTS_REQUEST, FETCH_GENERAL_OFFERED_SUBJECTS_SUCCESS, FETCH_GENERAL_OFFERED_SUBJECTS_FAILURE,
    UPDATE_GENERAL_OFFERED_SUBJECT_REQUEST, UPDATE_GENERAL_OFFERED_SUBJECT_SUCCESS, UPDATE_GENERAL_OFFERED_SUBJECT_FAILURE,
    TOGGLE_GENERAL_OFFERED_SUBJECT_STATUS_REQUEST, TOGGLE_GENERAL_OFFERED_SUBJECT_STATUS_SUCCESS, TOGGLE_GENERAL_OFFERED_SUBJECT_STATUS_FAILURE,
    FETCH_INSERT_NON_CURRICULUM_SUBJECT_REQUEST, FETCH_INSERT_NON_CURRICULUM_SUBJECT_SUCCESS, FETCH_INSERT_NON_CURRICULUM_SUBJECT_FAILURE,
    FETCH_NON_CURRICULUM_SUBJECT_REQUEST, FETCH_NON_CURRICULUM_SUBJECT_SUCCESS, FETCH_NON_CURRICULUM_SUBJECT_FAILURE,
    UPDATE_NON_CURRICULUM_SUBJECT_REQUEST, UPDATE_NON_CURRICULUM_SUBJECT_SUCCESS, UPDATE_NON_CURRICULUM_SUBJECT_FAILURE,
    TOGGLE_NON_CURRICULUM_SUBJECT_STATUS_REQUEST, TOGGLE_NON_CURRICULUM_SUBJECT_STATUS_SUCCESS, TOGGLE_NON_CURRICULUM_SUBJECT_STATUS_FAILURE,
    // FETCH_SUBJECT_SCHEDULE_LOAD_REQUEST, FETCH_SUBJECT_SCHEDULE_LOAD_SUCCESS, FETCH_SUBJECT_SCHEDULE_LOAD_FAILURE,
    FETCH_SECTION_LIST_REQUEST, FETCH_SECTION_LIST_SUCCESS, FETCH_SECTION_LIST_FAILURE,
    FETCH_NON_CURRICULUM_REQUEST, FETCH_NON_CURRICULUM_SUCCESS, FETCH_NON_CURRICULUM_FAILURE,
    FETCH_CURRICULUM_AND_NON_CURRICULUM_SUBJECT_REQUEST, FETCH_CURRICULUM_AND_NON_CURRICULUM_SUBJECT_SUCCESS, FETCH_CURRICULUM_AND_NON_CURRICULUM_SUBJECT_FAILURE,
    FETCH_INSERT_SUBJECT_SCHEDULE_REQUEST, FETCH_INSERT_SUBJECT_SCHEDULE_SUCCESS, FETCH_INSERT_SUBJECT_SCHEDULE_FAILURE,
    FETCH_SUBJECT_SCHEDULE_TABLE_REQUEST, FETCH_SUBJECT_SCHEDULE_TABLE_SUCCESS, FETCH_SUBJECT_SCHEDULE_TABLE_FAILURE,
    FETCH_MASTER_SUBJECT_SCHEDULE_TABLE_REQUEST, FETCH_MASTER_SUBJECT_SCHEDULE_TABLE_SUCCESS, FETCH_MASTER_SUBJECT_SCHEDULE_TABLE_FAILURE,
    FETCH_SECTION_SUBJECT_SCHEDULE_TABLE_REQUEST, FETCH_SECTION_SUBJECT_SCHEDULE_TABLE_SUCCESS, FETCH_SECTION_SUBJECT_SCHEDULE_TABLE_FAILURE,
    FETCH_TEACHER_LIST_REQUEST, FETCH_TEACHER_LIST_SUCCESS, FETCH_TEACHER_LIST_FAILURE,
    FETCH_TEACHER_TABLE_REQUEST, FETCH_TEACHER_TABLE_SUCCESS, FETCH_TEACHER_TABLE_FAILURE,
    FETCH_ADVISER_NON_ADVISER_REQUEST, FETCH_ADVISER_NON_ADVISER_SUCCESS, FETCH_ADVISER_NON_ADVISER_FAILURE,
    FETCH_TEACHER_ALREADY_ASSIGN_REQUEST, FETCH_TEACHER_ALREADY_ASSIGN_SUCCESS, FETCH_TEACHER_ALREADY_ASSIGN_FAILURE,
    FETCH_INSERT_FACULTY_LOAD_REQUEST, FETCH_INSERT_FACULTY_LOAD_SUCCESS, FETCH_INSERT_FACULTY_LOAD_FAILURE,
    FETCH_FACULTY_LOAD_TABLE_REQUEST, FETCH_FACULTY_LOAD_TABLE_SUCCESS, FETCH_FACULTY_LOAD_TABLE_FAILURE,
    FETCH_FACULTY_LOAD_ROW_TABLE_REQUEST, FETCH_FACULTY_LOAD_ROW_TABLE_SUCCESS, FETCH_FACULTY_LOAD_ROW_TABLE_FAILURE,
    FETCH_SECTION_PER_LEVEL_REQUEST, FETCH_SECTION_PER_LEVEL_SUCCESS, FETCH_SECTION_PER_LEVEL_FAILURE,
    FETCH_INSERT_CURRICULUM_PER_LEVEL_REQUEST, FETCH_INSERT_CURRICULUM_PER_LEVEL_SUCCESS, FETCH_INSERT_CURRICULUM_PER_LEVEL_FAILURE,
    FETCH_CURRICULUM_PER_LEVEL_REQUEST, FETCH_CURRICULUM_PER_LEVEL_SUCCESS, FETCH_CURRICULUM_PER_LEVEL_FAILURE,
    FETCH_CURRICULUM_LIST_REQUEST, FETCH_CURRICULUM_LIST_SUCCESS, FETCH_CURRICULUM_LIST_FAILURE,
    FETCH_CURRICULUM_TABLE_REQUEST, FETCH_CURRICULUM_TABLE_SUCCESS, FETCH_CURRICULUM_TABLE_FAILURE,
    FETCH_STUDENT_HOLD_TABLE_REQUEST, FETCH_STUDENT_HOLD_TABLE_SUCCESS, FETCH_STUDENT_HOLD_TABLE_FAILURE,
    CREATE_STUDENT_HOLD_REQUEST, CREATE_STUDENT_HOLD_SUCCESS, CREATE_STUDENT_HOLD_FAILURE,
    REMOVE_STUDENT_HOLD_REQUEST, REMOVE_STUDENT_HOLD_SUCCESS, REMOVE_STUDENT_HOLD_FAILURE,
    SEARCH_STUDENT_FOR_HOLD_REQUEST, SEARCH_STUDENT_FOR_HOLD_SUCCESS, SEARCH_STUDENT_FOR_HOLD_FAILURE,
    FETCH_INSERT_SECTION_NAME_REQUEST, FETCH_INSERT_SECTION_NAME_SUCCESS, FETCH_INSERT_SECTION_NAME_FAILURE,
    FETCH_GET_SECTION_NAME_REQUEST, FETCH_GET_SECTION_NAME_SUCCESS, FETCH_GET_SECTION_NAME_FAILURE,
    FETCH_GET_ENROLLED_STUDENT_REQUEST, FETCH_GET_ENROLLED_STUDENT_SUCCESS, FETCH_GET_ENROLLED_STUDENT_FAILURE,
    FETCH_INSERT_STUDENT_SECTION_REQUEST, FETCH_INSERT_STUDENT_SECTION_SUCCESS, FETCH_INSERT_STUDENT_SECTION_FAILURE,
    FETCH_GET_STUDENT_SECTION_LIST_REQUEST, FETCH_GET_STUDENT_SECTION_LIST_SUCCESS, FETCH_GET_STUDENT_SECTION_LIST_FAILURE,
    FETCH_STUDENTS_IN_SECTION_REQUEST, FETCH_STUDENTS_IN_SECTION_SUCCESS, FETCH_STUDENTS_IN_SECTION_FAILURE,
    UPDATE_STUDENT_SECTION_REQUEST, UPDATE_STUDENT_SECTION_SUCCESS, UPDATE_STUDENT_SECTION_FAILURE,
    DELETE_SECTION_REQUEST, DELETE_SECTION_SUCCESS, DELETE_SECTION_FAILURE,
    DELETE_INACTIVE_SECTION_REQUEST, DELETE_INACTIVE_SECTION_SUCCESS, DELETE_INACTIVE_SECTION_FAILURE,
} from "./ActionType";
import { getToken } from "../../services/tokenServices";

const baseUrl = import.meta.env.VITE_BASE_URL;

export const fetchInsertGeneralOfferedSubjectsRequest = () => ({ type: FETCH_INSERT_GENERAL_OFFERED_SUBJECTS_REQUEST });
export const fetchInsertGeneralOfferedSubjectsSuccess = (data) => ({ type: FETCH_INSERT_GENERAL_OFFERED_SUBJECTS_SUCCESS, payload: data });
export const fetchInsertGeneralOfferedSubjectsFailure = (error) => ({ type: FETCH_INSERT_GENERAL_OFFERED_SUBJECTS_FAILURE, payload: error });

export const fetchInsertGeneralOfferedSubjectsData = (formData) => async (dispatch) => {
    dispatch(fetchInsertGeneralOfferedSubjectsRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/insert-general-offered-subject`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData),
        });

        const res = await response.json();

        dispatch(fetchInsertGeneralOfferedSubjectsSuccess(res));
        return { ok: true, data: res.data };
    }
    catch (error) {
        dispatch(fetchInsertGeneralOfferedSubjectsFailure(error.message));
        return { ok: false, error };
    }
};


export const fetchGeneralOfferedSubjectRequest = () => ({ type: FETCH_GENERAL_OFFERED_SUBJECTS_REQUEST });
export const fetchGeneralOfferedSubjectSuccess = (data) => ({ type: FETCH_GENERAL_OFFERED_SUBJECTS_SUCCESS, payload: data });
export const fetchGeneralOfferedSubjectFailure = (error) => ({ type: FETCH_GENERAL_OFFERED_SUBJECTS_FAILURE, payload: error });

export const fetchGeneralOfferedSubjectData = (page, pageSize, search, schoolYear = '') => async (dispatch) => {
    dispatch(fetchGeneralOfferedSubjectRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-general-offered-subject?page=${page}&pageSize=${pageSize}&search=${search}&schoolYear=${schoolYear}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchGeneralOfferedSubjectSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchGeneralOfferedSubjectFailure(error.message));
        return { ok: false, error };
    }
};

export const fetchInsertNonCurriculumSubjectRequest = () => ({ type: FETCH_INSERT_NON_CURRICULUM_SUBJECT_REQUEST });
export const fetchInsertNonCurriculumSubjectSuccess = (data) => ({ type: FETCH_INSERT_NON_CURRICULUM_SUBJECT_SUCCESS, payload: data });
export const fetchInsertNonCurriculumSubjectFailure = (error) => ({ type: FETCH_INSERT_NON_CURRICULUM_SUBJECT_FAILURE, payload: error });

export const fetchInsertNonCurriculumSubjectData = (formData) => async (dispatch) => {
    dispatch(fetchInsertNonCurriculumSubjectRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/insert-non-curriculum-subject`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData),
        });

        const res = await response.json();

        dispatch(fetchInsertNonCurriculumSubjectSuccess(res));
        return { ok: true, data: res.data };
    }
    catch (error) {
        dispatch(fetchInsertNonCurriculumSubjectFailure(error.message));
        return { ok: false, error };
    }
};


export const fetchNonCurriculumSubjectRequest = () => ({ type: FETCH_NON_CURRICULUM_SUBJECT_REQUEST });
export const fetchNonCurriculumSubjectSuccess = (data) => ({ type: FETCH_NON_CURRICULUM_SUBJECT_SUCCESS, payload: data });
export const fetchNonCurriculumSubjectFailure = (error) => ({ type: FETCH_NON_CURRICULUM_SUBJECT_FAILURE, payload: error });

export const fetchNonCurriculumSubjectData = (page, pageSize, search, schoolYear = '') => async (dispatch) => {
    dispatch(fetchNonCurriculumSubjectRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-non-curriculum-subject?page=${page}&pageSize=${pageSize}&search=${search}&schoolYear=${schoolYear}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchNonCurriculumSubjectSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchNonCurriculumSubjectFailure(error.message));
        return { ok: false, error };
    }
};


// export const fetchSubjectScheduleLoadRequest = () => ({ type: FETCH_SUBJECT_SCHEDULE_LOAD_REQUEST });
// export const fetchSubjectScheduleLoadSuccess = (data) => ({ type: FETCH_SUBJECT_SCHEDULE_LOAD_SUCCESS, payload: data });
// export const fetchSubjectScheduleLoadFailure = (error) => ({ type: FETCH_SUBJECT_SCHEDULE_LOAD_FAILURE, payload: error });

// export const fetchSubjectScheduleLoadData = (page, pageSize, search) => async (dispatch) => {
//     dispatch(fetchSubjectScheduleLoadRequest());
//     try {
//         const token = getToken();
//         const url = `${baseUrl}/academic/get-subject-schedule-load?page=${page}&pageSize=${pageSize}&search=${search}`;

//         const response = await fetch(url, {
//             method: 'POST',
//             headers: {
//                 'Content-Type': 'application/json',
//                 'Authorization': `Bearer ${token}`
//             },
//         });

//         const res = await response.json();

//         dispatch(fetchSubjectScheduleLoadSuccess(res));
//         return { ok: true, data: res.data, totalRecords: res.totalRecords };
//     }
//     catch (error) {
//         dispatch(fetchSubjectScheduleLoadFailure(error.message));
//         return { ok: false, error };
//     }
// };

export const fetchSectionListRequest = () => ({ type: FETCH_SECTION_LIST_REQUEST });
export const fetchSectionListSuccess = (data) => ({ type: FETCH_SECTION_LIST_SUCCESS, payload: data });
export const fetchSectionListFailure = (error) => ({ type: FETCH_SECTION_LIST_FAILURE, payload: error });

export const fetchSectionListData = () => async (dispatch) => {
    dispatch(fetchSectionListRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-section-list`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchSectionListSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchSectionListFailure(error.message));
        return { ok: false, error };
    }
};

export const fetchNonCurriculumRequest = () => ({ type: FETCH_NON_CURRICULUM_REQUEST });
export const fetchNonCurriculumSuccess = (data) => ({ type: FETCH_NON_CURRICULUM_SUCCESS, payload: data });
export const fetchNonCurriculumFailure = (error) => ({ type: FETCH_NON_CURRICULUM_FAILURE, payload: error });

export const fetchNonCurriculumData = (page, pageSize, search) => async (dispatch) => {
    dispatch(fetchNonCurriculumRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-non-curriculum?page=${page}&pageSize=${pageSize}&search=${search}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchNonCurriculumSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchNonCurriculumFailure(error.message));
        return { ok: false, error };
    }
};

export const fetchCurriculumAndNonCurriculumSubjectRequest = () => ({ type: FETCH_CURRICULUM_AND_NON_CURRICULUM_SUBJECT_REQUEST });
export const fetchCurriculumAndNonCurriculumSubjectSuccess = (data) => ({ type: FETCH_CURRICULUM_AND_NON_CURRICULUM_SUBJECT_SUCCESS, payload: data });
export const fetchCurriculumAndNonCurriculumSubjectFailure = (error) => ({ type: FETCH_CURRICULUM_AND_NON_CURRICULUM_SUBJECT_FAILURE, payload: error });

export const fetchCurriculumAndNonCurriculumSubjectData = (page, pageSize, search) => async (dispatch) => {
    dispatch(fetchCurriculumAndNonCurriculumSubjectRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-curriculum-and-non-curriculum?page=${page}&pageSize=${pageSize}&search=${search}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchCurriculumAndNonCurriculumSubjectSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchCurriculumAndNonCurriculumSubjectFailure(error.message));
        return { ok: false, error };
    }
};

export const fetchInsertSubjectScheduleRequest = () => ({ type: FETCH_INSERT_SUBJECT_SCHEDULE_REQUEST });
export const fetchInsertSubjectScheduleSuccess = (data) => ({ type: FETCH_INSERT_SUBJECT_SCHEDULE_SUCCESS, payload: data });
export const fetchInsertSubjectScheduleFailure = (error) => ({ type: FETCH_INSERT_SUBJECT_SCHEDULE_FAILURE, payload: error });

export const fetchInsertSubjectScheduleData = (payload) => async (dispatch) => {
    dispatch(fetchInsertSubjectScheduleRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/insert-subject-schedule`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload),
        });

        const res = await response.json();

        dispatch(fetchInsertSubjectScheduleSuccess(res));
        return { ok: true, data: res.data };
    }
    catch (error) {
        dispatch(fetchInsertSubjectScheduleFailure(error.message));
        return { ok: false, error };
    }
};

export const fetchSubjectScheduleTableRequest = () => ({ type: FETCH_SUBJECT_SCHEDULE_TABLE_REQUEST });
export const fetchSubjectScheduleTableSuccess = (data) => ({ type: FETCH_SUBJECT_SCHEDULE_TABLE_SUCCESS, payload: data });
export const fetchSubjectScheduleTableFailure = (error) => ({ type: FETCH_SUBJECT_SCHEDULE_TABLE_FAILURE, payload: error });

export const fetchSubjectScheduleTableData = (page, pageSize, search) => async (dispatch) => {
    dispatch(fetchSubjectScheduleTableRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-subject-schedule-table?page=${page}&pageSize=${pageSize}&search=${search}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchSubjectScheduleTableSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchSubjectScheduleTableFailure(error.message));
        return { ok: false, error };
    }
};

export const fetchMasterSubjectScheduleTableRequest = () => ({ type: FETCH_MASTER_SUBJECT_SCHEDULE_TABLE_REQUEST });
export const fetchMasterSubjectScheduleTableSuccess = (data) => ({ type: FETCH_MASTER_SUBJECT_SCHEDULE_TABLE_SUCCESS, payload: data });
export const fetchMasterSubjectScheduleTableFailure = (error) => ({ type: FETCH_MASTER_SUBJECT_SCHEDULE_TABLE_FAILURE, payload: error });

export const fetchMasterSubjectScheduleTableData = (mainSecId, page, pageSize, search) => async (dispatch) => {
    dispatch(fetchMasterSubjectScheduleTableRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-master-subject-schedule-table?mainSecId=${mainSecId}&page=${page}&pageSize=${pageSize}&search=${search}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchMasterSubjectScheduleTableSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchMasterSubjectScheduleTableFailure(error.message));
        return { ok: false, error };
    }
};

export const fetchSectionSubjectScheduleTableRequest = () => ({ type: FETCH_SECTION_SUBJECT_SCHEDULE_TABLE_REQUEST });
export const fetchSectionSubjectScheduleTableSuccess = (data) => ({ type: FETCH_SECTION_SUBJECT_SCHEDULE_TABLE_SUCCESS, payload: data });
export const fetchSectionSubjectScheduleTableFailure = (error) => ({ type: FETCH_SECTION_SUBJECT_SCHEDULE_TABLE_FAILURE, payload: error });

export const fetchSectionSubjectScheduleTableData = (sectionId, page, pageSize, search) => async (dispatch) => {
    dispatch(fetchSectionSubjectScheduleTableRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-section-subject-schedule-table?sectionId=${sectionId}&page=${page}&pageSize=${pageSize}&search=${search}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchSectionSubjectScheduleTableSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchSectionSubjectScheduleTableFailure(error.message));
        return { ok: false, error };
    }
};

export const fetchTeacherListRequest = () => ({ type: FETCH_TEACHER_LIST_REQUEST });
export const fetchTeacherListSuccess = (data) => ({ type: FETCH_TEACHER_LIST_SUCCESS, payload: data });
export const fetchTeacherListFailure = (error) => ({ type: FETCH_TEACHER_LIST_FAILURE, payload: error });

export const fetchTeacherListData = (status) => async (dispatch) => {
    dispatch(fetchTeacherListRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-teacher-list?status=${status}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchTeacherListSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchTeacherListFailure(error.message));
        return { ok: false, error };
    }
};

export const fetchTeacherTableRequest = () => ({ type: FETCH_TEACHER_TABLE_REQUEST });
export const fetchTeacherTableSuccess = (data) => ({ type: FETCH_TEACHER_TABLE_SUCCESS, payload: data });
export const fetchTeacherTableFailure = (error) => ({ type: FETCH_TEACHER_TABLE_FAILURE, payload: error });

export const fetchTeacherTableData = (page, pageSize, search) => async (dispatch) => {
    dispatch(fetchTeacherTableRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-teacher-table?page=${page}&pageSize=${pageSize}&search=${search}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchTeacherTableSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchTeacherTableFailure(error.message));
        return { ok: false, error };
    }
};


export const fetchInsertAdviserNonAdviserRequest = () => ({ type: FETCH_ADVISER_NON_ADVISER_REQUEST });
export const fetchInsertAdviserNonAdviserSuccess = (data) => ({ type: FETCH_ADVISER_NON_ADVISER_SUCCESS, payload: data });
export const fetchInsertAdviserNonAdviserFailure = (error) => ({ type: FETCH_ADVISER_NON_ADVISER_FAILURE, payload: error });

export const fetchInsertAdviserNonAdviserData = (employeeId, assign) => async (dispatch) => {
    dispatch(fetchInsertAdviserNonAdviserRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/insert-adviser-non-adviser?employeeId=${employeeId}&assign=${assign}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchInsertAdviserNonAdviserSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchInsertAdviserNonAdviserFailure(error.message));
        return { ok: false, error };
    }
};

export const fetchTeacherAlreadyAssignRequest = () => ({ type: FETCH_TEACHER_ALREADY_ASSIGN_REQUEST });
export const fetchTeacherAlreadyAssignSuccess = (data) => ({ type: FETCH_TEACHER_ALREADY_ASSIGN_SUCCESS, payload: data });
export const fetchTeacherAlreadyAssignFailure = (error) => ({ type: FETCH_TEACHER_ALREADY_ASSIGN_FAILURE, payload: error });

export const fetchTeacherAlreadyAssignData = (page, pageSize, search) => async (dispatch) => {
    dispatch(fetchTeacherAlreadyAssignRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-teacher-already-assign?page=${page}&pageSize=${pageSize}&search=${search}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchTeacherAlreadyAssignSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchTeacherAlreadyAssignFailure(error.message));
        return { ok: false, error };
    }
};

export const fetchInsertFacultyLoadRequest = () => ({ type: FETCH_INSERT_FACULTY_LOAD_REQUEST });
export const fetchInsertFacultyLoadSuccess = (data) => ({ type: FETCH_INSERT_FACULTY_LOAD_SUCCESS, payload: data });
export const fetchInsertFacultyLoadFailure = (error) => ({ type: FETCH_INSERT_FACULTY_LOAD_FAILURE, payload: error });

export const fetchInsertFacultyLoadData = (formData) => async (dispatch) => {
    dispatch(fetchInsertFacultyLoadRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/insert-faculty-load`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData),
        });

        const res = await response.json();

        dispatch(fetchInsertFacultyLoadSuccess(res));
        return { ok: true, data: res.data };
    }
    catch (error) {
        dispatch(fetchInsertFacultyLoadFailure(error.message));
        return { ok: false, error };
    }
};

export const fetchFacultyLoadTableRequest = () => ({ type: FETCH_FACULTY_LOAD_TABLE_REQUEST });
export const fetchFacultyLoadTableSuccess = (data) => ({ type: FETCH_FACULTY_LOAD_TABLE_SUCCESS, payload: data });
export const fetchFacultyLoadTableFailure = (error) => ({ type: FETCH_FACULTY_LOAD_TABLE_FAILURE, payload: error });

export const fetchFacultyLoadTableData = (page, pageSize, search, schoolYear = "") => async (dispatch) => {
    dispatch(fetchFacultyLoadTableRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-faculty-load-table?page=${page}&pageSize=${pageSize}&search=${search}&schoolYear=${schoolYear}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchFacultyLoadTableSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchFacultyLoadTableFailure(error.message));
        return { ok: false, error };
    }
};

export const fetchFacultyLoadRowTableRequest = () => ({ type: FETCH_FACULTY_LOAD_ROW_TABLE_REQUEST });
export const fetchFacultyLoadRowTableSuccess = (data) => ({ type: FETCH_FACULTY_LOAD_ROW_TABLE_SUCCESS, payload: data });
export const fetchFacultyLoadRowTableFailure = (error) => ({ type: FETCH_FACULTY_LOAD_ROW_TABLE_FAILURE, payload: error });

export const fetchFacultyLoadRowTableData = (loadId, page, pageSize, search) => async (dispatch) => {
    dispatch(fetchFacultyLoadRowTableRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-faculty-load-row-table?loadId=${loadId}&page=${page}&pageSize=${pageSize}&search=${search}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchFacultyLoadRowTableSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchFacultyLoadRowTableFailure(error.message));
        return { ok: false, error };
    }
};

export const fetchSectionPerLevelRequest = () => ({ type: FETCH_SECTION_PER_LEVEL_REQUEST });
export const fetchSectionPerLevelSuccess = (data) => ({ type: FETCH_SECTION_PER_LEVEL_SUCCESS, payload: data });
export const fetchSectionPerLevelFailure = (error) => ({ type: FETCH_SECTION_PER_LEVEL_FAILURE, payload: error });
1
export const fetchSectionPerLevelData = (levelId) => async (dispatch) => {
    dispatch(fetchSectionPerLevelRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-section-per-level?levelId=${levelId}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchSectionPerLevelSuccess(res));
        return { ok: true, data: res.data };
    }
    catch (error) {
        dispatch(fetchSectionPerLevelFailure(error.message));
        return { ok: false, error };
    }
};

export const fetchInsertCurriculumPerLevelRequest = () => ({ type: FETCH_INSERT_CURRICULUM_PER_LEVEL_REQUEST });
export const fetchInsertCurriculumPerLevelSuccess = (data) => ({ type: FETCH_INSERT_CURRICULUM_PER_LEVEL_SUCCESS, payload: data });
export const fetchInsertCurriculumPerLevelFailure = (error) => ({ type: FETCH_INSERT_CURRICULUM_PER_LEVEL_FAILURE, payload: error });

export const fetchInsertCurriculumPerLevelData = (payload) => async (dispatch) => {
    dispatch(fetchInsertCurriculumPerLevelRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/insert-curriculum-per-level`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload),
        });

        const res = await response.json();

        dispatch(fetchInsertCurriculumPerLevelSuccess(res));
        return { ok: true, data: res.data };
    }
    catch (error) {
        dispatch(fetchInsertCurriculumPerLevelFailure(error.message));
        return { ok: false, error };
    }
};

export const fetctCurriculumPerLevelRequest = () => ({ type: FETCH_CURRICULUM_PER_LEVEL_REQUEST });
export const fetchCurriculumPerLevelSuccess = (data) => ({ type: FETCH_CURRICULUM_PER_LEVEL_SUCCESS, payload: data });
export const fetchCurriculumPerLevelFailure = (error) => ({ type: FETCH_CURRICULUM_PER_LEVEL_FAILURE, payload: error });

export const fetchCurriculumPerLevelData = (page, pageSize, search, schoolYear = '') => async (dispatch) => {
    dispatch(fetctCurriculumPerLevelRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-curriculum-per-level?page=${page}&pageSize=${pageSize}&search=${search}&schoolYear=${schoolYear}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchCurriculumPerLevelSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchCurriculumPerLevelFailure(error.message));
        return { ok: false, error };
    }
};

export const fetctCurriculumListRequest = () => ({ type: FETCH_CURRICULUM_LIST_REQUEST });
export const fetchCurriculumListSuccess = (data) => ({ type: FETCH_CURRICULUM_LIST_SUCCESS, payload: data });
export const fetchCurriculumListFailure = (error) => ({ type: FETCH_CURRICULUM_LIST_FAILURE, payload: error });

export const fetchCurriculumListData = (levelId) => async (dispatch) => {
    dispatch(fetctCurriculumListRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-curriculum-list?levelId=${levelId}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchCurriculumListSuccess(res));
        return { ok: true, data: res.data };
    }
    catch (error) {
        dispatch(fetchCurriculumListFailure(error.message));
        return { ok: false, error };
    }
};

export const fetctCurriculumTableRequest = () => ({ type: FETCH_CURRICULUM_TABLE_REQUEST });
export const fetchCurriculumTableSuccess = (data) => ({ type: FETCH_CURRICULUM_TABLE_SUCCESS, payload: data });
export const fetchCurriculumTableFailure = (error) => ({ type: FETCH_CURRICULUM_TABLE_FAILURE, payload: error });

export const fetchCurriculumTableData = (curId, page, pageSize, search) => async (dispatch) => {
    dispatch(fetctCurriculumTableRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-curriculum-table?curId=${curId}&page=${page}&pageSize=${pageSize}&search=${search}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();
        console.log(res);
        dispatch(fetchCurriculumTableSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchCurriculumTableFailure(error.message));
        return { ok: false, error };
    }
};


// ══════════════════════════════════════════════════════════════════════════════
// ── UPDATE GENERAL OFFERED SUBJECT ───────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════════════
export const updateGeneralOfferedSubjectRequest = () => ({ type: UPDATE_GENERAL_OFFERED_SUBJECT_REQUEST });
export const updateGeneralOfferedSubjectSuccess = (data) => ({ type: UPDATE_GENERAL_OFFERED_SUBJECT_SUCCESS, payload: data });
export const updateGeneralOfferedSubjectFailure = (error) => ({ type: UPDATE_GENERAL_OFFERED_SUBJECT_FAILURE, payload: error });

export const updateGeneralOfferedSubjectData = (subjectId, subjectCode, subjectName, subjectUnit, userId) => async (dispatch) => {
    dispatch(updateGeneralOfferedSubjectRequest());
    
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/update-general-offered-subject`;
        
        const payload = {
            SubjectId: subjectId,
            SubjectCode: subjectCode,
            SubjectName: subjectName,
            SubjectUnit: subjectUnit,
            UpdatedByUserId: userId
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });

        const res = await response.json();
        
        dispatch(updateGeneralOfferedSubjectSuccess(res));
        
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(updateGeneralOfferedSubjectFailure(error.message));
        
        return { ok: false, error };
    }
};

// ══════════════════════════════════════════════════════════════════════════════
// ── TOGGLE GENERAL OFFERED SUBJECT STATUS ────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════════════
export const toggleGeneralOfferedSubjectStatusRequest = () => ({ type: TOGGLE_GENERAL_OFFERED_SUBJECT_STATUS_REQUEST });
export const toggleGeneralOfferedSubjectStatusSuccess = (data) => ({ type: TOGGLE_GENERAL_OFFERED_SUBJECT_STATUS_SUCCESS, payload: data });
export const toggleGeneralOfferedSubjectStatusFailure = (error) => ({ type: TOGGLE_GENERAL_OFFERED_SUBJECT_STATUS_FAILURE, payload: error });

export const toggleGeneralOfferedSubjectStatusData = (subjectId, activeStatus, userId) => async (dispatch) => {
    dispatch(toggleGeneralOfferedSubjectStatusRequest());
    
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/toggle-general-offered-subject-status?subjectId=${subjectId}&activeStatus=${activeStatus}&userId=${userId}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        const res = await response.json();
        
        dispatch(toggleGeneralOfferedSubjectStatusSuccess(res));
        
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(toggleGeneralOfferedSubjectStatusFailure(error.message));
        
        return { ok: false, error };
    }
};

// ══════════════════════════════════════════════════════════════════════════════
// ── UPDATE NON-CURRICULUM SUBJECT ────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════════════
export const updateNonCurriculumSubjectRequest = () => ({ type: UPDATE_NON_CURRICULUM_SUBJECT_REQUEST });
export const updateNonCurriculumSubjectSuccess = (data) => ({ type: UPDATE_NON_CURRICULUM_SUBJECT_SUCCESS, payload: data });
export const updateNonCurriculumSubjectFailure = (error) => ({ type: UPDATE_NON_CURRICULUM_SUBJECT_FAILURE, payload: error });

export const updateNonCurriculumSubjectData = (nonCurriculumSubjectId, subjectName, nonCurriculumType, userId) => async (dispatch) => {
    dispatch(updateNonCurriculumSubjectRequest());
    
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/update-non-curriculum-subject`;
        
        const payload = {
            NonCurriculumSubjectId: nonCurriculumSubjectId,
            SubjectName: subjectName,
            NonCurriculumType: nonCurriculumType,
            UpdatedByUserId: userId
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });

        const res = await response.json();
        
        dispatch(updateNonCurriculumSubjectSuccess(res));
        
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(updateNonCurriculumSubjectFailure(error.message));
        
        return { ok: false, error };
    }
};

// ══════════════════════════════════════════════════════════════════════════════
// ── TOGGLE NON-CURRICULUM SUBJECT STATUS ─────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════════════
export const toggleNonCurriculumSubjectStatusRequest = () => ({ type: TOGGLE_NON_CURRICULUM_SUBJECT_STATUS_REQUEST });
export const toggleNonCurriculumSubjectStatusSuccess = (data) => ({ type: TOGGLE_NON_CURRICULUM_SUBJECT_STATUS_SUCCESS, payload: data });
export const toggleNonCurriculumSubjectStatusFailure = (error) => ({ type: TOGGLE_NON_CURRICULUM_SUBJECT_STATUS_FAILURE, payload: error });

export const toggleNonCurriculumSubjectStatusData = (nonCurriculumSubjectId, activeStatus, userId) => async (dispatch) => {
    dispatch(toggleNonCurriculumSubjectStatusRequest());
    
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/toggle-non-curriculum-subject-status?nonCurriculumSubjectId=${nonCurriculumSubjectId}&activeStatus=${activeStatus}&userId=${userId}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        const res = await response.json();
        
        dispatch(toggleNonCurriculumSubjectStatusSuccess(res));
        
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(toggleNonCurriculumSubjectStatusFailure(error.message));
        
        return { ok: false, error };
    }
};


// ============================================================================
// STUDENT HOLD/CLEARANCE MODULE
// ============================================================================

// Fetch Student Hold Table
export const fetchStudentHoldTableRequest = () => ({ type: FETCH_STUDENT_HOLD_TABLE_REQUEST });
export const fetchStudentHoldTableSuccess = (data) => ({ type: FETCH_STUDENT_HOLD_TABLE_SUCCESS, payload: data });
export const fetchStudentHoldTableFailure = (error) => ({ type: FETCH_STUDENT_HOLD_TABLE_FAILURE, payload: error });

export const fetchStudentHoldTable = (page = 1, pageSize = 10, search = '') => async (dispatch) => {
    dispatch(fetchStudentHoldTableRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/get-student-hold-list?page=${page}&pageSize=${pageSize}&search=${encodeURIComponent(search)}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();

        dispatch(fetchStudentHoldTableSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchStudentHoldTableFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// Search Student for Hold
export const searchStudentForHoldRequest = () => ({ type: SEARCH_STUDENT_FOR_HOLD_REQUEST });
export const searchStudentForHoldSuccess = (data) => ({ type: SEARCH_STUDENT_FOR_HOLD_SUCCESS, payload: data });
export const searchStudentForHoldFailure = (error) => ({ type: SEARCH_STUDENT_FOR_HOLD_FAILURE, payload: error });

export const searchStudentForHold = (search = '') => async (dispatch) => {
    dispatch(searchStudentForHoldRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/search-student-for-hold?search=${encodeURIComponent(search)}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();

        dispatch(searchStudentForHoldSuccess(res));
        return { ok: true, data: res.data };
    }
    catch (error) {
        dispatch(searchStudentForHoldFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// Create Student Hold
export const createStudentHoldRequest = () => ({ type: CREATE_STUDENT_HOLD_REQUEST });
export const createStudentHoldSuccess = (data) => ({ type: CREATE_STUDENT_HOLD_SUCCESS, payload: data });
export const createStudentHoldFailure = (error) => ({ type: CREATE_STUDENT_HOLD_FAILURE, payload: error });

export const createStudentHold = (payload) => async (dispatch) => {
    dispatch(createStudentHoldRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/create-student-hold`;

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

        dispatch(createStudentHoldSuccess(res));
        return { ok: true, data: res.data, message: res.message };
    }
    catch (error) {
        dispatch(createStudentHoldFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// Remove Student Hold
export const removeStudentHoldRequest = () => ({ type: REMOVE_STUDENT_HOLD_REQUEST });
export const removeStudentHoldSuccess = (data) => ({ type: REMOVE_STUDENT_HOLD_SUCCESS, payload: data });
export const removeStudentHoldFailure = (error) => ({ type: REMOVE_STUDENT_HOLD_FAILURE, payload: error });

export const removeStudentHold = (holdId) => async (dispatch) => {
    dispatch(removeStudentHoldRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/remove-student-hold/${holdId}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();

        dispatch(removeStudentHoldSuccess(res));
        return { ok: true, data: res.data, message: res.message };
    }
    catch (error) {
        dispatch(removeStudentHoldFailure(error.message));
        return { ok: false, error: error.message };
    }
};

/* =========================================================
   SECTION ENTRY (moved from SRU)
   Section creation belongs to Academics. The API routes are still under /sru/.
========================================================= */
export const fetchInsertSectionNameRequest = () => ({ type: FETCH_INSERT_SECTION_NAME_REQUEST });
export const fetchInsertSectionNameSuccess = (data) => ({ type: FETCH_INSERT_SECTION_NAME_SUCCESS, payload: data });
export const fetchInsertSectionNameFailure = (error) => ({ type: FETCH_INSERT_SECTION_NAME_FAILURE, payload: error });

export const fetchInsertSectionNameData = (formData) => async (dispatch) => {
    dispatch(fetchInsertSectionNameRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/insert-section-name`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData),
        });

        const res = await response.json();

        dispatch(fetchInsertSectionNameSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchInsertSectionNameFailure(error.message));
        return { ok: false, error };
    };
};

export const fetchGetSectionNameRequest = () => ({ type: FETCH_GET_SECTION_NAME_REQUEST });
export const fetchGetSectionNameSuccess = (data) => ({ type: FETCH_GET_SECTION_NAME_SUCCESS, payload: data });
export const fetchGetSectionNameFailure = (error) => ({ type: FETCH_GET_SECTION_NAME_FAILURE, payload: error });

export const fetchGetSectionNameData = (page, pageSize, search, schoolYear = '') => async (dispatch) => {
    dispatch(fetchGetSectionNameRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            page: page,
            pageSize: pageSize,
            search: search || '',
            schoolYear: schoolYear
        });
        const url = `${baseUrl}/academic/get-created-section-list?${params}`;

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

        dispatch(fetchGetSectionNameSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchGetSectionNameFailure(error.message));
        return { ok: false, error: error.message };
    };
};

export const fetchGetEnrolledStudentRequest = () => ({ type: FETCH_GET_ENROLLED_STUDENT_REQUEST });
export const fetchGetEnrolledStudentSuccess = (data) => ({ type: FETCH_GET_ENROLLED_STUDENT_SUCCESS, payload: data });
export const fetchGetEnrolledStudentFailure = (error) => ({ type: FETCH_GET_ENROLLED_STUDENT_FAILURE, payload: error });

export const fetchGetEnrolledStudentData = (levelId, page, pageSize, search) => async (dispatch) => {
    dispatch(fetchGetEnrolledStudentRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            levelId: levelId,
            page: page,
            pageSize: pageSize,
            search: search || ''
        });
        const url = `${baseUrl}/sru/get-enrolled-student-list?${params}`;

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

        dispatch(fetchGetEnrolledStudentSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchGetEnrolledStudentFailure(error.message));
        return { ok: false, error: error.message };
    };
};


export const fetchInsertStudentSectionRequest = () => ({ type: FETCH_INSERT_STUDENT_SECTION_REQUEST });
export const fetchInsertStudentSectionSuccess = (data) => ({ type: FETCH_INSERT_STUDENT_SECTION_SUCCESS, payload: data });
export const fetchInsertStudentSectionFailure = (error) => ({ type: FETCH_INSERT_STUDENT_SECTION_FAILURE, payload: error });

export const fetchInsertStudentSectionData = (formData) => async (dispatch) => {
    dispatch(fetchInsertStudentSectionRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/insert-student-section`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData),
        });

        const res = await response.json();

        dispatch(fetchInsertStudentSectionSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(fetchInsertStudentSectionFailure(error.message));
        return { ok: false, error };
    };
};

export const fetchGetStudentSectionListRequest = () => ({ type: FETCH_GET_STUDENT_SECTION_LIST_REQUEST });
export const fetchGetStudentSectionListSuccess = (data) => ({ type: FETCH_GET_STUDENT_SECTION_LIST_SUCCESS, payload: data });
export const fetchGetStudentSectionListFailure = (error) => ({ type: FETCH_GET_STUDENT_SECTION_LIST_FAILURE, payload: error });

export const fetchGetStudentSectionListData = (page, pageSize, search, schoolYear = '') => async (dispatch) => {
    dispatch(fetchGetStudentSectionListRequest());
    try {
        const token = getToken();
        const params = new URLSearchParams({
            page: page,
            pageSize: pageSize,
            search: search || '',
            schoolYear: schoolYear
        });
        const url = `${baseUrl}/academic/get-section-student-list?${params}`;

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

        dispatch(fetchGetStudentSectionListSuccess(res));
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    }
    catch (error) {
        dispatch(fetchGetStudentSectionListFailure(error.message));
        return { ok: false, error: error.message };
    };
};


// ── Fetch Students in Section ───────────────────────────────────────────────
export const fetchStudentsInSectionRequest = () => ({ type: FETCH_STUDENTS_IN_SECTION_REQUEST });
export const fetchStudentsInSectionSuccess = (data) => ({ type: FETCH_STUDENTS_IN_SECTION_SUCCESS, payload: data });
export const fetchStudentsInSectionFailure = (error) => ({ type: FETCH_STUDENTS_IN_SECTION_FAILURE, payload: error });

export const fetchStudentsInSection = (sectionId) => async (dispatch) => {
    dispatch(fetchStudentsInSectionRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/get-students-in-section?sectionId=${sectionId}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
        });

        const res = await response.json();

        dispatch(fetchStudentsInSectionSuccess(res));
        return { ok: true, data: res.data };
    }
    catch (error) {
        dispatch(fetchStudentsInSectionFailure(error.message));
        return { ok: false, error };
    };
};

// ── Update Students in Section ───────────────────────────────────────────────
// Saves the complete student list of a section: students not in the list are removed,
// new ones are added. Payload: { SectionId, UpdatedByUserId, SectionListChildDtos: [{ StudentId, StudentNumber }] }
export const updateStudentSectionRequest = () => ({ type: UPDATE_STUDENT_SECTION_REQUEST });
export const updateStudentSectionSuccess = (data) => ({ type: UPDATE_STUDENT_SECTION_SUCCESS, payload: data });
export const updateStudentSectionFailure = (error) => ({ type: UPDATE_STUDENT_SECTION_FAILURE, payload: error });

export const updateStudentSection = (payload) => async (dispatch) => {
    dispatch(updateStudentSectionRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/sru/update-student-section`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const res = await response.json();
        dispatch(updateStudentSectionSuccess(res));
        return { ok: true, data: res.data, message: res.message };
    } catch (error) {
        dispatch(updateStudentSectionFailure(error.message));
        return { ok: false, error: error.message };
    }
};

// ── Delete Section ───────────────────────────────────────────────────────────
export const deleteSectionRequest = () => ({ type: DELETE_SECTION_REQUEST });
export const deleteSectionSuccess = (data) => ({ type: DELETE_SECTION_SUCCESS, payload: data });
export const deleteSectionFailure = (error) => ({ type: DELETE_SECTION_FAILURE, payload: error });

export const deleteSection = (sectionId, userId) => async (dispatch) => {
    dispatch(deleteSectionRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/delete-section`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ sectionId, userId }),
        });

        const res = await response.json();

        dispatch(deleteSectionSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(deleteSectionFailure(error.message));
        return { ok: false, error };
    };
};


// ── Delete Inactive Section ──────────────────────────────────────────────────
export const deleteInactiveSectionRequest = () => ({ type: DELETE_INACTIVE_SECTION_REQUEST });
export const deleteInactiveSectionSuccess = (data) => ({ type: DELETE_INACTIVE_SECTION_SUCCESS, payload: data });
export const deleteInactiveSectionFailure = (error) => ({ type: DELETE_INACTIVE_SECTION_FAILURE, payload: error });

export const deleteInactiveSection = (sectionId, userId) => async (dispatch) => {
    dispatch(deleteInactiveSectionRequest());
    try {
        const token = getToken();
        const url = `${baseUrl}/academic/delete-inactive-section`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ sectionId, userId }),
        });

        const res = await response.json();

        dispatch(deleteInactiveSectionSuccess(res));
        return { ok: true, data: res };
    }
    catch (error) {
        dispatch(deleteInactiveSectionFailure(error.message));
        return { ok: false, error };
    };
};

// ============================================================================
// Student Hold (Academic): an active hold keeps the student's ARC from being released.
// Every call returns { ok, data, message }; rule failures are 4xx with { message }.
// ============================================================================
const holdCall = async (path, method = 'GET', body = null) => {
    try {
        const res = await fetch(`${baseUrl}/academic/${path}`, {
            method,
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
            body: body ? JSON.stringify(body) : undefined,
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) return { ok: false, data, message: data?.message || data?.Message || `Request failed (${res.status})` };
        return { ok: true, data, message: data?.Message || data?.message || '' };
    } catch (err) {
        return { ok: false, data: null, message: err.message };
    }
};
export const fetchHoldList = ({ calendarId = '', status = 'Active', search = '', page = 1, pageSize = 10 } = {}) => async () =>
    holdCall(`get-student-hold-list?calendarId=${calendarId || ''}&status=${encodeURIComponent(status || '')}&search=${encodeURIComponent(search || '')}&page=${page}&pageSize=${pageSize}`);
export const fetchHoldStudentSearch = (search = '') => async () => holdCall(`search-student-for-hold?search=${encodeURIComponent(search)}`);
export const fetchCreateHold = (body) => async () => holdCall('create-student-hold', 'POST', body);
export const fetchClearHold = (holdId, body) => async () => holdCall(`clear-student-hold/${holdId}`, 'POST', body);
export const fetchHoldSubjects = (studentId) => async () => holdCall(`student-subjects-for-hold?studentId=${studentId}`);
