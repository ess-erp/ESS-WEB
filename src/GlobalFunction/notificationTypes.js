// TypeOfNotification values sent by ESS-API (event "ReceiveNotification" and the notification list), and the
// page each role opens when it clicks one. The toast (NotificationToast), the panel (NotificationPanel) and
// SignalRListener all read this map.
//
// routes: { roleId: route } and "*" = any role. A route is either
//   "/path"                              always opens that page, or
//   ["/path?x={id}", "/list-path"]       opens the record when the notification has a ReferenceId
//                                        (NotificationTable.ReferenceId), otherwise the list page.
// A role that is not listed has no page: the toast and the panel row still show, but are not clickable.
// To add a type: add it here.
const appForm = ["/admission/studentappform?AppId={id}", "/admission/onlineapplication"];
const ticketing = { "*": "/ticketing" };
const purchasingRf = "/purchasing/requestform";

export const NOTIFICATION_TYPES = {
    // ── HR ──
    // New employee online application (HR Talent Management and HR Head): opens the applicant's form
    EMPLOYEE_APPLICATION: {
        toastType: "info",
        routes: {
            7: ["/hrd/employeeappform?employeeAppId={id}", "/hrd/onlineapplication"],
            10: ["/hrd/employeeappform?employeeAppId={id}", "/hrd/onlineapplication"],
            20: ["/hrd/employeeappform?employeeAppId={id}", "/hrd/onlineapplication"],
        },
    },
    // HR Head forwarded an NTF / Staff applicant to the Department Head (any role): opens the rating
    APPLICANT_FOR_RATING: {
        toastType: "info",
        routes: { "*": ["/department-head/applicant-rating?employeeAppId={id}", "/department-head/applicant-rating"] },
    },
    // New leave application (Department Head of the filer's department, whatever their role)
    LEAVE_APPLICATION: {
        toastType: "info",
        routes: { "*": "/department-head/leave-approval" },
    },
    // Payroll saved by HR, waiting for approval (HR Head, Finance Admin)
    PAYROLL_FOR_APPROVAL: {
        toastType: "info",
        routes: { 10: "/hrd/payroll-approval", 4: "/finance/payroll-batches", 20: "/hrd/payroll-approval" },
    },
    // Finance Head approved the payroll: every employee in it can see the payslip
    PAYSLIP_AVAILABLE: {
        toastType: "success",
        routes: { "*": "/employee/payroll" },
    },

    // ── Admission / CFW / Cashier / Parent ──
    // Parent portal application (Admission); older rows keep the AppId in SenderId
    ParentPortalApp: { toastType: "info", routes: { 1: appForm, 20: appForm }, senderIsReference: true },
    // Online student application (old rows only; the AppId is the SenderId)
    StudentOnlineApp: { toastType: "info", routes: { 1: appForm, 20: appForm }, senderIsReference: true },
    TEST_PERMIT: {
        toastType: "info",
        directRole: 17,   // staff copies are sent per role; the one without a role is the parent's
        routes: {
            1: appForm,
            2: ["/cfw/studentappform?AppId={id}", "/cfw/onlineapplication"],
            3: "/cashier/cashierpayment",
            17: ["/parent/pendingliststudentform?AppId={id}", "/parent/listofstudent"],
        },
    },
    RAW_SCORE_ENCODED: { toastType: "success", routes: { 1: appForm, 20: appForm } },
    ADMISSION_LETTER: {
        toastType: "info",
        directRole: 17,
        routes: { 3: "/cashier/cashierpayment", 17: ["/parent/pendingliststudentform?AppId={id}", "/parent/listofstudent"] },
    },

    // ── SRU / Academic / Teachers / Students ──
    // Assessment plan paid = officially enrolled (SRU): opens the student's master file
    ASSESSMENT_PLAN_PAID: {
        toastType: "success",
        routes: {
            5: ["/sru/StudentMasterFile?StudentId={id}", "/sru/studentlist"],
            20: ["/sru/StudentMasterFile?StudentId={id}", "/sru/studentlist"],
        },
    },
    // Academic created a section (SRU)
    SECTION_CREATED: { toastType: "info", routes: { 5: "/sru/sectionandhouseentry", 20: "/sru/sectionandhouseentry" } },
    CALENDAR_EVENT: {
        toastType: "info",
        routes: { 5: "/sru/schoolcalendar", 20: "/sru/schoolcalendar", 18: "/accounting/school-calendar", 21: "/accounting/school-calendar", "*": "/home" },
    },
    GRADE_ENCODING: { toastType: "info", routes: { 14: "/teacher/encodingofgradeorclub", 15: "/teacher/encodingofgradeorclub" } },
    // SRU saved final grades of a section (the subject teachers and the adviser)
    GRADES_UPDATED_BY_SRU: { toastType: "info", routes: { 14: "/teacher/encodingofgradeorclub", 15: "/teacher/encodingofgradeorclub", 5: "/sru/grade-encoding", 20: "/sru/grade-encoding" } },
    ARC_RELEASED: { toastType: "success", routes: { 16: "/student/report-card", 17: "/parent/report-card" } },
    ARC_ON_HOLD: { toastType: "warning", routes: { 16: "/student/report-card", 17: "/parent/report-card" } },
    LIBRARY_OVERDUE: { toastType: "warning", routes: { 16: "/library-catalog" } },
    ANNOUNCEMENT: { toastType: "info", routes: { "*": "/home" } },

    // ── Tickets ──
    TICKET_CREATED: { toastType: "info", routes: ticketing },
    TICKET_STATUS_CHANGED: { toastType: "info", routes: ticketing },
    TICKET_ASSIGNED: { toastType: "info", routes: ticketing },

    // ── Accounting / Cashier / Finance ──
    CANCELLATION_REQUEST: { toastType: "warning", routes: { 18: "/accounting/journalentry", 21: "/accounting/journalentry", 20: "/accounting/journalentry" } },
    CANCELLATION_APPROVED: { toastType: "success", routes: { 3: "/cashier/transactionhistory" } },
    CANCELLATION_DECLINED: { toastType: "warning", routes: { 3: "/cashier/transactionhistory" } },
    NEW_JOURNAL_ENTRY: { toastType: "info", routes: { 18: "/accounting/journalentry", 21: "/accounting/journalentry", 20: "/accounting/journalentry" } },
    BANK_RECON_REVIEW: { toastType: "info", routes: { 20: "/accounting/cash-bank" } },   // Finance Head (24) has no cash-bank page yet
    CV_FOR_APPROVAL: { toastType: "info", routes: { 24: "/finance-head/check-vouchers", 20: "/finance-head/check-vouchers" } },
    CV_DECISION: { toastType: "info", routes: { 18: "/accounting/accounts-payable", 21: "/accounting/accounts-payable", 20: "/accounting/accounts-payable" } },

    // ── Purchasing (Requisition Form, Purchase Order, MMR) ──
    RF_STATUS: {
        toastType: "info",
        routes: { 14: "/teacher/request-form", 15: "/teacher/request-form", 19: purchasingRf, 23: purchasingRf, 20: purchasingRf },
    },
    RF_FOR_APPROVAL: {
        toastType: "info",
        routes: {
            11: "/sac/requisition-approval", 13: "/principal/requisition-approval", 23: "/purchasing/rf-approval",
            24: "/finance-head/requisition-approval", 20: "/purchasing/rf-approval",
        },
    },
    RF_FOR_VALIDATION: {
        toastType: "info",
        routes: { 19: "/purchasing/rf-validation", 23: "/purchasing/rf-validation", 24: "/finance-head/rf-validation", 20: "/purchasing/rf-validation" },
    },
    RF_SERIES_ASSIGNED: { toastType: "success", routes: { 19: "/purchasing/rf-number-series", 23: "/purchasing/rf-number-series", 20: "/purchasing/rf-number-series" } },
    PO_GENERATED: { toastType: "success", routes: { 19: "/purchasing/purchaseorder", 23: "/purchasing/purchaseorder", 20: "/purchasing/purchaseorder" } },
    PO_FOR_APPROVAL: { toastType: "info", routes: { 23: "/purchasing/purchaseorder", 24: "/finance-head/po-approval", 20: "/finance-head/po-approval" } },
    PO_DECISION: { toastType: "info", routes: { 19: "/purchasing/purchaseorder", 23: "/purchasing/purchaseorder", 20: "/purchasing/purchaseorder" } },
    MMR_FOR_VALIDATION: { toastType: "info", routes: { 19: "/purchasing/mmr", 23: "/purchasing/mmr", 20: "/purchasing/mmr" } },
    MMR_FOR_APPROVAL: { toastType: "info", routes: { 24: "/finance-head/mmr-approval", 20: "/finance-head/mmr-approval" } },
    MMR_DECISION: { toastType: "info", routes: { 19: "/purchasing/mmr", 23: "/purchasing/mmr", 20: "/purchasing/mmr" } },
    MMR_SERIES_ASSIGNED: { toastType: "success", routes: { 19: "/purchasing/mmr-number-series", 23: "/purchasing/mmr-number-series", 20: "/purchasing/mmr-number-series" } },
};

