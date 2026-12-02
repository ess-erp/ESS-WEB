import {
    FETCH_LOGIN_REQUEST, FETCH_LOGIN_SUCCESS, FETCH_LOGIN_FAILURE,
    FETCH_GOOGLELOGIN_REQUEST, FETCH_GOOGLELOGIN_SUCCESS, FETCH_GOOGLELOGIN_FAILURE,
} from './ActionType';
import { setToken } from '../../services/tokenServices';
import { storeUserSession } from '../../utils/authUtils';
// import { useNavigate } from 'react-router-dom';

const baseUrl = import.meta.env.VITE_BASE_URL;

//Login
export const fetchLoginRequest = () => ({ type: FETCH_LOGIN_REQUEST });
export const fetchLoginSuccess = (data) => ({ type: FETCH_LOGIN_SUCCESS, payload: data });
export const fetchLoginFailure = (error) => ({type: FETCH_LOGIN_FAILURE, payload: error });

export const fetchLoginData = (formData) => async(dispatch) => {
    dispatch(fetchLoginRequest());
    try{
        const url = `${baseUrl}/auth/login`;

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData),
        });
       
        const res = await response.json();
        
        console.log('📥 Backend response:', res);
        console.log('📥 Backend Roles:', res.Roles);
        console.log('📥 Backend RoleIds:', res.RoleIds);
        
        if(res.success == false){
            throw new Error(res.message);
        }
        
        dispatch(fetchLoginSuccess(res));
        
        // Store token and decode user data with roles
        const userData = storeUserSession(res.Token, res);
        
        console.log('✅ Login successful:', {
            userId: userData?.UserId,
            roles: userData?.roles,
            primaryRole: userData?.UserRoleId,
            fromBackend: {
                UserRoleId: res.UserRoleId,
                RoleIds: res.RoleIds,
                Roles: res.Roles
            }
        });
        
        return { ok: true, role: res.UserRole, userData };
    }
    catch(error){
        dispatch(fetchLoginFailure(error.message));
        console.error('❌ Login error:', error);
        return { ok: false, error };
    }
};

export const fetchGoogleLoginRequest = () => ({ type: FETCH_GOOGLELOGIN_REQUEST });
export const fetchGoogleLoginSuccess = (data) => ({ type: FETCH_GOOGLELOGIN_SUCCESS, payload: data });
export const fetchGoogleLoginFailure = (error) => ({ type: FETCH_GOOGLELOGIN_FAILURE, payload: error });

export const fetchGoogleLoginData = (payload) => async (dispatch) => {
    dispatch(fetchGoogleLoginRequest());
    try {
        const url = `${baseUrl}/auth/google-login`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        const res = await response.json();

        dispatch(fetchGoogleLoginSuccess(res));
        
        // Store token and decode user data with roles
        const userData = storeUserSession(res.Token, res);
        
        console.log('Google login successful:', {
            userId: userData?.UserId,
            roles: userData?.roles,
            primaryRole: userData?.UserRoleId
        });
        
        return { ok: true, role: res.UserRole, userData };
    }
    catch(error) {
        dispatch(fetchGoogleLoginFailure(error.message));
        return { ok: false, error };
    }
};