// ══════════════════════════════════════════════════════════════════════════════
// SHARED STATE - REDUCER
// ══════════════════════════════════════════════════════════════════════════════
// Shared state used across multiple modules/roles
// ══════════════════════════════════════════════════════════════════════════════

import {
    FETCH_GET_SCHOOL_YEAR_LIST_REQUEST,
    FETCH_GET_SCHOOL_YEAR_LIST_SUCCESS,
    FETCH_GET_SCHOOL_YEAR_LIST_FAILURE,
    FETCH_ACCOUNT_DETAILS_REQUEST,
    FETCH_ACCOUNT_DETAILS_SUCCESS,
    FETCH_ACCOUNT_DETAILS_FAILURE,
    CHANGE_PASSWORD_REQUEST,
    CHANGE_PASSWORD_SUCCESS,
    CHANGE_PASSWORD_FAILURE,
    FIRST_LOGIN_PASSWORD_REQUEST,
    FIRST_LOGIN_PASSWORD_SUCCESS,
    FIRST_LOGIN_PASSWORD_FAILURE,
    FETCH_TICKETS_REQUEST,
    FETCH_TICKETS_SUCCESS,
    FETCH_TICKETS_FAILURE,
    FETCH_TICKET_DETAIL_REQUEST,
    FETCH_TICKET_DETAIL_SUCCESS,
    FETCH_TICKET_DETAIL_FAILURE,
    CREATE_TICKET_REQUEST,
    CREATE_TICKET_SUCCESS,
    CREATE_TICKET_FAILURE,
    UPDATE_TICKET_REQUEST,
    UPDATE_TICKET_SUCCESS,
    UPDATE_TICKET_FAILURE,
    FETCH_TICKET_ASSIGNEES_REQUEST,
    FETCH_TICKET_ASSIGNEES_SUCCESS,
    FETCH_TICKET_ASSIGNEES_FAILURE,
    FETCH_ANNOUNCEMENTS_REQUEST,
    FETCH_ANNOUNCEMENTS_SUCCESS,
    FETCH_ANNOUNCEMENTS_FAILURE,
    CREATE_ANNOUNCEMENT_REQUEST,
    CREATE_ANNOUNCEMENT_SUCCESS,
    CREATE_ANNOUNCEMENT_FAILURE,
    UPDATE_ANNOUNCEMENT_REQUEST,
    UPDATE_ANNOUNCEMENT_SUCCESS,
    UPDATE_ANNOUNCEMENT_FAILURE,
    DELETE_ANNOUNCEMENT_REQUEST,
    DELETE_ANNOUNCEMENT_SUCCESS,
    DELETE_ANNOUNCEMENT_FAILURE,
    MARK_ANNOUNCEMENT_READ_SUCCESS,
    // Department Head applicant rating
    FETCH_DEPARTMENT_HEAD_APPLICANTS_REQUEST, FETCH_DEPARTMENT_HEAD_APPLICANTS_SUCCESS, FETCH_DEPARTMENT_HEAD_APPLICANTS_FAILURE, FETCH_DEPARTMENT_HEAD_APPLICANT_RATING_REQUEST, FETCH_DEPARTMENT_HEAD_APPLICANT_RATING_SUCCESS, FETCH_DEPARTMENT_HEAD_APPLICANT_RATING_FAILURE, SAVE_DEPARTMENT_HEAD_RATING_REQUEST, SAVE_DEPARTMENT_HEAD_RATING_SUCCESS, SAVE_DEPARTMENT_HEAD_RATING_FAILURE,
    // Department Head status / leave approval and Employee Portal
    FETCH_DEPARTMENT_HEAD_STATUS_REQUEST, FETCH_DEPARTMENT_HEAD_STATUS_SUCCESS, FETCH_DEPARTMENT_HEAD_STATUS_FAILURE,
    FETCH_DEPARTMENT_HEAD_LEAVE_APPLICATIONS_REQUEST, FETCH_DEPARTMENT_HEAD_LEAVE_APPLICATIONS_SUCCESS, FETCH_DEPARTMENT_HEAD_LEAVE_APPLICATIONS_FAILURE,
    DEPARTMENT_HEAD_LEAVE_ACTION_REQUEST, DEPARTMENT_HEAD_LEAVE_ACTION_SUCCESS, DEPARTMENT_HEAD_LEAVE_ACTION_FAILURE,
    FETCH_MY_LEAVE_BALANCES_REQUEST, FETCH_MY_LEAVE_BALANCES_SUCCESS, FETCH_MY_LEAVE_BALANCES_FAILURE,
    FETCH_MY_LEAVE_APPLICATIONS_REQUEST, FETCH_MY_LEAVE_APPLICATIONS_SUCCESS, FETCH_MY_LEAVE_APPLICATIONS_FAILURE,
    FILE_MY_LEAVE_REQUEST, FILE_MY_LEAVE_SUCCESS, FILE_MY_LEAVE_FAILURE,
    CANCEL_MY_LEAVE_REQUEST, CANCEL_MY_LEAVE_SUCCESS, CANCEL_MY_LEAVE_FAILURE,
    FETCH_MY_ATTENDANCE_REQUEST, FETCH_MY_ATTENDANCE_SUCCESS, FETCH_MY_ATTENDANCE_FAILURE,
    FETCH_MY_PAYSLIPS_REQUEST, FETCH_MY_PAYSLIPS_SUCCESS, FETCH_MY_PAYSLIPS_FAILURE,
    FETCH_MY_PAYSLIP_DETAIL_REQUEST, FETCH_MY_PAYSLIP_DETAIL_SUCCESS, FETCH_MY_PAYSLIP_DETAIL_FAILURE,
} from './ActionType';