// The user's role IDs, primary role first (userRoles: a role ID, an array of role IDs, or the userData object)
const roleList = (userRoles) => {
    if (userRoles == null) return [];
    if (Array.isArray(userRoles)) return userRoles.map(Number).filter((r) => !Number.isNaN(r));
    if (typeof userRoles === "object") {
        const primary = Number(userRoles.UserRoleId);
        const all = (userRoles.roles || userRoles.Roles || []).map((r) => Number(typeof r === "object" ? r.UserRoleId ?? r.userRoleId : r));
        return [primary, ...all].filter((r, i, a) => !Number.isNaN(r) && a.indexOf(r) === i);
    }
    return [Number(userRoles)];
};

/**
 * The page to open for a notification, or null when the user's roles have none.
 * referenceId: NotificationTable.ReferenceId (the record), when the notification has one.
 */
export const getNotificationRoute = (type, userRoles, referenceId = null, receiverRoleId = null) => {
    const config = NOTIFICATION_TYPES[type];
    if (!config) return null;
    // The role the notification was sent to comes first: a parent who is also staff opens the Parent page
    // for a parent notification, not their staff page
    // (only when the user holds that role)
    const receiver = Number(receiverRoleId);
    const held = roleList(userRoles);
    const roles = held.includes(receiver) ? [receiver, ...held.filter((r) => r !== receiver)] : held;
    const route = roles.map((r) => config.routes[r]).find(Boolean) ?? config.routes["*"] ?? null;
    if (!route) return null;
    const [withId, list] = Array.isArray(route) ? route : [route, route];
    const id = referenceId != null && referenceId !== "" && Number(referenceId) > 0 ? encodeURIComponent(referenceId) : null;
    if (!withId.includes("{id}")) return withId;
    return id ? withId.replace("{id}", id) : list;
};

