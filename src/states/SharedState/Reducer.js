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
} from './ActionType';

// ── Initial State ──────────────────────────────────────────────────────────────

const initialState = {
    schoolYearListState: { loading: false, data: [], error: '' },
    accountDetailsState: { loading: false, data: null, error: '' },
    changePasswordState: { loading: false, data: null, error: '' },
    ticketsState: { loading: false, data: [], error: '', totalRecords: 0, summary: null },
    ticketDetailState: { loading: false, data: null, error: '' },
    createTicketState: { loading: false, data: null, error: '' },
    updateTicketState: { loading: false, data: null, error: '' },
    ticketAssigneesState: { loading: false, data: [], error: '' },
    announcementsState: { loading: false, data: [], error: '' },
    createAnnouncementState: { loading: false, data: null, error: '' },
    updateAnnouncementState: { loading: false, data: null, error: '' },
    deleteAnnouncementState: { loading: false, data: null, error: '' },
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

        default:
            return state;
    }
};

export default sharedReducer;