// ── Initial State ──────────────────────────────────────────────────────────────

const initialState = {
    schoolYearListState: { loading: false, data: [], error: '' },
    accountDetailsState: { loading: false, data: null, error: '' },
    changePasswordState: { loading: false, data: null, error: '' },
    firstLoginPasswordState: { loading: false, data: null, error: '' },
    ticketsState: { loading: false, data: [], error: '', totalRecords: 0, summary: null },
    ticketDetailState: { loading: false, data: null, error: '' },
    createTicketState: { loading: false, data: null, error: '' },
    updateTicketState: { loading: false, data: null, error: '' },
    ticketAssigneesState: { loading: false, data: [], error: '' },
    announcementsState: { loading: false, data: [], error: '' },
    createAnnouncementState: { loading: false, data: null, error: '' },
    updateAnnouncementState: { loading: false, data: null, error: '' },
    deleteAnnouncementState: { loading: false, data: null, error: '' },
    // Department Head applicant rating
    departmentHeadApplicantsState: { loading: false, data: [], error: '', totalRecords: 0, pendingCount: 0, ratedCount: 0, isDepartmentHead: null },
    departmentHeadApplicantRatingState: { loading: false, data: null, error: '' },
    saveDepartmentHeadRatingState: { loading: false, data: null, error: '' },
    // Department Head status / leave approval and Employee Portal
    departmentHeadStatusState: { loading: false, data: null, error: '' },
    departmentHeadLeaveState: { loading: false, data: [], error: '', totalRecords: 0, pendingCount: 0, approvedCount: 0, rejectedCount: 0, isDepartmentHead: null },
    departmentHeadLeaveActionState: { loading: false, data: null, error: '' },
    myLeaveBalancesState: { loading: false, data: [], error: '' },
    myLeaveApplicationsState: { loading: false, data: [], error: '', totalRecords: 0 },
    fileMyLeaveState: { loading: false, data: null, error: '' },
    cancelMyLeaveState: { loading: false, data: null, error: '' },
    myAttendanceState: { loading: false, data: [], error: '', totalRecords: 0 },
    myPayslipsState: { loading: false, data: [], error: '', totalRecords: 0 },
    myPayslipDetailState: { loading: false, data: null, error: '' },
};

