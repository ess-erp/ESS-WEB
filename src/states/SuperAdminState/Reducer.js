import {
    FETCH_USERS_REQUEST, FETCH_USERS_SUCCESS, FETCH_USERS_FAILURE,
    FETCH_USER_BY_ID_REQUEST, FETCH_USER_BY_ID_SUCCESS, FETCH_USER_BY_ID_FAILURE,
    CREATE_USER_REQUEST, CREATE_USER_SUCCESS, CREATE_USER_FAILURE,
    UPDATE_USER_REQUEST, UPDATE_USER_SUCCESS, UPDATE_USER_FAILURE,
    TOGGLE_USER_STATUS_REQUEST, TOGGLE_USER_STATUS_SUCCESS, TOGGLE_USER_STATUS_FAILURE,
    FETCH_ROLES_REQUEST, FETCH_ROLES_SUCCESS, FETCH_ROLES_FAILURE,
    FETCH_DEPARTMENTS_REQUEST, FETCH_DEPARTMENTS_SUCCESS, FETCH_DEPARTMENTS_FAILURE
} from './ActionType';

const initialState = {
    // Users list state
    usersState: {
        loading: false,
        data: [],
        error: '',
        totalRecords: 0
    },
    
    // Single user state
    userDetailState: {
        loading: false,
        data: null,
        error: ''
    },
    
    // Create user state
    createUserState: {
        loading: false,
        data: null,
        error: ''
    },
    
    // Update user state
    updateUserState: {
        loading: false,
        data: null,
        error: ''
    },
    
    // Toggle status state
    toggleStatusState: {
        loading: false,
        data: null,
        error: ''
    },
    
    // Roles state
    rolesState: {
        loading: false,
        data: [],
        error: ''
    },
    
    // Departments state
    departmentsState: {
        loading: false,
        data: [],
        error: ''
    }
};

const superAdminReducer = (state = initialState, action) => {
    switch (action.type) {
        // Fetch Users
        case FETCH_USERS_REQUEST:
            return {
                ...state,
                usersState: { loading: true, data: [], error: '', totalRecords: 0 }
            };
        case FETCH_USERS_SUCCESS: {
            // Backend returns SuperAdminUserListDto { users, totalRecords, currentPage, pageSize },
            // either directly or wrapped in { data: ... }
            const payload = action.payload || {};
            const body = payload.data && !Array.isArray(payload.data) ? payload.data : payload;
            const users = body.users ?? body.Users ?? (Array.isArray(payload.data) ? payload.data : []);
            return {
                ...state,
                usersState: {
                    loading: false,
                    data: Array.isArray(users) ? users : [],
                    error: '',
                    totalRecords: body.totalRecords ?? body.TotalRecords ?? payload.totalCount ?? 0
                }
            };
        }
        case FETCH_USERS_FAILURE:
            return {
                ...state,
                usersState: { loading: false, data: [], error: action.payload, totalRecords: 0 }
            };
        
        // Fetch User By ID
        case FETCH_USER_BY_ID_REQUEST:
            return {
                ...state,
                userDetailState: { loading: true, data: null, error: '' }
            };
        case FETCH_USER_BY_ID_SUCCESS:
            return {
                ...state,
                userDetailState: {
                    loading: false,
                    data: action.payload.data || action.payload,
                    error: ''
                }
            };
        case FETCH_USER_BY_ID_FAILURE:
            return {
                ...state,
                userDetailState: { loading: false, data: null, error: action.payload }
            };
        
        // Create User
        case CREATE_USER_REQUEST:
            return {
                ...state,
                createUserState: { loading: true, data: null, error: '' }
            };
        case CREATE_USER_SUCCESS:
            return {
                ...state,
                createUserState: {
                    loading: false,
                    data: action.payload.data || action.payload,
                    error: ''
                }
            };
        case CREATE_USER_FAILURE:
            return {
                ...state,
                createUserState: { loading: false, data: null, error: action.payload }
            };
        
        // Update User
        case UPDATE_USER_REQUEST:
            return {
                ...state,
                updateUserState: { loading: true, data: null, error: '' }
            };
        case UPDATE_USER_SUCCESS:
            return {
                ...state,
                updateUserState: {
                    loading: false,
                    data: action.payload.data || action.payload,
                    error: ''
                }
            };
        case UPDATE_USER_FAILURE:
            return {
                ...state,
                updateUserState: { loading: false, data: null, error: action.payload }
            };
        
        // Toggle User Status
        case TOGGLE_USER_STATUS_REQUEST:
            return {
                ...state,
                toggleStatusState: { loading: true, data: null, error: '' }
            };
        case TOGGLE_USER_STATUS_SUCCESS:
            return {
                ...state,
                toggleStatusState: {
                    loading: false,
                    data: action.payload.data || action.payload,
                    error: ''
                }
            };
        case TOGGLE_USER_STATUS_FAILURE:
            return {
                ...state,
                toggleStatusState: { loading: false, data: null, error: action.payload }
            };
        
        // Fetch Roles
        case FETCH_ROLES_REQUEST:
            return {
                ...state,
                rolesState: { loading: true, data: [], error: '' }
            };
        case FETCH_ROLES_SUCCESS:
            return {
                ...state,
                rolesState: {
                    loading: false,
                    data: action.payload.data || action.payload || [],
                    error: ''
                }
            };
        case FETCH_ROLES_FAILURE:
            return {
                ...state,
                rolesState: { loading: false, data: [], error: action.payload }
            };
        
        // Fetch Departments
        case FETCH_DEPARTMENTS_REQUEST:
            return {
                ...state,
                departmentsState: { loading: true, data: [], error: '' }
            };
        case FETCH_DEPARTMENTS_SUCCESS:
            return {
                ...state,
                departmentsState: {
                    loading: false,
                    data: action.payload.data || action.payload || [],
                    error: ''
                }
            };
        case FETCH_DEPARTMENTS_FAILURE:
            return {
                ...state,
                departmentsState: { loading: false, data: [], error: action.payload }
            };
        
        default:
            return state;
    }
};

export default superAdminReducer;
