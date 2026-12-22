import React, { useState, useRef, useEffect } from "react";
import {
  Bell,
  BookPlus,
  CalendarPlus,
  Calendar,
  FilePlus,
  ScrollText,
  UserRoundPlus,
  User,
  IdCard,
  Stethoscope,
  Library,
  FileText,
  Package,
  ShoppingCart,
  Receipt,
  Clock,
  Calculator,
  Hash,
  Building2,
  CheckCircle,
  Ban,
  Shield,
  UserCog,
  KeyRound,
  ListTree,
  ArrowLeftRight,
  NotebookPen,
  Landmark,
  GraduationCap,
  BookOpen,
  FileSpreadsheet,
  ReceiptText,
  ClipboardList,
  HandCoins,
  BookMarked,
  MessagesSquare,
  Users,
  Camera,
} from "lucide-react";
import { CreditCardIcon } from "@heroicons/react/24/outline";
import { useNavigate, useLocation } from "react-router-dom";
import AccountIcon from "../IconComponents/AccountIcon";
import DashboardIcon from "../IconComponents/DashboardIcon";
import SettingsIcon from "../IconComponents/SettingsIcon";
import TicketIcon from "../IconComponents/TicketIcon";
import UserIconSolid from "../IconComponents/UserIconSolid";
import DocumentIcon from "../IconComponents/DocumentIcon";
import NotificationBell from "./NotificationBell";
import { logout } from "../../utils/authUtils";
import { Link } from "react-router-dom";
import { useSidebar } from "../../context/SidebarContext";
import { extractUserRoles, getDashboardPath, getRoleName, hasAnyRole, ROLE_IDS } from "../../utils/roleUtils";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchDepartmentHeadStatusData, fetchMyProfilePhoto, PROFILE_PHOTO_EVENT,
  fetchChatUnreadCount, CHAT_MESSAGE_EVENT, CHAT_READ_EVENT, CHAT_RESYNC_EVENT, CHAT_CONVERSATION_EVENT,
} from "../../states/SharedState/Action";
import { fetchGradeEncodingStatus } from "../../states/TeacherState/Action";