/**
 * The role a notification row or push was sent to (NotificationTable.ReceiverUserRoleId).
 * Rows saved without one (sent to one user directly) use the type's directRole, e.g. Test Permit -> 17 Parent.
 */
export const notificationReceiverRole = (data) => {
    const role = data?.ReceiverUserRoleId ?? data?.receiverUserRoleId;
    if (role != null) return role;
    const type = data?.TypeOfNotification ?? data?.typeOfNotification;
    return NOTIFICATION_TYPES[type]?.directRole ?? null;
};
/** The record ID of a notification row or push: ReferenceId, or the SenderId for the old application types. */
export const notificationReferenceId = (data) => {
    const ref = data?.ReferenceId ?? data?.referenceId;
    if (ref != null) return ref;
    const type = data?.TypeOfNotification ?? data?.typeOfNotification;
    return NOTIFICATION_TYPES[type]?.senderIsReference ? (data?.SenderId ?? data?.senderId ?? null) : null;
};

// ActiveStatus of a stored notification: "P" = unread. Older Test Permit rows were saved as "Unread"
// by the backend, so both count as unread until that data is fixed.
const UNREAD_STATUSES = ["P", "Unread"];
export const isUnreadStatus = (status) => UNREAD_STATUSES.includes(status);
// What the panel sets locally once a notification is opened (the backend stores "Y" for read)
export const READ_STATUS = "Y";
