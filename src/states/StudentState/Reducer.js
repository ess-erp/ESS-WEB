import {
    FETCH_MY_SCHEDULE_REQUEST, FETCH_MY_SCHEDULE_SUCCESS, FETCH_MY_SCHEDULE_FAILURE,
    FETCH_MY_REPORT_CARD_FILTERS_REQUEST, FETCH_MY_REPORT_CARD_FILTERS_SUCCESS, FETCH_MY_REPORT_CARD_FILTERS_FAILURE,
    FETCH_MY_REPORT_CARD_REQUEST, FETCH_MY_REPORT_CARD_SUCCESS, FETCH_MY_REPORT_CARD_FAILURE,
} from './ActionType';

const initialState = {
    scheduleState: { loading: false, data: null, error: '' },
    reportCardFiltersState: { loading: false, data: null, error: '' },
    reportCardState: { loading: false, data: null, totalRecords: 0, error: '' },
};

const studentReducer = (state = initialState, action) => {
    switch (action.type) {
        case FETCH_MY_SCHEDULE_REQUEST:
            return { ...state, scheduleState: { loading: true, data: null, error: '' } };
        case FETCH_MY_SCHEDULE_SUCCESS:
            return { ...state, scheduleState: { loading: false, data: action.payload?.data || null, error: '' } };
        case FETCH_MY_SCHEDULE_FAILURE:
            return { ...state, scheduleState: { loading: false, data: null, error: action.payload } };

        case FETCH_MY_REPORT_CARD_FILTERS_REQUEST:
            return { ...state, reportCardFiltersState: { loading: true, data: null, error: '' } };
        case FETCH_MY_REPORT_CARD_FILTERS_SUCCESS:
            return { ...state, reportCardFiltersState: { loading: false, data: action.payload?.data || null, error: '' } };
        case FETCH_MY_REPORT_CARD_FILTERS_FAILURE:
            return { ...state, reportCardFiltersState: { loading: false, data: null, error: action.payload } };

        case FETCH_MY_REPORT_CARD_REQUEST:
            return { ...state, reportCardState: { ...state.reportCardState, loading: true, error: '' } };
        case FETCH_MY_REPORT_CARD_SUCCESS:
            return {
                ...state,
                reportCardState: {
                    loading: false,
                    data: action.payload?.data || null,
                    totalRecords: action.payload?.totalRecords || 0,
                    error: '',
                },
            };
        case FETCH_MY_REPORT_CARD_FAILURE:
            return { ...state, reportCardState: { loading: false, data: null, totalRecords: 0, error: action.payload } };
        default:
            return state;
    }
};

export default studentReducer;