const Sidebar = () => {
  const { isCollapsed, toggleSidebar, openSubmenus, toggleSubmenu } = useSidebar();
  const isSidebarOpen = !isCollapsed;

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("userData");
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const navigate = useNavigate();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const dashboardPath = getDashboardPath(extractUserRoles(user));

  // Chat unread badge: loaded once, then refreshed on chat events, after a reconnect and every minute
  const [chatUnread, setChatUnread] = useState(0);
  // Notification bell count (loaded by NotificationBell, kept live by SignalR)
  const notificationUnread = useSelector((s) => s.notification.unreadCount) || 0;
  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    let pending = null;
    const load = () => {
      clearTimeout(pending);
      pending = setTimeout(() => {
        fetchChatUnreadCount().then((res) => { if (active && res.ok) setChatUnread(Number(res.data?.totalUnread ?? 0)); });
      }, 400); // several events in a row cause one request
    };
    load();
    const events = [CHAT_MESSAGE_EVENT, CHAT_READ_EVENT, CHAT_RESYNC_EVENT, CHAT_CONVERSATION_EVENT, "chat-unread-refresh"];
    events.forEach((name) => window.addEventListener(name, load));
    const timer = setInterval(load, 60000);
    return () => {
      active = false;
      clearTimeout(pending);
      clearInterval(timer);
      events.forEach((name) => window.removeEventListener(name, load));
    };
  }, [user]);

  // Profile photo (UserProfilePhotoTable). Loaded once; the Profile page announces changes with PROFILE_PHOTO_EVENT.
  const [profilePhoto, setProfilePhoto] = useState(null);
  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    fetchMyProfilePhoto().then((res) => { if (active && res.ok) setProfilePhoto(res.data?.photo || null); });
    const onChange = (e) => setProfilePhoto(e.detail || null);
    window.addEventListener(PROFILE_PHOTO_EVENT, onChange);
    return () => { active = false; window.removeEventListener(PROFILE_PHOTO_EVENT, onChange); };
  }, [user]);

  const location = useLocation();
  // RF Approval (final approval) is only for users assigned the Purchasing Head role, or Super Admin
  const canApproveRf = extractUserRoles(user).some((r) => r === ROLE_IDS.PURCHASING_HEAD || r === 20);

  // Department Head pages (applicant rating, leave approval) show only when the user heads a department
  // (HrDepTempChildTable.DepartmentHeadId = the user's EmployeeId). Students and parents are never heads.
  const dispatch = useDispatch();
  const isEmployeeAccount = Boolean(user) && ![16, 17].includes(user?.UserRoleId);
  const departmentHeadStatus = useSelector((s) => s.shared.departmentHeadStatusState?.data);
  const isDepartmentHead = Boolean(departmentHeadStatus?.isDepartmentHead);
  // Applicant Rating and Leave Approval: Purchasing / Finance / HRD Head roles and Super Admin (the API decides)
  const canSeeDepartmentHeadPages = isEmployeeAccount && isDepartmentHead;
  // Applicant Rating: Purchasing / Finance / HRD Heads. Leave Approval: the same heads and the Principal.
  // Super Admin (role 20) always gets both. An older API without the two flags: fall back to isDepartmentHead.
  const isSuperAdminUser = extractUserRoles(user).includes(20);
  const headFlag = (flag) => (flag === undefined ? canSeeDepartmentHeadPages : canSeeDepartmentHeadPages && Boolean(flag));
  const canRateApplicants = isSuperAdminUser || headFlag(departmentHeadStatus?.canRateApplicants);
  const canApproveLeaves = isSuperAdminUser || headFlag(departmentHeadStatus?.canApproveLeaves);
  useEffect(() => {
    if (isEmployeeAccount) dispatch(fetchDepartmentHeadStatusData());
  }, [dispatch, isEmployeeAccount]);
  // "Encoding of Grades/Club" shows only while SRU has an "Encoding of Grades" term open in the School Calendar.
  // Loaded once for teacher accounts (Super Admin keeps its own menu); hidden until the answer arrives.
  const userRoleIds = extractUserRoles(user);
  const isTeacherAccount = userRoleIds.some((r) => r === 14 || r === 15) && !userRoleIds.includes(20);
  const gradeEncodingStatus = useSelector((s) => s.teacher.gradeEncodingStatusState?.data);
  const isGradeEncodingOpen = isTeacherAccount && Boolean(gradeEncodingStatus?.IsOpen);
  useEffect(() => {
    if (isTeacherAccount) dispatch(fetchGradeEncodingStatus());
  }, [dispatch, isTeacherAccount]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  const hideTicketsRoles = [7, 8, 9, 14, 15];

  const shouldHideTickets = (userRoles) => {
    const rolesArray = extractUserRoles({ UserRoleId: userRoles, roles: userRoles });
    return rolesArray.some((role) => hideTicketsRoles.includes(role));
  };

  const [searchQuery, setSearchQuery] = useState('');

  // Filter menu items based on search query
  const filterMenuItems = (items, query) => {
    if (!query.trim()) return items;

    const lowerQuery = query.toLowerCase();

    return items.filter((item) => {
      // Don't filter separators
      if (item.separator) return false;

      // Check if parent name matches
      const parentMatches = item.name.toLowerCase().includes(lowerQuery);

      // Check if any child matches
      if (item.children) {
        const childMatches = item.children.some((child) =>
          child.name.toLowerCase().includes(lowerQuery)
        );
        return parentMatches || childMatches;
      }

      return parentMatches;
    });
  };

  const sharedMenu = [
    { separator: true },
    {
      name: "Notification",
      icon: Bell,
      path: "/notification",
      badge: notificationUnread,
    },
    // Chat - every account; badge = unread messages (live)
    {
      name: "Chat",
      icon: MessagesSquare,
      path: "/chat",
      badge: chatUnread,
    },

    // Dynamic Ticket Visibility - hide for Parents
    ...(!shouldHideTickets(user?.UserRoleId) && user?.UserRoleId !== 17
      ? [
        {
          name: "Tickets",
          icon: TicketIcon,
          path: "/ticketing",
        },
      ]
      : []),

    // Employee Portal - employee accounts only (hide for Students and Parents)
    ...(![16, 17].includes(user?.UserRoleId)
      ? [
        {
          name: "Employee Portal",
          icon: UserIconSolid,
          children: [
            {
              name: "Time & Attendance (Leave Management)",
              path: "/employee/time-attendance",
            },
            {
              name: "Payroll & Compensation",
              path: "/employee/payroll",
            },
          ],
        },
      ]
      : []),

    // Department Head pages - only for users who head a department, and Super Admin
    ...(canRateApplicants
      ? [
        {
          name: "Applicant Rating",
          icon: ClipboardList,
          path: "/department-head/applicant-rating",
        },
      ]
      : []),
    ...(canApproveLeaves
      ? [
        {
          name: "Leave Approval",
          icon: ClipboardList,
          path: "/department-head/leave-approval",
        },
      ]
      : []),
    // Profile - every account, including Parents and Students (the page shows the details of the account type)
    {
      name: "Profile",
      icon: SettingsIcon,
      path: "/profile",
    },
  ];


  const admissionMenu = [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/admission/dashboard",
    },
    {
      name: "Online Application",
      icon: UserIconSolid,
      path: "/admission/onlineapplication",
    },
    {
      name: "Templates",
      icon: DocumentIcon,
      path: "/admission/templatesform",
    },
    { name: "Parent List", icon: Users, path: "/parent-list" },
    ...sharedMenu,
  ];

  const cfwMenu = [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/cfw/dashboard",
    },
    {
      name: "Online Application",
      icon: UserIconSolid,
      path: "/cfw/onlineapplication",
    },
    {
      name: "Student Hold/Clearance",
      icon: Ban,
      path: "/cfw/studentholdclearance",
    },
    {
      name: "CFW Templates",
      icon: DocumentIcon,
      path: "/cfw/templates",
    },
    ...sharedMenu,
  ];

  const cashierMenu = [
    {
      name: "Cashier Dashboard",
      icon: DashboardIcon,
      path: "/cashier/dashboard",
    },
    {
      name: "Cashier Payment Form",
      icon: CreditCardIcon,
      path: "/cashier/cashierpayment",
    },
    {
      name: "Transaction History",
      icon: ScrollText,
      path: "/cashier/transactionhistory",
    },
    ...sharedMenu,
  ];

  const sruMenu = [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/sru/dashboard",
    },
    {
      name: "Student Master List",
      icon: UserIconSolid,
      path: "/sru/studentlist",
    },
    { name: "Parent List", icon: Users, path: "/parent-list" },
    {
      name: "Student RFID",
      icon: IdCard,
      path: "/sru/student-rfid",
    },
    {
      name: "Section and House Entry",
      icon: FilePlus,
      path: "/sru/sectionandhouseentry",
    },
    {
      name: "School Calendar",
      icon: Calendar,
      path: "/sru/schoolcalendar",
    },
    {
      name: "Summary Sheet Report",
      icon: FileText,
      path: "/sru/summarysheet",
    },
    {
      name: "Honor List Report",
      icon: CheckCircle,
      path: "/sru/honorlistreport",
    },
    {
      name: "ARC Releasing",
      icon: FileText,
      path: "/sru/arc-releasing",
    },
    {
      name: "Pre-Sectioning",
      icon: ClipboardList,
      path: "/sru/pre-section",
    },
    {
      name: "Student ID Form",
      icon: FilePlus,
      path: "/sru/generate-student-id",
    },
    {
      name: "Grade Encoding",
      icon: ClipboardList,
      path: "/sru/grade-encoding",
    },

    ...sharedMenu,
  ];

  const academicMenu = [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/academic/dashboard",
    },
    {
      name: "Assign Adviser or Non-Adviser",
      icon: UserIconSolid,
      path: "/academic/assignadvisernonadviser",
    },
    {
      name: "Faculty Load Entry",
      icon: FilePlus,
      path: "/academic/facultyloadentry",
    },
    {
      name: "Subject Master List",
      icon: BookPlus,
      path: "/academic/subjectloadentry",
    },

    {
      name: "Curriculum Per Level Entry",
      icon: DocumentIcon,
      path: "/academic/curriculumentry",
    },
    {
      name: "Subject Schedule Entry",
      icon: DocumentIcon,
      path: "/academic/subjectscheduleloadentry",
    },
    {
      name: "Student Hold/Clearance",
      icon: Ban,
      path: "/academic/studentholdclearance",
    },
    {
      name: "Section Entry",
      icon: FilePlus,
      path: "/academic/sectionentry",
    },
    ...sharedMenu,
  ];

  const hrMenu = [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/hrd/dashboard",
    },
    {
      name: "Employee Online Application",
      icon: UserIconSolid,
      path: "/hrd/onlineapplication",
    },
    {
      name: "Employee Directory",
      icon: User,
      path: "/hrd/employee-list",
    },

    {
      name: "DTR Management",
      icon: Clock,
      path: "/hrd/dtr-management",
    },
    {
      name: "Leave Filing Management",
      icon: CalendarPlus,
      path: "/hrd/leave-filing",
    },
    {
      name: "Payroll Setup",
      icon: CreditCardIcon,
      path: "/hrd/payroll-setup",
    },
    {
      name: "Payroll Processing",
      icon: CreditCardIcon,
      path: "/hrd/payroll-processing",
    },
    {
      name: "Faculty Load Entry",
      icon: BookPlus,
      path: "/hrd/faculty-load-entry-prototype",
    },
    {
      name: "Employee Payroll",
      icon: Receipt,
      path: "/hrd/employee-payroll",
    },
    {
      name: "Deductions Management",
      icon: Calculator,
      path: "/hrd/deductions",
    },
    {
      name: "Templates",
      icon: DocumentIcon,
      path: "/hrd/templates",
    },
    ...sharedMenu,
  ];
  const hrTimeMenu = [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/hrd/dashboard",
    },
    {
      name: "DTR Management",
      icon: Clock,
      path: "/hrd/dtr-management",
    },
    {
      name: "Templates",
      icon: DocumentIcon,
      path: "/hrd/templates",
    },
    ...sharedMenu,
  ];


  // HR Head: the HR menu plus Payroll Approval (approves the payroll process requests) right after Payroll Processing
  const hrAdminMenu = hrMenu.flatMap((item) =>
    item.path === "/hrd/payroll-processing"
      ? [item, { name: "Payroll Approval", icon: item.icon, path: "/hrd/payroll-approval" }]
      : [item]
  );

  const sacMenu = [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/sac/dashboard",
    },
    {
      name: "Employee Online Application",
      icon: UserIconSolid,
      path: "/sac/onlineapplication",
    },
    {
      name: "Requisition Approval",
      icon: ClipboardList,
      path: "/sac/requisition-approval",
    },
    ...sharedMenu,
  ];

  const apMenu = [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/ap/dashboard",
    },
    {
      name: "Employee Online Application",
      icon: UserIconSolid,
      path: "/ap/onlineapplication",
    },
    ...sharedMenu,
  ];

  const principalMenu = [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/principal/dashboard",
    },
    {
      name: "Employee Online Application",
      icon: UserIconSolid,
      path: "/principal/onlineapplication",
    },
    {
      name: "Requisition Approval",
      icon: ClipboardList,
      path: "/principal/requisition-approval",
    },
    ...sharedMenu,
  ];

  // Parent and Student portals: the shared links without Tickets
  const portalSharedMenu = sharedMenu.filter((item) => item.path !== "/ticketing");
  const parentMenu = [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/parent/dashboard",
    },
    {
      name: "Enroll Student",
      icon: UserRoundPlus,
      path: "/parent/enrollstudent",
    },
    {
      name: "List of Student",
      icon: UserRoundPlus,
      path: "/parent/listofstudent",
    },
    {
      name: "Online Payment",
      icon: CreditCardIcon,
      path: "/parent/onlinepayment",
    },
    {
      name: "Report Card",
      icon: FileText,
      path: "/parent/report-card",
    },
    ...portalSharedMenu,
  ];
  const studentMenu = [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/student/dashboard",
    },
    {
      name: "Class Schedule",
      icon: ClipboardList,
      path: "/student/class-schedule",
    },
    {
      name: "Report Card",
      icon: FileText,
      path: "/student/report-card",
    },
    // Read-only search of the school library (titles and available copies)
    {
      name: "Library Catalog",
      icon: BookOpen,
      path: "/library-catalog",
    },
    ...portalSharedMenu,
  ];

  // Teacher menu: role 14 (adviser-teacher) also gets Summary Sheet; role 15 (non-adviser-teacher) does not
  const buildTeacherMenu = (isAdviser) => [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/teacher/dashboard",
    },
    {
      name: "List of Section",
      icon: User,
      path: "/teacher/listofsection",
    },
    ...(isGradeEncodingOpen
      ? [
        {
          name: "Encoding of Grades/Club",
          icon: User,
          path: "/teacher/encodingofgradeorclub",
        },
      ]
      : []),
    ...(isAdviser
      ? [
        {
          name: "Summary Sheet",
          icon: BookOpen,
          path: "/teacher/summary-sheet",
        },
      ]
      : []),
    {
      name: "Request Form",
      icon: FileText,
      path: "/teacher/request-form",
    },
    {
      name: "Pre-Sectioning",
      icon: ClipboardList,
      path: "/teacher/pre-section",
    },
    ...sharedMenu,
  ];
  const adviserMenu = buildTeacherMenu(true);
  const nonAdviserTeacherMenu = buildTeacherMenu(false);
  const accountingMenu = [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/accounting/dashboard",
    },
    {
      name: "Chart of Account",
      icon: ListTree,
      path: "/accounting/chartofaccounts",
    },
    {
      name: "Transaction Types",
      icon: ArrowLeftRight,
      path: "/accounting/addcoatransaction",
    },
    {
      name: "Journal Entry",
      icon: NotebookPen,
      path: "/accounting/journalentry",
    },
    {
      name: "Cash & Bank Reconciliation",
      icon: Landmark,
      path: "/accounting/cash-bank",
    },
    {
      name: "AP & Check Vouchers",
      icon: Receipt,
      path: "/accounting/accounts-payable",
    },
    {
      name: "Student Ledger",
      icon: GraduationCap,
      path: "/accounting/student-ledger",
    },
    {
      name: "General Ledger",
      icon: BookOpen,
      path: "/accounting/general-ledger",
    },
    {
      name: "Financial Reports",
      icon: FileSpreadsheet,
      path: "/accounting/financial-reports",
    },
    {
      name: "SI / OR Series",
      icon: ReceiptText,
      path: "/accounting/siseries",
    },
    {
      name: "Fee Assessment",
      icon: ClipboardList,
      path: "/accounting/fee-assessment",
    },
    {
      name: "Payroll Approval",
      icon: HandCoins,
      path: "/accounting/payroll-process-approval",
    },
    {
      name: "School Calendar",
      icon: Calendar,
      path: "/accounting/school-calendar",
    },
    ...sharedMenu,
  ];

  // Finance Head: final RF approval (the Purchasing Head approves from the Purchasing module)
  const financeHeadMenu = [
    { name: "Dashboard", icon: DashboardIcon, path: "/finance-head/dashboard" },
    { name: "RF Validation", icon: ClipboardList, path: "/finance-head/rf-validation" },
    { name: "Requisition Approval", icon: ClipboardList, path: "/finance-head/requisition-approval" },
    { name: "PO Approval", icon: ShoppingCart, path: "/finance-head/po-approval" },
    { name: "MMR Approval", icon: ClipboardList, path: "/finance-head/mmr-approval" },
    { name: "Check Voucher Approval", icon: Receipt, path: "/finance-head/check-vouchers" },
    { name: "Enrollment Window", icon: Calendar, path: "/finance-head/enrollment-window" },
    ...sharedMenu,
  ];
  // TSG Officer: Ticketing only, no Super Admin modules (the shared "Tickets" link is merged once)
  const tsgMenu = [
    { name: "Tickets", icon: TicketIcon, path: "/ticketing" },
    ...sharedMenu,
  ];

  // School Clinic (role 26). Super Admin gets the same screens under a Clinic group.
  const clinicItems = [
    { name: "Queue", icon: Stethoscope, path: "/clinic/queue" },
    { name: "Student Documents", icon: FileText, path: "/clinic/documents" },
    { name: "Clinic Inventory", icon: Package, path: "/clinic/inventory" },
  ];
  const clinicMenu = [
    ...clinicItems,
    { name: "Parent List", icon: Users, path: "/parent-list" },
    ...sharedMenu,
  ];

  // School Library (role 27). Super Admin gets the same screens under a Library group.
  const libraryItems = [
    { name: "Circulation", icon: BookOpen, path: "/library/circulation" },
    { name: "Books", icon: Library, path: "/library/books" },
    { name: "Catalog", icon: BookMarked, path: "/library-catalog" },
  ];
  const librarianMenu = [
    ...libraryItems,
    ...sharedMenu,
  ];
  // Accounts with no role (or no module of their own): announcements Dashboard and Employee Portal.
  // Profile is in the user menu at the bottom of the sidebar.
  const noRoleMenu = [
    { name: "Dashboard", icon: DashboardIcon, path: "/home" },
    ...sharedMenu.filter((item) => item.name === "Employee Portal"),
  ];

  const purchasingMenu = [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/purchasing/dashboard",
    },
    {
      name: "Inventory Management",
      icon: Package,
      path: "/purchasing/inventory",
    },
    {
      name: "Request Form",
      icon: Package,
      path: "/purchasing/requestform",
    },
    {
      name: "RF Validation",
      icon: ClipboardList,
      path: "/purchasing/rf-validation",
    },
    ...(canApproveRf
      ? [
        {
          name: "RF Approval",
          icon: ClipboardList,
          path: "/purchasing/rf-approval",
        },
      ]
      : []),
    {
      name: "Purchase Order",
      icon: Package,
      path: "/purchasing/purchaseorder",
    },
    {
      name: "Supplier List",
      icon: Package,
      path: "/purchasing/supplier",
    },
    {
      name: "MMR",
      icon: ClipboardList,
      path: "/purchasing/mmr",
    },
    {
      name: "RF No. Series",
      icon: Package,
      path: "/purchasing/rf-number-series",
    },
    {
      name: "MMR No. Series",
      icon: Package,
      path: "/purchasing/mmr-number-series",
    },
    ...sharedMenu,
  ];

  const financeMenu = [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/finance/dashboard",
    },
    {
      name: "Payroll Process Management",
      icon: Receipt,
      path: "/finance/payroll-batches",
    },
    {
      name: "Enrollment Window",
      icon: Calendar,
      path: "/finance/enrollment-window",
    },
    ...sharedMenu,
  ];

  const superAdminMenu = [
    {
      name: "Dashboard",
      icon: DashboardIcon,
      path: "/super-admin/dashboard",
    },
    { name: "Parent List", icon: Users, path: "/parent-list" },
    {
      name: "Super Admin",
      icon: Shield,
      children: [
        {
          name: "User Maintenance",
          path: "/super-admin/user-maintenance",
        },
        {
          name: "User Roles",
          path: "/super-admin/user-roles",
        },
        {
          name: "Admin Password Reset",
          path: "/super-admin/password-reset",
        },
        {
          name: "User Login Logs",
          path: "/super-admin/login-logs",
        },
        {
          name: "School Calendar Activities",
          path: "/super-admin/school-calendar-activities",
        },
      ],
    },
    {
      name: "Clinic",
      icon: Stethoscope,
      children: clinicItems.map(({ name, path }) => ({ name, path })),
    },
    {
      name: "Library",
      icon: Library,
      children: libraryItems.map(({ name, path }) => ({ name, path })),
    },
    // Student and Parent portal screens (their own items only: no Dashboard, and no shared Notification / Tickets / Profile links)
    {
      name: "Student",
      icon: GraduationCap,
      children: studentMenu
        .filter((item) => item.path && !item.separator && !item.path.endsWith("/dashboard") && !sharedMenu.some((s) => s.path === item.path))
        .map(({ name, path }) => ({ name, path })),
    },
    {
      name: "Parent",
      icon: Users,
      children: parentMenu
        .filter((item) => item.path && !item.separator && !item.path.endsWith("/dashboard") && !sharedMenu.some((s) => s.path === item.path))
        .map(({ name, path }) => ({ name, path })),
    },
    {
      name: "Academic",
      icon: BookPlus,
      children: [
        {
          name: "Assign Adviser or Non-Adviser",
          path: "/academic/assignadvisernonadviser",
        },
        {
          name: "Faculty Load Entry",
          path: "/academic/facultyloadentry",
        },
        {
          name: "Subject Master List",
          path: "/academic/subjectloadentry",
        },
        {
          name: "Curriculum Per Level Entry",
          path: "/academic/curriculumentry",
        },
        {
          name: "Subject Schedule Entry",
          path: "/academic/subjectscheduleloadentry",
        },
        {
          name: "Student Hold/Clearance",
          path: "/academic/studentholdclearance",
        },
        {
          name: "Section Entry",
          path: "/academic/sectionentry",
        },
      ],
    },
    {
      name: "CFW",
      icon: FileText,
      children: [
        {
          name: "Online Application",
          path: "/cfw/onlineapplication",
        },
        {
          name: "Student Hold/Clearance",
          path: "/cfw/studentholdclearance",
        },
        {
          name: "CFW Templates",
          path: "/cfw/templates",
        },
      ],
    },
    {
      name: "SRU",
      icon: UserIconSolid,
      children: [
        {
          name: "Student Master List",
          path: "/sru/studentlist",
        },
        {
          name: "Student RFID",
          path: "/sru/student-rfid",
        },
        {
          name: "Section and House Entry",
          path: "/sru/sectionandhouseentry",
        },
        {
          name: "School Calendar",
          path: "/sru/schoolcalendar",
        },
        {
          name: "Summary Sheet Report",
          path: "/sru/summarysheet",
        },
        {
          name: "Honor List Report",
          path: "/sru/honorlistreport",
        },
        {
          name: "ARC Releasing",
          path: "/sru/arc-releasing",
        },
        {
          name: "Pre-Sectioning",
          path: "/sru/pre-section",
        },
        {
          name: "Grade Report Template",
          path: "/sru/gradereporttemplate",
        },
        {
          name: "Generate Student ID Form",
          path: "/sru/generate-student-id",
        },
        {
          name: "Grade Encoding",
          path: "/sru/grade-encoding",
        },
      ],
    },
    {
      name: "Admission",
      icon: UserRoundPlus,
      children: [
        {
          name: "Online Application",
          path: "/admission/onlineapplication",
        },
        {
          name: "Templates",
          path: "/admission/templatesform",
        },
      ],
    },
    {
      name: "Human Resources",
      icon: User,
      children: [
        {
          name: "Employee Online Application",
          path: "/hrd/onlineapplication",
        },
        {
          name: "Employee Directory",
          path: "/hrd/employee-list",
        },
        {
          name: "DTR Management",
          path: "/hrd/dtr-management",
        },
        {
          name: "Leave Filing Management",
          path: "/hrd/leave-filing",
        },
        {
          name: "Payroll Setup",
          path: "/hrd/payroll-setup",
        },
        {
          name: "Payroll Processing",
          path: "/hrd/payroll-processing",
        },
        {
          name: "Payroll Approval",
          path: "/hrd/payroll-approval",
        },
        {
          name: "Faculty Load Entry",
          path: "/hrd/faculty-load-entry-prototype",
        },
        {
          name: "Employee Payroll",
          path: "/hrd/employee-payroll",
        },
        {
          name: "Deductions Management",
          path: "/hrd/deductions",
        },
        {
          name: "Templates",
          path: "/hrd/templates",
        },
      ],
    },
    {
      name: "Finance",
      icon: Receipt,
      children: [
        {
          name: "Payroll Process Management",
          path: "/finance/payroll-batches",
        },
        {
          name: "RF Validation",
          path: "/finance-head/rf-validation",
        },
        {
          name: "Requisition Approval",
          path: "/finance-head/requisition-approval",
        },
        {
          name: "PO Approval",
          path: "/finance-head/po-approval",
        },
        {
          name: "MMR Approval",
          path: "/finance-head/mmr-approval",
        },
        {
          name: "Check Voucher Approval",
          path: "/finance-head/check-vouchers",
        },
      ],
    },
    {
      name: "Accounting",
      icon: Calculator,
      children: [
        {
          name: "Chart of Account",
          path: "/accounting/chartofaccounts",
        },
        {
          name: "Transaction Types",
          path: "/accounting/addcoatransaction",
        },
        {
          name: "Journal Entry",
          path: "/accounting/journalentry",
        },
        {
          name: "Cash & Bank Reconciliation",
          path: "/accounting/cash-bank",
        },
        {
          name: "AP & Check Vouchers",
          path: "/accounting/accounts-payable",
        },
        {
          name: "Student Ledger",
          path: "/accounting/student-ledger",
        },
        {
          name: "General Ledger",
          path: "/accounting/general-ledger",
        },
        {
          name: "Financial Reports",
          path: "/accounting/financial-reports",
        },
        {
          name: "SI / OR Series",
          path: "/accounting/siseries",
        },
        {
          name: "Fee Assessment",
          path: "/accounting/fee-assessment",
        },
        {
          name: "Payroll Approval",
          path: "/accounting/payroll-process-approval",
        },
        {
          name: "School Calendar",
          path: "/accounting/school-calendar",
        },
      ],
    },
    {
      name: "Cashier",
      icon: CreditCardIcon,
      children: [
        {
          name: "Payment Form",
          path: "/cashier/cashierpayment",
        },
        {
          name: "Transaction History",
          path: "/cashier/transactionhistory",
        },
      ],
    },
    {
      name: "Purchasing",
      icon: Package,
      children: [
        {
          name: "Inventory Management",
          path: "/purchasing/inventory",
        },
        {
          name: "Request Form",
          path: "/purchasing/requestform",
        },
        {
          name: "Purchase Order",
          path: "/purchasing/purchaseorder",
        },
        {
          name: "Supplier List",
          path: "/purchasing/supplier",
        },
        {
          name: "RF Validation",
          path: "/purchasing/rf-validation",
        },
        {
          name: "RF Approval",
          path: "/purchasing/rf-approval",
        },
        {
          name: "MMR",
          path: "/purchasing/mmr",
        },
        {
          name: "RF No. Series",
          path: "/purchasing/rf-number-series",
        },
        {
          name: "MMR No. Series",
          path: "/purchasing/mmr-number-series",
        },
      ],
    },

    {
      name: "SAC",
      icon: IdCard,
      children: [
        {
          name: "Employee Online Application",
          path: "/sac/onlineapplication",
        },
        {
          name: "Requisition Approval",
          path: "/sac/requisition-approval",
        },
      ],
    },
    {
      name: "Principal",
      icon: Building2,
      children: [
        {
          name: "Employee Online Application",
          path: "/principal/onlineapplication",
        },
        {
          name: "Requisition Approval",
          path: "/principal/requisition-approval",
        },
      ],
    },
    {
      // Every teacher page (same order as the teacher's menu). Super Admin always sees Encoding of Grades/Club,
      // even when no encoding term is open.
      name: "Teacher",
      icon: FileText,
      children: [
        {
          name: "List of Section",
          path: "/teacher/listofsection",
        },
        {
          name: "Encoding of Grades/Club",
          path: "/teacher/encodingofgradeorclub",
        },
        {
          name: "Summary Sheet",
          path: "/teacher/summary-sheet",
        },
        {
          name: "Request Form",
          path: "/teacher/request-form",
        },
        {
          name: "Pre-Sectioning",
          path: "/teacher/pre-section",
        },
      ],
    },
    {
      name: "Assistant Principal",
      icon: UserIconSolid,
      children: [
        {
          name: "Employee Online Application",
          path: "/ap/onlineapplication",
        },
      ],
    },
    ...sharedMenu,
  ];



  /* =========================================================
      ROLE MAP
  ========================================================= */

  const roleMenus = {
    1: admissionMenu,
    2: cfwMenu,
    3: cashierMenu,
    4: financeMenu,
    5: sruMenu,
    6: academicMenu,
    7: hrMenu,
    8: hrTimeMenu,
    10: [...hrAdminMenu],
    11: sacMenu,
    12: apMenu,
    13: principalMenu,
    14: adviserMenu,
    15: nonAdviserTeacherMenu,
    16: studentMenu,
    17: parentMenu,
    18: accountingMenu, // Account Receivable
    19: purchasingMenu,
    20: superAdminMenu,
    21: accountingMenu, // Account Payable: same screens; the API scopes the data by role
    [ROLE_IDS.PURCHASING_HEAD]: purchasingMenu, // same modules; RF Approval shows through canApproveRf
    [ROLE_IDS.FINANCE_HEAD]: financeHeadMenu,
    [ROLE_IDS.TSG_OFFICER]: tsgMenu,
    [ROLE_IDS.CLINIC]: clinicMenu,
    [ROLE_IDS.LIBRARIAN]: librarianMenu,
  };



  /* =========================================================
      MULTI ROLE MENU MERGE
  ========================================================= */

  const getMenuByRoles = (userData) => {
    if (!userData) return [];

    // Extract roles using utility function (supports both legacy and new format)
    const userRoles = extractUserRoles(userData);

    if (userRoles.length === 0) return noRoleMenu;

    // Super Admin already has every module grouped in its own menu; merging the menus of other roles
    // on the same account only adds loose items (e.g. another Dashboard) after the shared links
    const menuRoles = userRoles.includes(20) ? [20] : userRoles;
    // One role: its own menu. Several roles: the first role keeps its menu; the flat links of every extra role
    // go into one dropdown named after the role, placed at the top, so the sidebar stays short.
    const sharedKeys = new Set(
      sharedMenu.filter((item) => !item.separator).map((item) => `${item.name}-${item.path}`)
    );
    const groupExtraRole = (role) => {
      const ownItems = (roleMenus[role] || []).filter(
        (item) => !item.separator && !sharedKeys.has(`${item.name}-${item.path}`)
      );
      const flatItems = ownItems.filter((item) => item.path && !item.children);
      const groupedItems = ownItems.filter((item) => item.children);
      if (flatItems.length === 0) return groupedItems;
      return [
        {
          name: getRoleName(role),
          icon: flatItems[0].icon || ClipboardList,
          children: flatItems.map((item) => ({ name: item.name, path: item.path })),
        },
        ...groupedItems,
      ];
    };
    const [primaryRole, ...extraRoles] = [...new Set(menuRoles)];
    const roleItems =
      extraRoles.length === 0
        ? roleMenus[primaryRole] || []
        : [
          ...extraRoles.flatMap(groupExtraRole),
          ...(roleMenus[primaryRole] || []),
        ];
    // Roles without a menu of their own (e.g. sru-head) get the same menu as an account with no role
    const mergedMenus = roleItems.length > 0 ? roleItems : noRoleMenu;

    const uniqueMenus = [];
    const seen = new Set();

    for (const item of mergedMenus) {
      if (item.separator) {
        // prevent duplicate separators
        const lastItem = uniqueMenus[uniqueMenus.length - 1];
        if (!lastItem?.separator) {
          uniqueMenus.push(item);
        }
        continue;
      }

      const key = `${item.name}-${item.path}`;

      if (!seen.has(key)) {
        seen.add(key);
        uniqueMenus.push(item);
      }
    }

    return uniqueMenus;
  };

  const menuItems = getMenuByRoles(user);

  // Filter menu items based on search query (must be after menuItems declaration)
  const filteredMenuItems = filterMenuItems(menuItems, searchQuery);



  /* =========================================================
      ACTIVE ITEM
  ========================================================= */

  const getActiveItem = () => {

    const currentPath = location.pathname.toLowerCase();

    const flatMenus = Object.values(roleMenus)
      .flat();

    const matchedMenu = flatMenus.find(
      (item) =>
        item.path &&
        currentPath.startsWith(
          item.path.toLowerCase()
        )
    );

    return matchedMenu?.name || "";
  };

  const activeItem = getActiveItem();



  /* =========================================================
      LOGOUT
  ========================================================= */
  const handleLogout = async () => {
    await logout(); // the API deletes the HttpOnly login cookie

    setTimeout(() => {
      // navigate("/");
      window.location.reload();
    }, 500);
  };
  return (
    <div
      className={`fixed top-0 left-0 z-40 h-screen bg-white shadow transition-all duration-300 
                flex flex-col 
                ${isSidebarOpen ? "w-[18.5rem]" : "w-16"}`}
    >
      <div
        className={`flex items-center ${isSidebarOpen ? "p-4" : "p-2"
          } overflow-hidden`}
      >
        {isSidebarOpen && (
          // Logo and school name open the user's dashboard
          <Link
            to={dashboardPath}
            title="Go to dashboard"
            className="flex items-center flex-1 min-w-0 space-x-3 rounded-sm hover:opacity-80 transition"
          >
            <img
              className="w-auto h-6 shrink-0"
              src="/assets/img/seton-logo.png"
              alt="Logo"
            />
            <span className="text-sm font-semibold truncate text-green-800">
              Elizabeth Seton School
            </span>
          </Link>
        )}
        <Link
          className="p-1 rounded-sm transition-all duration-300 hover:bg-gray-100"
          onClick={(e) => {
            e.preventDefault();
            toggleSidebar();
          }}
        >
          <svg
            className="w-5 h-5 text-gray-800"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            {isSidebarOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto">
        {isSidebarOpen && (
          <div className="relative mt-2 px-4">
            <span className="absolute inset-y-0 left-6 flex items-center pl-1">
              <svg
                className="w-5 h-5 text-gray-400"
                viewBox="0 0 24 24"
                fill="none"
              >
                <path
                  d="M21 21L15 15M17 10C17 13.866 13.866 17 10 17C6.13401 17 3 13.866 3 10C3 6.13401 6.13401 3 10 3C13.866 3 17 6.13401 17 10Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full py-2 pl-10 pr-10 text-black bg-white border rounded-md focus:border-blue-400 focus:ring focus:ring-blue-300 focus:outline-none"
              placeholder="Search"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-6 flex items-center pr-1 text-gray-400 hover:text-gray-600"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            )}
          </div>
        )}
        <nav className="mt-4">
          {filteredMenuItems.length === 0 && searchQuery ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm text-gray-500">No menu items found</p>
              <p className="text-xs text-gray-400 mt-1">Try a different search term</p>
            </div>
          ) : (
            filteredMenuItems.map((item, index) =>
              item.separator ? (
                <hr key={`sep-${index}`} className="my-6 border-gray-200" />
              ) : item.children ? (
                // =========================
                // DROPDOWN PARENT ITEM
                // =========================
                <div key={item.name + index}>
                  <a
                    onClick={() => toggleSubmenu(item.name)}
                    className={`w-full flex items-center px-4 py-2 mt-2 text-black rounded-md hover:bg-gray-100 transition-colors duration-300
            focus:outline-none focus:ring-0 focus-visible:outline-none cursor-pointer
          ${openSubmenus.includes(item.name) ? "bg-gray-100 font-semibold" : ""}`}
                  >
                    {item.name === "Notification" || item.name.toLowerCase() === "notification" ? (
                      <NotificationBell />
                    ) : (
                      <item.icon className="h-5 w-5 text-gray-600" />
                    )}

                    {isSidebarOpen && (
                      <>
                        <span className="mx-4 font-medium">{item.name}</span>

                        <svg
                          className={`w-4 h-4 ml-auto transition-transform ${openSubmenus.includes(item.name) ? "rotate-180" : ""
                            }`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </>
                    )}
                  </a>

                  {openSubmenus.includes(item.name) && isSidebarOpen && (
                    <div className="ml-10 mt-1 border-l border-gray-200 pl-3">
                      {item.children
                        .filter((child) =>
                          !searchQuery || child.name.toLowerCase().includes(searchQuery.toLowerCase())
                        )
                        .map((child, i) => (
                          <Link
                            key={i}
                            to={child.path}
                            className={`block px-3 py-2 text-sm rounded-md hover:bg-gray-100 transition
                        ${location.pathname === child.path ? "bg-gray-100 font-semibold" : ""}`}
                          >
                            {child.name}
                          </Link>
                        ))}
                    </div>
                  )}
                </div>
              ) : (
                // =========================
                // NORMAL ITEM
                // =========================
                <Link
                  to={item.path}
                  key={item.name + index}
                  className={`flex items-center px-4 py-2 mt-2 text-black rounded-md hover:bg-gray-100 transition-colors duration-300
                 ${activeItem === item.name ? "bg-gray-100 font-semibold" : ""}`}
                >
                  {item.name === "Notification" || item.name.toLowerCase() === "notification" ? (
                    <NotificationBell collapsed={!isSidebarOpen} />
                  ) : (
                    <span className="relative inline-flex">
                      <item.icon className="h-5 w-5 text-gray-600" />
                      {/* Collapsed sidebar: a dot when there is something new */}
                      {!isSidebarOpen && item.badge > 0 && (
                        <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />
                      )}
                    </span>
                  )}

                  {isSidebarOpen && (
                    <span className="mx-4 font-medium">{item.name}</span>
                  )}
                  {isSidebarOpen && item.badge > 0 && (
                    <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center">
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  )}
                </Link>
              )
            )
          )}
        </nav>
        {/* <nav className="mt-4">
          {menuItems.map((item, index) =>
            item.separator ? (
              <hr key={`sep-${index}`} className="my-6 border-gray-200" />
            ) : item.children ? (
              <div key={item.name + index}>
                <a
                  onClick={() => toggleDropdown(item.name)}
                  className={`w-full flex items-center px-4 py-2 mt-2 text-black rounded-md hover:bg-gray-100 transition-colors duration-300
                  focus:outline-none focus:ring-0 focus-visible:outline-none cursor-pointer
                ${openDropdown === item.name ? "bg-gray-100 font-semibold" : ""}`}
                >
                  {item.name === "Notification" ? (
                    <NotificationBell />
                  ) : (
                    <item.icon className="h-5 w-5 text-gray-600" />
                  )}

                  {isSidebarOpen && (
                    <>
                      <span className="mx-4 font-medium">{item.name}</span>

                      <svg
                        className={`w-4 h-4 ml-auto transition-transform ${openDropdown === item.name ? "rotate-180" : ""
                          }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </>
                  )}
                </a>

                {openDropdown === item.name && isSidebarOpen && (
                  <div className="ml-10 mt-1 border-l border-gray-200 pl-3">
                    {item.children.map((child, i) => (
                      <Link
                        key={i}
                        to={child.path}
                        className={`block px-3 py-2 text-sm rounded-md hover:bg-gray-100 transition
                  ${location.pathname === child.path ? "bg-gray-100 font-semibold" : ""}`}
                      >
                        {child.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <Link
                to={item.path}
                key={item.name + index}
                className={`flex items-center px-4 py-2 mt-2 text-black rounded-md hover:bg-gray-100 transition-colors duration-300
          ${activeItem === item.name ? "bg-gray-100 font-semibold" : ""}`}
              >
                <item.icon className="h-5 w-5 text-gray-600" />

                {isSidebarOpen && (
                  <span className="mx-4 font-medium">{item.name}</span>
                )}
              </Link>
            )
          )}
        </nav> */}
      </div>

      <div className="mt-auto relative" ref={dropdownRef}>
        <a
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className="flex items-center px-4 py-3 hover:bg-gray-100 rounded-md transition cursor-pointer"
        >
          <img
            className="object-cover rounded-full h-9 w-9"
            src={profilePhoto || "/assets/img/default_image.png"}
            alt="avatar"
          />
          {isSidebarOpen && (
            <>
              <span className="mx-2 font-medium text-black truncate">
                {user?.Fname} {user?.Mname} {user?.Lname}
              </span>
              <svg
                className={`w-4 h-4 ml-auto transition-transform ${isDropdownOpen ? "rotate-180" : ""
                  }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </>
          )}
        </a>

        {isDropdownOpen && isSidebarOpen && (
          <ul className="absolute bottom-full left-4 right-4 mb-2 bg-white border rounded-md shadow-md text-sm text-gray-700 z-50">
            <li>
              <a
                href="#"
                className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                onClick={handleLogout}
              >
                Logout
              </a>
            </li>
          </ul>
        )}
      </div>
    </div>
  );
};

export default Sidebar;
