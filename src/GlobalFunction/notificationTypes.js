// TypeOfNotification values sent by ESS-API (event "ReceiveNotification"), and the page each role
// opens when it clicks one. "*" = any role. A role that is not listed has no page: the toast and the
// panel row still show, but they are not clickable.
//
// To add a type: add it here. The toast (NotificationToast) and the panel (NotificationPanel) both
// read this map, and SignalRListener builds the toast link from it.
export const NOTIFICATION_TYPES = {
    // New employee online application (sent to HR Talent Management and HR Head)
    EMPLOYEE_APPLICATION: {
        toastType: "info",
        routes: { 7: "/hrd/onlineapplication", 10: "/hrd/onlineapplication", 20: "/hrd/onlineapplication" },
    },
    // New leave application (sent to the Department Head of the filer's department, whatever their role)
    LEAVE_APPLICATION: {
        toastType: "info",
        routes: { "*": "/department-head/leave-approval" },
    },
    // Requisition Form (RF) flow, sent by PurchasingServices
    // Requester: submitted / approved / validated / rejected / PO generated, on every step
    RF_STATUS: {
        toastType: "info",
        routes: {
            14: "/teacher/request-form", 15: "/teacher/request-form",
            19: "/purchasing/requestform", 23: "/purchasing/requestform", 20: "/purchasing/requestform",
        },
    },
    // The RF reached an approval step (SAC, Principal, Purchasing Head / Finance Head)
    RF_FOR_APPROVAL: {
        toastType: "info",
        routes: {
            11: "/sac/requisition-approval",
            13: "/principal/requisition-approval",
            23: "/purchasing/rf-approval",
            24: "/finance-head/requisition-approval",
            20: "/purchasing/rf-approval",
        },
    },
    // The RF is waiting for the Purchasing office to validate it
    RF_FOR_VALIDATION: {
        toastType: "info",
        routes: { 19: "/purchasing/rf-validation", 23: "/purchasing/rf-validation", 20: "/purchasing/rf-validation" },
    },
    // The final approval generated the Purchase Order
    PO_GENERATED: {
        toastType: "success",
        routes: { 19: "/purchasing/purchaseorder", 23: "/purchasing/purchaseorder", 20: "/purchasing/purchaseorder" },
    },
    // A Purchase Order waits for approval (Purchasing Head / Finance Head)
    PO_FOR_APPROVAL: {
        toastType: "info",
        routes: { 23: "/purchasing/purchaseorder", 24: "/finance-head/po-approval", 20: "/finance-head/po-approval" },
    },
    // The Purchase Order was approved (MMR generated) or rejected
    PO_DECISION: {
        toastType: "info",
        routes: { 19: "/purchasing/purchaseorder", 23: "/purchasing/purchaseorder", 20: "/purchasing/purchaseorder" },
    },
    // An MMR waits for the Purchasing office to validate it
    MMR_FOR_VALIDATION: {
        toastType: "info",
        routes: { 19: "/purchasing/mmr", 23: "/purchasing/mmr", 20: "/purchasing/mmr" },
    },
    // A validated MMR waits for the Finance Head
    MMR_FOR_APPROVAL: {
        toastType: "info",
        routes: { 24: "/finance-head/mmr-approval", 20: "/finance-head/mmr-approval" },
    },
    // The Finance Head approved or returned the MMR
    MMR_DECISION: {
        toastType: "info",
        routes: { 19: "/purchasing/mmr", 23: "/purchasing/mmr", 20: "/purchasing/mmr" },
    },
    // An MMR number series was assigned to the user
    MMR_SERIES_ASSIGNED: {
        toastType: "success",
        routes: { 19: "/purchasing/mmr-number-series", 23: "/purchasing/mmr-number-series", 20: "/purchasing/mmr-number-series" },
    },
    // SRU released the Academic Report Card (ARC) of a student (sent to the student and the parent)
    ARC_RELEASED: {
        toastType: "success",
        routes: { 16: "/student/report-card", 17: "/parent/report-card" },
    },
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
    // Sent to the user a ticket was assigned to
    TICKET_ASSIGNED: {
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
