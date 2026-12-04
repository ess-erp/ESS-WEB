// TypeOfNotification values sent by ESS-API (event "ReceiveNotification"), and the page each role
// opens when it clicks one. "*" = any role. A role that is not listed has no page: the toast and the
// panel row still show, but they are not clickable.
//
// To add a type: add it here. The toast (NotificationToast) and the panel (NotificationPanel) both
// read this map, and SignalRListener builds the toast link from it.
export const NOTIFICATION_TYPES = {
    TEST_PERMIT: {
        toastType: "info",
        routes: { 1: "/admission/onlineapplication", 2: "/cfw/onlineapplication", 3: "/cashier/cashierpayment" },
    },
    RAW_SCORE_ENCODED: {
        toastType: "success",
        routes: { 1: "/admission/onlineapplication" },
    },
    ADMISSION_LETTER: {
        toastType: "info",
        routes: { 3: "/cashier/cashierpayment" }, // Parent (17): no page, toast only
    },
    ASSESSMENT_PLAN_PAID: {
        toastType: "success",
        routes: { 5: "/sru/studentlist" },
    },
    CALENDAR_EVENT: {
        toastType: "info",
        routes: { 5: "/sru/schoolcalendar" }, // add other roles' calendar pages here if they get one
    },
    TICKET_CREATED: {
        toastType: "info",
        routes: { "*": "/ticketing" },
    },
    TICKET_STATUS_CHANGED: {
        toastType: "info",
        routes: { "*": "/ticketing" },
    },
};

// The page a role should open for a notification type, or null when there is none
export const getNotificationRoute = (type, userRole) => {
    const config = NOTIFICATION_TYPES[type];
    if (!config) return null;
    return config.routes[userRole] ?? config.routes["*"] ?? null;
};

// ActiveStatus of a stored notification: "P" = unread. Older Test Permit rows were saved as "Unread"
// by the backend, so both count as unread until that data is fixed.
const UNREAD_STATUSES = ["P", "Unread"];
export const isUnreadStatus = (status) => UNREAD_STATUSES.includes(status);

// What the panel sets locally once a notification is opened (the backend stores "Y" for read)
export const READ_STATUS = "Y";
