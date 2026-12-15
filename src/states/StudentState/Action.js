import {
    FETCH_MY_SCHEDULE_REQUEST, FETCH_MY_SCHEDULE_SUCCESS, FETCH_MY_SCHEDULE_FAILURE,
    FETCH_MY_REPORT_CARD_FILTERS_REQUEST, FETCH_MY_REPORT_CARD_FILTERS_SUCCESS, FETCH_MY_REPORT_CARD_FILTERS_FAILURE,
    FETCH_MY_REPORT_CARD_REQUEST, FETCH_MY_REPORT_CARD_SUCCESS, FETCH_MY_REPORT_CARD_FAILURE,
} from './ActionType';
import { getToken } from '../../services/tokenServices';

const baseUrl = import.meta.env.VITE_BASE_URL;

const authHeaders = (token) => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
});

// Parses a JSON response and throws with the server message on a non-2xx status.
const parseResponse = async (response) => {
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }
    return response.json();
};

// ---- Class schedule --------------------------------------------------------
// calendarId empty = active school year
export const fetchMySchedule = (calendarId = '') => async (dispatch) => {
    dispatch({ type: FETCH_MY_SCHEDULE_REQUEST });
    try {
        const token = getToken();
        const qs = calendarId ? `?calendarId=${encodeURIComponent(calendarId)}` : '';
        const response = await fetch(`${baseUrl}/student/get-my-schedule${qs}`, { method: 'GET', headers: authHeaders(token) });
        const res = await parseResponse(response);
        dispatch({ type: FETCH_MY_SCHEDULE_SUCCESS, payload: res });
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch({ type: FETCH_MY_SCHEDULE_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};

// ---- Report card -----------------------------------------------------------
export const fetchMyReportCardFilters = () => async (dispatch) => {
    dispatch({ type: FETCH_MY_REPORT_CARD_FILTERS_REQUEST });
    try {
        const token = getToken();
        const response = await fetch(`${baseUrl}/student/get-my-report-card-filters`, { method: 'GET', headers: authHeaders(token) });
        const res = await parseResponse(response);
        dispatch({ type: FETCH_MY_REPORT_CARD_FILTERS_SUCCESS, payload: res });
        return { ok: true, data: res.data };
    } catch (error) {
        dispatch({ type: FETCH_MY_REPORT_CARD_FILTERS_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};

// term: 0 = all terms
export const fetchMyReportCard = (calendarId = '', term = 0, page = 1, pageSize = 10) => async (dispatch) => {
    dispatch({ type: FETCH_MY_REPORT_CARD_REQUEST });
    try {
        const token = getToken();
        const url = `${baseUrl}/student/get-my-report-card?calendarId=${encodeURIComponent(calendarId || '')}&term=${term || 0}&page=${page}&pageSize=${pageSize}`;
        const response = await fetch(url, { method: 'GET', headers: authHeaders(token) });
        const res = await parseResponse(response);
        dispatch({ type: FETCH_MY_REPORT_CARD_SUCCESS, payload: res });
        return { ok: true, data: res.data, totalRecords: res.totalRecords };
    } catch (error) {
        dispatch({ type: FETCH_MY_REPORT_CARD_FAILURE, payload: error.message });
        return { ok: false, error: error.message };
    }
};


// ---- Released ARC (PDF) ----------------------------------------------------
// term 1-4; resolves { ok, blob, fileName } or { ok: false, error } (404 = not released yet)
export const fetchMyArcPdf = async (calendarId, term, download = false) => {
    try {
        const qs = new URLSearchParams({ term: String(term), download: String(download) });
        if (calendarId) qs.append('calendarId', String(calendarId));
        const response = await fetch(`${baseUrl}/student/my-arc-pdf?${qs.toString()}`, { method: 'GET' });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Could not load the report card (status ${response.status}).`);
        }
        const blob = await response.blob();
        const disposition = response.headers.get('Content-Disposition') || '';
        const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
        return { ok: true, blob, fileName: match ? decodeURIComponent(match[1]) : `ARC-${term}.pdf` };
    } catch (error) {
        return { ok: false, error: error.message };
    }
};