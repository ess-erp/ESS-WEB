// ══════════════════════════════════════════════════════════════════════════════
// SHARED STATE - ACTION TYPE CONSTANTS
// ══════════════════════════════════════════════════════════════════════════════
// Shared actions used across multiple modules/roles
// ══════════════════════════════════════════════════════════════════════════════

// ── School Year List Dropdown ─────────────────────────────────────────────────
export const FETCH_GET_SCHOOL_YEAR_LIST_REQUEST = 'FETCH_GET_SCHOOL_YEAR_LIST_REQUEST';
export const FETCH_GET_SCHOOL_YEAR_LIST_SUCCESS = 'FETCH_GET_SCHOOL_YEAR_LIST_SUCCESS';
export const FETCH_GET_SCHOOL_YEAR_LIST_FAILURE = 'FETCH_GET_SCHOOL_YEAR_LIST_FAILURE';

// ── Profile: Account Details ──────────────────────────────────────────────────
export const FETCH_ACCOUNT_DETAILS_REQUEST = 'FETCH_ACCOUNT_DETAILS_REQUEST';
export const FETCH_ACCOUNT_DETAILS_SUCCESS = 'FETCH_ACCOUNT_DETAILS_SUCCESS';
export const FETCH_ACCOUNT_DETAILS_FAILURE = 'FETCH_ACCOUNT_DETAILS_FAILURE';

// ── Profile: Change Password ──────────────────────────────────────────────────
export const CHANGE_PASSWORD_REQUEST = 'CHANGE_PASSWORD_REQUEST';
export const CHANGE_PASSWORD_SUCCESS = 'CHANGE_PASSWORD_SUCCESS';
export const CHANGE_PASSWORD_FAILURE = 'CHANGE_PASSWORD_FAILURE';

// ── Ticketing: Ticket list (paginated) ────────────────────────────────────────
export const FETCH_TICKETS_REQUEST = 'FETCH_TICKETS_REQUEST';
export const FETCH_TICKETS_SUCCESS = 'FETCH_TICKETS_SUCCESS';
export const FETCH_TICKETS_FAILURE = 'FETCH_TICKETS_FAILURE';

// ── Ticketing: One ticket (row details) ───────────────────────────────────────
export const FETCH_TICKET_DETAIL_REQUEST = 'FETCH_TICKET_DETAIL_REQUEST';
export const FETCH_TICKET_DETAIL_SUCCESS = 'FETCH_TICKET_DETAIL_SUCCESS';
export const FETCH_TICKET_DETAIL_FAILURE = 'FETCH_TICKET_DETAIL_FAILURE';

// ── Ticketing: Update / assign a ticket (Super Admin only) ────────────────────
export const UPDATE_TICKET_REQUEST = 'UPDATE_TICKET_REQUEST';
export const UPDATE_TICKET_SUCCESS = 'UPDATE_TICKET_SUCCESS';
export const UPDATE_TICKET_FAILURE = 'UPDATE_TICKET_FAILURE';

// ── Ticketing: People a ticket can be assigned to (Super Admin only) ──────────
export const FETCH_TICKET_ASSIGNEES_REQUEST = 'FETCH_TICKET_ASSIGNEES_REQUEST';
export const FETCH_TICKET_ASSIGNEES_SUCCESS = 'FETCH_TICKET_ASSIGNEES_SUCCESS';
export const FETCH_TICKET_ASSIGNEES_FAILURE = 'FETCH_TICKET_ASSIGNEES_FAILURE';

// ── Ticketing: Create ticket ──────────────────────────────────────────────────
export const CREATE_TICKET_REQUEST = 'CREATE_TICKET_REQUEST';
export const CREATE_TICKET_SUCCESS = 'CREATE_TICKET_SUCCESS';
export const CREATE_TICKET_FAILURE = 'CREATE_TICKET_FAILURE';

// ── Announcements: feed / list ────────────────────────────────────────────────
export const FETCH_ANNOUNCEMENTS_REQUEST = 'FETCH_ANNOUNCEMENTS_REQUEST';
export const FETCH_ANNOUNCEMENTS_SUCCESS = 'FETCH_ANNOUNCEMENTS_SUCCESS';
export const FETCH_ANNOUNCEMENTS_FAILURE = 'FETCH_ANNOUNCEMENTS_FAILURE';

// ── Announcements: create ─────────────────────────────────────────────────────
export const CREATE_ANNOUNCEMENT_REQUEST = 'CREATE_ANNOUNCEMENT_REQUEST';
export const CREATE_ANNOUNCEMENT_SUCCESS = 'CREATE_ANNOUNCEMENT_SUCCESS';
export const CREATE_ANNOUNCEMENT_FAILURE = 'CREATE_ANNOUNCEMENT_FAILURE';

// ── Announcements: update (also used for pin / unpin) ─────────────────────────
export const UPDATE_ANNOUNCEMENT_REQUEST = 'UPDATE_ANNOUNCEMENT_REQUEST';
export const UPDATE_ANNOUNCEMENT_SUCCESS = 'UPDATE_ANNOUNCEMENT_SUCCESS';
export const UPDATE_ANNOUNCEMENT_FAILURE = 'UPDATE_ANNOUNCEMENT_FAILURE';

// ── Announcements: soft delete (archive) ──────────────────────────────────────
export const DELETE_ANNOUNCEMENT_REQUEST = 'DELETE_ANNOUNCEMENT_REQUEST';
export const DELETE_ANNOUNCEMENT_SUCCESS = 'DELETE_ANNOUNCEMENT_SUCCESS';
export const DELETE_ANNOUNCEMENT_FAILURE = 'DELETE_ANNOUNCEMENT_FAILURE';

// ── Announcements: mark as read ───────────────────────────────────────────────
export const MARK_ANNOUNCEMENT_READ_REQUEST = 'MARK_ANNOUNCEMENT_READ_REQUEST';
export const MARK_ANNOUNCEMENT_READ_SUCCESS = 'MARK_ANNOUNCEMENT_READ_SUCCESS';
export const MARK_ANNOUNCEMENT_READ_FAILURE = 'MARK_ANNOUNCEMENT_READ_FAILURE';