// ── Reducer ────────────────────────────────────────────────────────────────────

const sharedReducer = (state = initialState, action) => {
    switch (action.type) {
        case FETCH_GET_SCHOOL_YEAR_LIST_REQUEST:
            return { ...state, schoolYearListState: { loading: true, data: [], error: '' } };
        case FETCH_GET_SCHOOL_YEAR_LIST_SUCCESS:
            return { ...state, schoolYearListState: { loading: false, data: action.payload.data || action.payload || [], error: '' } };
        case FETCH_GET_SCHOOL_YEAR_LIST_FAILURE:
            return { ...state, schoolYearListState: { loading: false, data: [], error: action.payload } };

        case FETCH_ACCOUNT_DETAILS_REQUEST:
            return { ...state, accountDetailsState: { loading: true, data: null, error: '' } };
        case FETCH_ACCOUNT_DETAILS_SUCCESS:
            return { ...state, accountDetailsState: { loading: false, data: action.payload?.data ?? action.payload ?? null, error: '' } };
        case FETCH_ACCOUNT_DETAILS_FAILURE:
            return { ...state, accountDetailsState: { loading: false, data: null, error: action.payload } };

        case FIRST_LOGIN_PASSWORD_REQUEST:
            return { ...state, firstLoginPasswordState: { loading: true, data: null, error: '' } };
        case FIRST_LOGIN_PASSWORD_SUCCESS:
            return { ...state, firstLoginPasswordState: { loading: false, data: action.payload, error: '' } };
        case FIRST_LOGIN_PASSWORD_FAILURE:
            return { ...state, firstLoginPasswordState: { loading: false, data: null, error: action.payload } };
        case CHANGE_PASSWORD_REQUEST:
            return { ...state, changePasswordState: { loading: true, data: null, error: '' } };
        case CHANGE_PASSWORD_SUCCESS:
            return { ...state, changePasswordState: { loading: false, data: action.payload, error: '' } };
        case CHANGE_PASSWORD_FAILURE:
            return { ...state, changePasswordState: { loading: false, data: null, error: action.payload } };

        case FETCH_TICKETS_REQUEST:
            return { ...state, ticketsState: { ...state.ticketsState, loading: true, error: '' } };
        case FETCH_TICKETS_SUCCESS:
            return {
                ...state,
                ticketsState: {
                    loading: false,
                    data: Array.isArray(action.payload?.data) ? action.payload.data : [],
                    error: '',
                    totalRecords: action.payload?.totalCount ?? action.payload?.totalRecords ?? 0,
                    summary: action.payload?.summary ?? null,
                },
            };
        case FETCH_TICKETS_FAILURE:
            return { ...state, ticketsState: { loading: false, data: [], error: action.payload, totalRecords: 0, summary: null } };

        case FETCH_TICKET_DETAIL_REQUEST:
            return { ...state, ticketDetailState: { loading: true, data: null, error: '' } };
        case FETCH_TICKET_DETAIL_SUCCESS:
            return { ...state, ticketDetailState: { loading: false, data: action.payload?.data ?? action.payload ?? null, error: '' } };
        case FETCH_TICKET_DETAIL_FAILURE:
            return { ...state, ticketDetailState: { loading: false, data: null, error: action.payload } };

        case CREATE_TICKET_REQUEST:
            return { ...state, createTicketState: { loading: true, data: null, error: '' } };
        case CREATE_TICKET_SUCCESS:
            return { ...state, createTicketState: { loading: false, data: action.payload?.data ?? action.payload ?? null, error: '' } };
        case CREATE_TICKET_FAILURE:
            return { ...state, createTicketState: { loading: false, data: null, error: action.payload } };

        case UPDATE_TICKET_REQUEST:
            return { ...state, updateTicketState: { loading: true, data: null, error: '' } };
        case UPDATE_TICKET_SUCCESS:
            return { ...state, updateTicketState: { loading: false, data: action.payload?.data ?? action.payload ?? null, error: '' } };
        case UPDATE_TICKET_FAILURE:
            return { ...state, updateTicketState: { loading: false, data: null, error: action.payload } };

        case FETCH_TICKET_ASSIGNEES_REQUEST:
            return { ...state, ticketAssigneesState: { loading: true, data: [], error: '' } };
        case FETCH_TICKET_ASSIGNEES_SUCCESS: {
            const list = Array.isArray(action.payload?.data) ? action.payload.data : Array.isArray(action.payload) ? action.payload : [];
            return { ...state, ticketAssigneesState: { loading: false, data: list, error: '' } };
        }
        case FETCH_TICKET_ASSIGNEES_FAILURE:
            return { ...state, ticketAssigneesState: { loading: false, data: [], error: action.payload } };

        // ── Announcements ──────────────────────────────────────────────────────
        // The current list stays on screen while it reloads (no flicker after a save)
        case FETCH_ANNOUNCEMENTS_REQUEST:
            return { ...state, announcementsState: { ...state.announcementsState, loading: true, error: '' } };
        case FETCH_ANNOUNCEMENTS_SUCCESS:
            return { ...state, announcementsState: { loading: false, data: action.payload, error: '' } };
        case FETCH_ANNOUNCEMENTS_FAILURE:
            return { ...state, announcementsState: { ...state.announcementsState, loading: false, error: action.payload } };

        case CREATE_ANNOUNCEMENT_REQUEST:
            return { ...state, createAnnouncementState: { loading: true, data: null, error: '' } };
        case CREATE_ANNOUNCEMENT_SUCCESS:
            return { ...state, createAnnouncementState: { loading: false, data: action.payload, error: '' } };
        case CREATE_ANNOUNCEMENT_FAILURE:
            return { ...state, createAnnouncementState: { loading: false, data: null, error: action.payload } };

        case UPDATE_ANNOUNCEMENT_REQUEST:
            return { ...state, updateAnnouncementState: { loading: true, data: null, error: '' } };
        case UPDATE_ANNOUNCEMENT_SUCCESS:
            return { ...state, updateAnnouncementState: { loading: false, data: action.payload, error: '' } };
        case UPDATE_ANNOUNCEMENT_FAILURE:
            return { ...state, updateAnnouncementState: { loading: false, data: null, error: action.payload } };

        case DELETE_ANNOUNCEMENT_REQUEST:
            return { ...state, deleteAnnouncementState: { loading: true, data: null, error: '' } };
        case DELETE_ANNOUNCEMENT_SUCCESS:
            return {
                ...state,
                deleteAnnouncementState: { loading: false, data: action.payload, error: '' },
                // payload is the archived ID: drop it from the list right away
                announcementsState: {
                    ...state.announcementsState,
                    data: state.announcementsState.data.filter((a) => a.announcementId !== action.payload),
                },
            };
        case DELETE_ANNOUNCEMENT_FAILURE:
            return { ...state, deleteAnnouncementState: { loading: false, data: null, error: action.payload } };

        // payload is the announcement ID: it is read now (no full reload needed)
        case MARK_ANNOUNCEMENT_READ_SUCCESS:
            return {
                ...state,
                announcementsState: {
                    ...state.announcementsState,
                    data: state.announcementsState.data.map((a) =>
                        a.announcementId === action.payload ? { ...a, isRead: true } : a
                    ),
                },
            };

        // ── Department Head applicant rating ─────────────────────────────────
        // Keep the previous rows while reloading so the table doesn't flash empty
        case FETCH_DEPARTMENT_HEAD_APPLICANTS_REQUEST:
            return { ...state, departmentHeadApplicantsState: { ...state.departmentHeadApplicantsState, loading: true, error: '' } };
        case FETCH_DEPARTMENT_HEAD_APPLICANTS_SUCCESS: {
            const p = action.payload || {};
            return {
                ...state,
                departmentHeadApplicantsState: {
                    loading: false,
                    data: p.data || [],
                    error: '',
                    totalRecords: p.totalRecords ?? 0,
                    pendingCount: p.pendingCount ?? 0,
                    ratedCount: p.ratedCount ?? 0,
                    isDepartmentHead: p.isDepartmentHead ?? false,
                },
            };
        }
        case FETCH_DEPARTMENT_HEAD_APPLICANTS_FAILURE:
            return { ...state, departmentHeadApplicantsState: { ...state.departmentHeadApplicantsState, loading: false, data: [], error: action.payload } };
        case FETCH_DEPARTMENT_HEAD_APPLICANT_RATING_REQUEST:
            return { ...state, departmentHeadApplicantRatingState: { loading: true, data: null, error: '' } };
        case FETCH_DEPARTMENT_HEAD_APPLICANT_RATING_SUCCESS:
            return { ...state, departmentHeadApplicantRatingState: { loading: false, data: action.payload, error: '' } };
        case FETCH_DEPARTMENT_HEAD_APPLICANT_RATING_FAILURE:
            return { ...state, departmentHeadApplicantRatingState: { loading: false, data: null, error: action.payload } };
        case SAVE_DEPARTMENT_HEAD_RATING_REQUEST:
            return { ...state, saveDepartmentHeadRatingState: { loading: true, data: null, error: '' } };
        case SAVE_DEPARTMENT_HEAD_RATING_SUCCESS:
            return { ...state, saveDepartmentHeadRatingState: { loading: false, data: action.payload, error: '' } };
        case SAVE_DEPARTMENT_HEAD_RATING_FAILURE:
            return { ...state, saveDepartmentHeadRatingState: { loading: false, data: null, error: action.payload } };
        // ── Department Head status / leave approval and Employee Portal ─────────────
        case FETCH_DEPARTMENT_HEAD_STATUS_REQUEST:
            return { ...state, departmentHeadStatusState: { ...state.departmentHeadStatusState, loading: true, error: '' } };
        case FETCH_DEPARTMENT_HEAD_STATUS_SUCCESS:
            return { ...state, departmentHeadStatusState: { loading: false, data: action.payload, error: '' } };
        case FETCH_DEPARTMENT_HEAD_STATUS_FAILURE:
            return { ...state, departmentHeadStatusState: { loading: false, data: null, error: action.payload } };
        case FETCH_DEPARTMENT_HEAD_LEAVE_APPLICATIONS_REQUEST:
            return { ...state, departmentHeadLeaveState: { ...state.departmentHeadLeaveState, loading: true, error: '' } };
        case FETCH_DEPARTMENT_HEAD_LEAVE_APPLICATIONS_SUCCESS: {
            const p = action.payload || {};
            return {
                ...state,
                departmentHeadLeaveState: {
                    loading: false,
                    data: p.data || [],
                    error: '',
                    totalRecords: p.totalRecords ?? 0,
                    pendingCount: p.pendingCount ?? 0,
                    approvedCount: p.approvedCount ?? 0,
                    rejectedCount: p.rejectedCount ?? 0,
                    isDepartmentHead: p.isDepartmentHead ?? false,
                },
            };
        }
        case FETCH_DEPARTMENT_HEAD_LEAVE_APPLICATIONS_FAILURE:
            return { ...state, departmentHeadLeaveState: { ...state.departmentHeadLeaveState, loading: false, data: [], error: action.payload } };
        case DEPARTMENT_HEAD_LEAVE_ACTION_REQUEST:
            return { ...state, departmentHeadLeaveActionState: { loading: true, data: null, error: '' } };
        case DEPARTMENT_HEAD_LEAVE_ACTION_SUCCESS:
            return { ...state, departmentHeadLeaveActionState: { loading: false, data: action.payload, error: '' } };
        case DEPARTMENT_HEAD_LEAVE_ACTION_FAILURE:
            return { ...state, departmentHeadLeaveActionState: { loading: false, data: null, error: action.payload } };
        case FETCH_MY_LEAVE_BALANCES_REQUEST:
            return { ...state, myLeaveBalancesState: { ...state.myLeaveBalancesState, loading: true, error: '' } };
        case FETCH_MY_LEAVE_BALANCES_SUCCESS:
            return { ...state, myLeaveBalancesState: { loading: false, data: action.payload, error: '' } };
        case FETCH_MY_LEAVE_BALANCES_FAILURE:
            return { ...state, myLeaveBalancesState: { loading: false, data: [], error: action.payload } };
        case FETCH_MY_LEAVE_APPLICATIONS_REQUEST:
            return { ...state, myLeaveApplicationsState: { ...state.myLeaveApplicationsState, loading: true, error: '' } };
        case FETCH_MY_LEAVE_APPLICATIONS_SUCCESS:
            return { ...state, myLeaveApplicationsState: { loading: false, data: action.payload?.data || [], error: '', totalRecords: action.payload?.totalRecords ?? 0 } };
        case FETCH_MY_LEAVE_APPLICATIONS_FAILURE:
            return { ...state, myLeaveApplicationsState: { loading: false, data: [], error: action.payload, totalRecords: 0 } };
        case FILE_MY_LEAVE_REQUEST:
            return { ...state, fileMyLeaveState: { loading: true, data: null, error: '' } };
        case FILE_MY_LEAVE_SUCCESS:
            return { ...state, fileMyLeaveState: { loading: false, data: action.payload, error: '' } };
        case FILE_MY_LEAVE_FAILURE:
            return { ...state, fileMyLeaveState: { loading: false, data: null, error: action.payload } };
        case CANCEL_MY_LEAVE_REQUEST:
            return { ...state, cancelMyLeaveState: { loading: true, data: null, error: '' } };
        case CANCEL_MY_LEAVE_SUCCESS:
            return { ...state, cancelMyLeaveState: { loading: false, data: action.payload, error: '' } };
        case CANCEL_MY_LEAVE_FAILURE:
            return { ...state, cancelMyLeaveState: { loading: false, data: null, error: action.payload } };
        case FETCH_MY_ATTENDANCE_REQUEST:
            return { ...state, myAttendanceState: { ...state.myAttendanceState, loading: true, error: '' } };
        case FETCH_MY_ATTENDANCE_SUCCESS:
            return { ...state, myAttendanceState: { loading: false, data: action.payload?.data || [], error: '', totalRecords: action.payload?.totalRecords ?? 0 } };
        case FETCH_MY_ATTENDANCE_FAILURE:
            return { ...state, myAttendanceState: { loading: false, data: [], error: action.payload, totalRecords: 0 } };
        case FETCH_MY_PAYSLIPS_REQUEST:
            return { ...state, myPayslipsState: { ...state.myPayslipsState, loading: true, error: '' } };
        case FETCH_MY_PAYSLIPS_SUCCESS:
            return { ...state, myPayslipsState: { loading: false, data: action.payload?.data || [], error: '', totalRecords: action.payload?.totalRecords ?? 0 } };
        case FETCH_MY_PAYSLIPS_FAILURE:
            return { ...state, myPayslipsState: { loading: false, data: [], error: action.payload, totalRecords: 0 } };
        case FETCH_MY_PAYSLIP_DETAIL_REQUEST:
            return { ...state, myPayslipDetailState: { loading: true, data: null, error: '' } };
        case FETCH_MY_PAYSLIP_DETAIL_SUCCESS:
            return { ...state, myPayslipDetailState: { loading: false, data: action.payload, error: '' } };
        case FETCH_MY_PAYSLIP_DETAIL_FAILURE:
            return { ...state, myPayslipDetailState: { loading: false, data: null, error: action.payload } };
        default:
            return state;
    }
};

export default sharedReducer;
