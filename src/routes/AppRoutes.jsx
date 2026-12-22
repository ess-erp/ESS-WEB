import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from "react-router-dom";
import ProtectedRoutes from "./ProtectedRoutes";
import HomeDashboard from "../pages/SharedPages/HomeDashboard";
import MainLayout from "../layouts/MainLayout";
import { SidebarProvider } from "../context/SidebarContext";
import Login from "../pages/Auth/Login";
import AccessDenied from "../components/SharedComponents/AccessDenied";
import AdmissionDashboard from "../pages/Admission/Dashboard";
import Registration from "../pages/Index/Registration";
import AccountActivation from "../components/RegistrationComponents/AccountActivation";
import EmployeeOnlineApplication from "../pages/EmployeeOnlineApplication/OnlineApplication";
import EmployeeCongratsLetter from "../pages/EmployeeOnlineApplication/CongratsLetter";
import StudentOnlineApplication from "../pages/Admission/StudentOnlineApplication";
import StudentOnlineAppForm from "../pages/Admission/StudentOnlineAppForm";
import AdmissionTemplatesForm from "../pages/Admission/TemplatesForm";
import CfwDashboard from "../pages/CFW/Dashboard";
import CfwStudentOnlineApplication from "../pages/CFW/StudentOnlineApplication";
import CfwStudentOnlineAppForm from "../pages/CFW/StudentOnlineAppForm";
import CfwExamRoomTemplate from "../pages/CFW/ExamRoomTemplates";
import CfwTemplates from "../pages/CFW/Templates";
import StudentHoldClearance from "../pages/CFW/StudentHoldClearance";
import AcademicStudentHoldClearance from "../pages/AcademicStaff/StudentHoldClearance";
import AcademicSectionEntry from "../pages/AcademicStaff/SectionEntry";
import CashierDashboard from "../pages/Cashier/Dashboard";
//import CashierStudentOnlineApplication from "../pages/Cashier/StudentOnlineApplication";
import CashierPayment from "../pages/Cashier/CashierPayment";
import CashierTransactionHistory from "../pages/Cashier/TransactionHistory";
import SruDashboard from "../pages/SRU/Dashboard";
import SruOnlineApplication from "../pages/SRU/StudentOnlineApplication";
import StudentMasterFile from "../pages/SRU/StudentMasterFile";
import SectionAndHouseEntry from "../pages/SRU/SectionAndHouseEntry";
import SruSchoolCalendar from "../pages/SRU/SchoolCalendar";
import AccountingSchoolCalendar from "../pages/Accounting/SchoolCalendar";
import SruArcMasterList from "../pages/SRU/ArcMasterList";
import SruGradeReportTemplate from "../pages/SRU/GradeReportTemplate";
import SruSummarySheet from "../pages/SRU/SummarySheet";
import SruHonorListReport from "../pages/SRU/HonorListReport";
import SruArcReleasing from "../pages/SRU/ArcReleasing";
import ParentReportCard from "../pages/ParentPortal/ReportCard";
import AcademicDashboard from "../pages/AcademicStaff/Dashboard";
import AcadFacultyLoadEntry from "../pages/AcademicStaff/FacultyLoadEntry";
import AcadSubjectLoadEntry from "../pages/AcademicStaff/SubjectLoadEntry";
import AcadSubjectScheduleLoadEntry from "../pages/AcademicStaff/SubjectScheduleLoadEntry";
import AcademicAdviserNonAdviser from "../pages/AcademicStaff/AssignAdviserNonAdviser";
import AcademicCurriculumEntry from "../pages/AcademicStaff/CurriculumEntry";
import HrDashboard from "../pages/HumanResources/Dashboard";
import HrOnlineApplication from "../pages/HumanResources/EmployeeOnlineApp";
import HrEmployeeAppForm from "../pages/HumanResources/EmployeeAppForm";
import HrEmployeeHiringProcess from "../pages/HumanResources/EmployeeHiringProcess";
import HrTemplates from "../pages/HumanResources/Templates";
import HrEmployeeInitialInterview from "../pages/HumanResources/EmployeeInitialInterview";
import HrDtrManagement from "../pages/HumanResources/DtrManagement";
import HrLeaveFiling from "../pages/HumanResources/LeaveFiling";
import HrEmployeeList from "../pages/HumanResources/EmployeeList";
import HrEmployeeCreate from "../pages/HumanResources/EmployeeCreate";
import HrDeductionsManagement from "../pages/HumanResources/DeductionsManagement";
import HrFacultyLoadEntryPrototype from "../pages/HumanResources/FacultyLoadEntryPrototype";
import PayrollProcessing from "../pages/HumanResources/PayrollProcessing";
import PayrollSetup from "../pages/HumanResources/PayrollSetup";
import HrPayrollApproval from "../pages/HumanResources/PayrollApproval";
import EmployeePayrollList from "../pages/HumanResources/EmployeePayrollList";
import EmployeeDataManagement from "../components/HrComponents/EmployeeDataManagementComponent";
import ParentDashboard from "../pages/ParentPortal/Dashboard";
import ParentEnrollStudent from "../pages/ParentPortal/EnrollStudent";
import SacDashboard from "../pages/Sac/Dashboard";
import SacOnlineApplication from "../pages/Sac/EmployeeOnlineApp";
import SacEmployeeinitialInterview from "../pages/Sac/EmployeeInitialInterview";
import ApDashboard from "../pages/AssistantPrincipal/Dashboard";
import ApOnlineApplication from "../pages/AssistantPrincipal/EmployeeOnlineApp";
import ApEmployeeInitialInterview from "../pages/AssistantPrincipal/EmployeeInitialInterview";
import PrincipalDashboard from "../pages/Principal/Dashboard";
import PrincipalOnlineApplication from "../pages/Principal/EmployeeOnlineApp";
import PrincipalEmployeeInitialInterview from "../pages/Principal/EmployeeInitialInterview";
import ListOfStudent from "../pages/ParentPortal/ListOfStudent";
import StudentAppComponent from "../components/ParentPortalComponents/StudentAppComponent";
import TeacherDashboard from "../pages/Teacher/Dashboard";
import TeacherListOfSection from "../pages/Teacher/ListOfSection";
import TeacherEncodingOfGradeClub from "../pages/Teacher/EncodingOfGradeClub";
import StudentDashboard from "../pages/Student/Dashboard";
import Notification from "../pages/SharedPages/Notification";
import Profile from "../pages/SharedPages/Profile";
import Ticketing from "../pages/SharedPages/Ticketing";
import TimeAndAttendance from "../pages/SharedPages/TimeAndAttendance";
import PayrollAndCompensation from "../pages/SharedPages/PayrollAndCompensation";
import DepartmentHeadApplicantRating from "../pages/SharedPages/DepartmentHeadApplicantRating";
import DepartmentHeadLeaveApproval from "../pages/SharedPages/DepartmentHeadLeaveApproval";
import StudentClassSchedule from "../pages/Student/ClassSchedule";
import StudentReportCard from "../pages/Student/ReportCard";
import ParentOnlinePayment from "../pages/ParentPortal/OnlinePayment";
// Requisition approval flow
import SacRequisitionApproval from "../pages/Sac/RequisitionApproval";
import PrincipalRequisitionApproval from "../pages/Principal/RequisitionApproval";
import PurchasingRfValidation from "../pages/Purchasing/RfValidation";
import PurchasingRfApproval from "../pages/Purchasing/RfApproval";
import FinanceHeadDashboard from "../pages/Finance/FinanceHeadDashboard";
import FinanceHeadRequisitionApproval from "../pages/Finance/RequisitionApproval";
import FinanceHeadRfValidation from "../pages/Finance/RfValidation";
import FinanceHeadPoApproval from "../pages/Finance/PoApproval";
import FinanceHeadMmrApproval from "../pages/Finance/MmrApproval";
import TeacherRequestForm from "../pages/Teacher/RequestForm";
import TeacherPreSection from "../pages/Teacher/PreSection";
import TeacherSummarySheet from "../pages/Teacher/SummarySheet";
import SruPreSection from "../pages/SRU/PreSection";
import SruStudentRfid from "../pages/SRU/StudentRfid";
import SruGenerateStudentId from "../pages/SRU/GenerateStudentId";
import SruGradeEncoding from "../pages/SRU/GradeEncoding";
import ClinicQueue from "../pages/Clinic/ClinicQueue";
import ClinicDocuments from "../pages/Clinic/ClinicDocuments";
import ClinicInventory from "../pages/Clinic/ClinicInventory";
import LibraryCirculation from "../pages/Library/LibraryCirculation";
import LibraryBooks from "../pages/Library/LibraryBooks";
import LibraryCatalog from "../pages/SharedPages/LibraryCatalog";
import ParentList from "../pages/SharedPages/ParentList";
import Chat from "../pages/SharedPages/Chat";
import SuperAdminSchoolCalendarActivity from "../pages/SuperAdmin/SchoolCalendarActivity";
import SuperAdminUserRoleManagement from "../pages/SuperAdmin/UserRoleManagement";
import { ROLE_IDS } from "../utils/roleUtils";
import GlobalToastHandler from "../GlobalFunction/GlobalToastHandler";
import CurriculumEntry from "../pages/AcademicStaff/CurriculumEntry";
import AccountingDashboard from "../pages/Accounting/Dashboard";
import AccountingChartOfAccounts from "../pages/Accounting/ChartOfAccounts";
import AccountingAddCoaTransaction from "../pages/Accounting/AddCoaTransaction";
import AccountingJournalEntry from "../pages/Accounting/JournalEntry";
import AccountingSiSeries from "../pages/Accounting/SiSeries";
import AccountingFeeAssessment from "../pages/Accounting/FeeAssessment";
import AccountingStudentLedger from "../pages/Accounting/StudentLedger";
import AccountingFinancialReports from "../pages/Accounting/FinancialReports";
import AccountingGeneralLedger from "../pages/Accounting/GeneralLedger";
import AccountingPayrollProcessApproval from "../pages/Accounting/PayrollProcessApproval";
import AccountingCashBankManagement from "../pages/Accounting/CashBankManagement";
import AccountingAccountsPayable from "../pages/Accounting/AccountsPayable";
import PurchasingDashboard from "../pages/Purchasing/Dashboard";
import PurchasingInventoryManagement from "../pages/Purchasing/InventoryManagement";
import PurchasingRequestForm from "../pages/Purchasing/RequestForm";
import PurchasingPurchaseOrder from "../pages/Purchasing/PurchaseOrder";
import PurchasingSupplier from "../pages/Purchasing/Supplier";
import PurchasingRfNumberSeries from "../pages/Purchasing/RfNumberSeries";
import PurchasingMmrNumberSeries from "../pages/Purchasing/MmrNumberSeries";
import PurchasingMmr from "../pages/Purchasing/Mmr";
import FinanceDashboard from "../pages/Finance/Dashboard";
import FinancePayrollBatches from "../pages/Finance/PayrollBatches";
import SuperAdminDashboard from "../pages/SuperAdmin/Dashboard";
import SuperAdminUserMaintenance from "../pages/SuperAdmin/UserMaintenance";
import SuperAdminPasswordReset from "../pages/SuperAdmin/AdminPasswordReset";
import SuperAdminLoginLogs from "../pages/SuperAdmin/UserLoginLogs";




const AuthenticatedLayout = () => {
  return (
    <>
      <GlobalToastHandler /> {/* Live toasts will only activate for children inside this group */}
      <MainLayout>
        <Outlet />             {/* This renders the actual matched page component */}
      </MainLayout>
    </>
  );
};


const AppRoutes = () => (
  <Router>
    <SidebarProvider>
      <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/registration" element={<Registration />} />
      <Route path="accountactivation" element={<AccountActivation />} />
      <Route path="/accessdenied" element={<AccessDenied />} />
      <Route path="/employeeonlineapplication" element={<EmployeeOnlineApplication />} />
      <Route path="/employeecongratulationletter" element={<EmployeeCongratsLetter />} />

      <Route element={<AuthenticatedLayout />}>
        {/* ✅ Admissions modules */}
        <Route
          path="/admission/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[1]}>
              <AdmissionDashboard />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/admission/onlineapplication"
          element={
            <ProtectedRoutes allowedRoles={[1,20]}>
              <StudentOnlineApplication />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/admission/studentappform"
          element={
            <ProtectedRoutes allowedRoles={[1,20]}>
              <StudentOnlineAppForm />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/admission/templatesform"
          element={
            <ProtectedRoutes allowedRoles={[1]}>
              <AdmissionTemplatesForm />
            </ProtectedRoutes>
          }
        />
        {/* End of admission modules */}

        {/* ✅ CFW modules */}
        <Route
          path="/cfw/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[2]}>
              <CfwDashboard />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/cfw/onlineapplication"
          element={
            <ProtectedRoutes allowedRoles={[2]}>
              <CfwStudentOnlineApplication />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/cfw/studentappform"
          element={
            <ProtectedRoutes allowedRoles={[2]}>
              <CfwStudentOnlineAppForm />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/cfw/examroomtemplates"
          element={
            <ProtectedRoutes allowedRoles={[2]}>
              <CfwExamRoomTemplate />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/cfw/templates"
          element={
            <ProtectedRoutes allowedRoles={[2]}>
              <CfwTemplates />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/cfw/studentholdclearance"
          element={
            <ProtectedRoutes allowedRoles={[2]}>
              <StudentHoldClearance />
            </ProtectedRoutes>
          }
        />
        {/* End of CFW Modules */}


        {/* Cashier modules */}

        <Route
          path="/cashier/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[3, 20]}>
              <CashierDashboard />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/cashier/cashierpayment"
          element={
            <ProtectedRoutes allowedRoles={[3, 20]}>
              <CashierPayment />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/cashier/transactionhistory"
          element={
            <ProtectedRoutes allowedRoles={[3, 20]}>
              <CashierTransactionHistory />
            </ProtectedRoutes>
          }
        />

        {/* End of Cashier modules */}


        {/* SRU Modules */}
        <Route
          path="/sru/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[5, 20]}>
              <SruDashboard />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/sru/studentlist"
          element={
            <ProtectedRoutes allowedRoles={[5, 20]}>
              <SruOnlineApplication />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/sru/StudentMasterFile"
          element={
            <ProtectedRoutes allowedRoles={[5, 20]}>
              <StudentMasterFile />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/sru/sectionandhouseentry"
          element={
            <ProtectedRoutes allowedRoles={[5, 20]}>
              <SectionAndHouseEntry />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/sru/schoolcalendar"
          element={
            <ProtectedRoutes allowedRoles={[5, 20]}>
              <SruSchoolCalendar />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/sru/arcmasterlist"
          element={
            <ProtectedRoutes allowedRoles={[5, 20]}>
              <SruArcMasterList />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/sru/gradereporttemplate"
          element={
            <ProtectedRoutes allowedRoles={[5, 20]}>
              <SruGradeReportTemplate />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/sru/summarysheet"
          element={
            <ProtectedRoutes allowedRoles={[5, 20]}>
              <SruSummarySheet />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/sru/honorlistreport"
          element={
            <ProtectedRoutes allowedRoles={[5, 20]}>
              <SruHonorListReport />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/sru/arc-releasing"
          element={
            <ProtectedRoutes allowedRoles={[5, 22, 20]}>
              <SruArcReleasing />
            </ProtectedRoutes>
          }
        />
        {/* End of Sru modules */}

        {/* start of academic modules */}
        <Route
          path="/academic/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[6, 20]}>
              <AcademicDashboard />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/academic/facultyloadentry"
          element={
            <ProtectedRoutes allowedRoles={[6, 20]}>
              <AcadFacultyLoadEntry />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/academic/subjectloadentry"
          element={
            <ProtectedRoutes allowedRoles={[6, 20]}>
              <AcadSubjectLoadEntry />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/academic/subjectscheduleloadentry"
          element={
            <ProtectedRoutes allowedRoles={[6, 20]}>
              <AcadSubjectScheduleLoadEntry />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/academic/assignadvisernonadviser"
          element={
            <ProtectedRoutes allowedRoles={[6, 20]}>
              <AcademicAdviserNonAdviser />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/academic/curriculumentry"
          element={
            <ProtectedRoutes allowedRoles={[6, 20]}>
              <AcademicCurriculumEntry />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/academic/studentholdclearance"
          element={
            <ProtectedRoutes allowedRoles={[6, 20]}>
              <AcademicStudentHoldClearance />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/academic/sectionentry"
          element={
            <ProtectedRoutes allowedRoles={[6, 20]}>
              <AcademicSectionEntry />
            </ProtectedRoutes>
          }
        />
        {/* end of academics modules */}

        {/* start of hr modules */}

        <Route
          path="/hrd/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[7, 8, 9, 10, 20]}>
              <HrDashboard />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/hrd/onlineapplication"
          element={
            <ProtectedRoutes allowedRoles={[7, 10, 20]}>
              <HrOnlineApplication />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/employeeappform"
          element={
            <ProtectedRoutes allowedRoles={[7, 10, 20]}>
              <HrEmployeeAppForm />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/employeehiringprocess"
          element={
            <ProtectedRoutes allowedRoles={[7, 10, 20]}>
              <HrEmployeeHiringProcess />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/templates"
          element={
            <ProtectedRoutes allowedRoles={[7, 8, 9, 10, 20]}>
              <HrTemplates />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/payroll-setup"
          element={
            <ProtectedRoutes allowedRoles={[7, 8, 9, 10, 20]}>
              <PayrollSetup />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/payroll-processing"
          element={
            <ProtectedRoutes allowedRoles={[7, 8, 9, 10, 20]}>
              <PayrollProcessing />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/faculty-load-entry-prototype"
          element={
            <ProtectedRoutes allowedRoles={[7, 8, 9, 10, 20]}>
              <HrFacultyLoadEntryPrototype />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/employee-payroll"
          element={
            <ProtectedRoutes allowedRoles={[7, 8, 9, 10, 20]}>
              <EmployeePayrollList />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/employeeinitialinterview"
          element={
            <ProtectedRoutes allowedRoles={[10, 20]}>
              <HrEmployeeInitialInterview />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/dtr-management"
          element={
            <ProtectedRoutes allowedRoles={[7, 8, 9, 10, 20]}>
              <HrDtrManagement />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/leave-filing"
          element={
            <ProtectedRoutes allowedRoles={[7, 8, 9, 10, 20]}>
              <HrLeaveFiling />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/employee-list"
          element={
            <ProtectedRoutes allowedRoles={[7, 8, 9, 10, 20]}>
              <HrEmployeeList />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/employee/create"
          element={
            <ProtectedRoutes allowedRoles={[7, 8, 9, 10, 20]}>
              <HrEmployeeCreate />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/employeedatamanagement/:employeeId"
          element={
            <ProtectedRoutes allowedRoles={[7, 8, 9, 10, 20]}>
              <EmployeeDataManagement />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/employeeappform/:employeeId"
          element={
            <ProtectedRoutes allowedRoles={[7, 10, 20]}>
              <HrEmployeeAppForm />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/deductions"
          element={
            <ProtectedRoutes allowedRoles={[7, 10, 20]}>
              <HrDeductionsManagement />
            </ProtectedRoutes>
          }
        />
        {/* end of hr modules */}

        {/* start of sac modules */}

        <Route
          path="/sac/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[11, 20]}>
              <SacDashboard />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/sac/onlineapplication"
          element={
            <ProtectedRoutes allowedRoles={[11, 20]}>
              <SacOnlineApplication />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/sac/employeeinitialinterview"
          element={
            <ProtectedRoutes allowedRoles={[11, 20]}>
              <SacEmployeeinitialInterview />
            </ProtectedRoutes>
          }
        />

        {/* end of sac modules */}

        {/* start of ap modules */}
        <Route
          path="/ap/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[12, 20]}>
              <ApDashboard />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/ap/onlineapplication"
          element={
            <ProtectedRoutes allowedRoles={[12, 20]}>
              <ApOnlineApplication />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/ap/employeeinitialinterview"
          element={
            <ProtectedRoutes allowedRoles={[12, 20]}>
              <ApEmployeeInitialInterview />
            </ProtectedRoutes>
          }
        />
        {/* end of ap modules */}

        {/* start of principal modules */}
        <Route
          path="/principal/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[13, 20]}>
              <PrincipalDashboard />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/principal/onlineapplication"
          element={
            <ProtectedRoutes allowedRoles={[13, 20]}>
              <PrincipalOnlineApplication />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/principal/employeeinitialinterview"
          element={
            <ProtectedRoutes allowedRoles={[13, 20]}>
              <PrincipalEmployeeInitialInterview />
            </ProtectedRoutes>
          }
        />
        {/* end of principal modules */}

        {/* Start of Parent Portal */}
        <Route
          path="/parent/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[17, 20]}>
              <ParentDashboard />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/parent/enrollstudent"
          element={
            <ProtectedRoutes allowedRoles={[17, 20]}>
              <ParentEnrollStudent />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/parent/listofstudent"
          element={
            <ProtectedRoutes allowedRoles={[17, 20]}>
              <ListOfStudent />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/parent/pendingliststudentform"
          element={
            <ProtectedRoutes allowedRoles={[17, 20]}>
              <StudentAppComponent />
            </ProtectedRoutes>
          }
        />

        {/* End of Parent portal  */}


        {/* start of teacher modules */}
        <Route
          path="/teacher/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[14, 15, 20]}>
              <TeacherDashboard />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/teacher/listofsection"
          element={
            <ProtectedRoutes allowedRoles={[14, 15, 20]}>
              <TeacherListOfSection />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/teacher/encodingofgradeorclub"
          element={
            <ProtectedRoutes allowedRoles={[14, 15, 20]}>
              <TeacherEncodingOfGradeClub />
            </ProtectedRoutes>
          }
        />

        {/* end of teacher modules */}

        {/* student dashboard */}
        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[16, 20]}>
              <StudentDashboard />
            </ProtectedRoutes>
          }
        />

        {/*  */}


        {/* start of accounting module */}

         <Route
          path="/accounting/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[18, 20,21]}>
              <AccountingDashboard />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/accounting/chartofaccounts"
          element={
            <ProtectedRoutes allowedRoles={[18, 20, 21]}>
              <AccountingChartOfAccounts />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/accounting/addcoatransaction"
          element={
            <ProtectedRoutes allowedRoles={[18, 20, 21]}>
              <AccountingAddCoaTransaction />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/accounting/journalentry"
          element={
            <ProtectedRoutes allowedRoles={[18, 20, 21]}>
              <AccountingJournalEntry />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/accounting/siseries"
          element={
            <ProtectedRoutes allowedRoles={[18, 20, 21]}>
              <AccountingSiSeries />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/accounting/fee-assessment"
          element={
            <ProtectedRoutes allowedRoles={[18, 20, 21]}>
              <AccountingFeeAssessment />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/accounting/student-ledger"
          element={
            <ProtectedRoutes allowedRoles={[18, 20, 21]}>
              <AccountingStudentLedger />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/accounting/financial-reports"
          element={
            <ProtectedRoutes allowedRoles={[18, 20, 21]}>
              <AccountingFinancialReports />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/accounting/general-ledger"
          element={
            <ProtectedRoutes allowedRoles={[18, 20, 21]}>
              <AccountingGeneralLedger />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/accounting/cash-bank"
          element={
            <ProtectedRoutes allowedRoles={[18, 20, 21]}>
              <AccountingCashBankManagement />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/accounting/accounts-payable"
          element={
            <ProtectedRoutes allowedRoles={[18, 20, 21]}>
              <AccountingAccountsPayable />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/accounting/payroll-process-approval"
          element={
            <ProtectedRoutes allowedRoles={[18, 20, 21]}>
              <AccountingPayrollProcessApproval />
            </ProtectedRoutes>
          }
        />

        {/* end of accounting module */}

        {/* start of purchasing module */}

        <Route
          path="/purchasing/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[19, ROLE_IDS.PURCHASING_HEAD, 20]}>
              <PurchasingDashboard />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/purchasing/inventory"
          element={
            <ProtectedRoutes allowedRoles={[19, ROLE_IDS.PURCHASING_HEAD, 20]}>
              <PurchasingInventoryManagement />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/purchasing/requestform"
          element={
            <ProtectedRoutes allowedRoles={[19, ROLE_IDS.PURCHASING_HEAD, 20]}>
              <PurchasingRequestForm />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/purchasing/purchaseorder"
          element={
            <ProtectedRoutes allowedRoles={[19, ROLE_IDS.PURCHASING_HEAD, 20]}>
              <PurchasingPurchaseOrder />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/purchasing/supplier"
          element={
            <ProtectedRoutes allowedRoles={[19, ROLE_IDS.PURCHASING_HEAD, 20]}>
              <PurchasingSupplier />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/purchasing/rf-number-series"
          element={
            <ProtectedRoutes allowedRoles={[19, ROLE_IDS.PURCHASING_HEAD, 20]}>
              <PurchasingRfNumberSeries />
            </ProtectedRoutes>
          }
        />


        <Route
          path="/purchasing/mmr-number-series"
          element={
            <ProtectedRoutes allowedRoles={[19, ROLE_IDS.PURCHASING_HEAD, 20]}>
              <PurchasingMmrNumberSeries />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/purchasing/mmr"
          element={
            <ProtectedRoutes allowedRoles={[19, ROLE_IDS.PURCHASING_HEAD, 20]}>
              <PurchasingMmr />
            </ProtectedRoutes>
          }
        />
        {/* end of purchasing module */}

        {/* start of finance module */}
        <Route
          path="/finance/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[4, 20]}>
              <FinanceDashboard />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/hrd/payroll-approval"
          element={
            <ProtectedRoutes allowedRoles={[10, 20]}>
              <HrPayrollApproval />
            </ProtectedRoutes>
          }
        />
        {/* Enrollment window only (School Calendar "Enrollment" activity): Finance and Finance Head */}
        <Route
          path="/finance/enrollment-window"
          element={
            <ProtectedRoutes allowedRoles={[4, 20]}>
              <SruSchoolCalendar enrollmentOnly documentTitle="Enrollment Window | Finance"
                breadcrumbItems={[{ label: "Dashboard", href: "/finance/dashboard" }, { label: "Enrollment Window", href: "/finance/enrollment-window" }]} />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/finance-head/enrollment-window"
          element={
            <ProtectedRoutes allowedRoles={[ROLE_IDS.FINANCE_HEAD, 20]}>
              <SruSchoolCalendar enrollmentOnly documentTitle="Enrollment Window | Finance Head"
                breadcrumbItems={[{ label: "Dashboard", href: "/finance-head/dashboard" }, { label: "Enrollment Window", href: "/finance-head/enrollment-window" }]} />
            </ProtectedRoutes>
          }
        />        <Route
          path="/accounting/school-calendar"
          element={
            <ProtectedRoutes allowedRoles={[18, 20, 21]}>
              <AccountingSchoolCalendar />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/finance/payroll-batches"
          element={
            <ProtectedRoutes allowedRoles={[4, 20]}>
              <FinancePayrollBatches />
            </ProtectedRoutes>
          }
        />
        {/* end of finance module */}

        {/* start of super admin module */}
        <Route
          path="/super-admin/dashboard"
          element={
            <ProtectedRoutes allowedRoles={[20]}>
              <SuperAdminDashboard />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/super-admin/user-maintenance"
          element={
            <ProtectedRoutes allowedRoles={[20]}>
              <SuperAdminUserMaintenance />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/super-admin/password-reset"
          element={
            <ProtectedRoutes allowedRoles={[20]}>
              <SuperAdminPasswordReset />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/super-admin/login-logs"
          element={
            <ProtectedRoutes allowedRoles={[20]}>
              <SuperAdminLoginLogs />
            </ProtectedRoutes>
          }
        />
        {/* end of super admin module */}

        {/* shared components */}


        <Route
          path="/notification"
          element={
            <ProtectedRoutes allowedRoles={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, ROLE_IDS.PURCHASING_HEAD, ROLE_IDS.FINANCE_HEAD, ROLE_IDS.TSG_OFFICER]}>
              <Notification />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/home"
          element={
            // Any logged-in account: announcements; the landing page of accounts with no role
            <ProtectedRoutes>
              <HomeDashboard />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/ticketing"
          element={
            <ProtectedRoutes allowedRoles={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, ROLE_IDS.PURCHASING_HEAD, ROLE_IDS.FINANCE_HEAD, ROLE_IDS.TSG_OFFICER]}>
              <Ticketing />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoutes allowedRoles={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, ROLE_IDS.PURCHASING_HEAD, ROLE_IDS.FINANCE_HEAD, ROLE_IDS.TSG_OFFICER]} allowNoRole>
              <Profile />
            </ProtectedRoutes>
          }
        />

        {/* Requisition approval flow. The API checks the step's role again on every action. */}
        <Route path="/sac/requisition-approval" element={<ProtectedRoutes allowedRoles={[11, 20]}><SacRequisitionApproval /></ProtectedRoutes>} />
        <Route path="/principal/requisition-approval" element={<ProtectedRoutes allowedRoles={[13, 20]}><PrincipalRequisitionApproval /></ProtectedRoutes>} />
        <Route path="/purchasing/rf-validation" element={<ProtectedRoutes allowedRoles={[19, ROLE_IDS.PURCHASING_HEAD, 20]}><PurchasingRfValidation /></ProtectedRoutes>} />
        <Route path="/purchasing/rf-approval" element={<ProtectedRoutes allowedRoles={[ROLE_IDS.PURCHASING_HEAD, 20]}><PurchasingRfApproval /></ProtectedRoutes>} />
        <Route path="/finance-head/dashboard" element={<ProtectedRoutes allowedRoles={[ROLE_IDS.FINANCE_HEAD, 20]}><FinanceHeadDashboard /></ProtectedRoutes>} />
        <Route path="/finance-head/requisition-approval" element={<ProtectedRoutes allowedRoles={[ROLE_IDS.FINANCE_HEAD, 20]}><FinanceHeadRequisitionApproval /></ProtectedRoutes>} />
        <Route path="/finance-head/rf-validation" element={<ProtectedRoutes allowedRoles={[ROLE_IDS.FINANCE_HEAD, 20]}><FinanceHeadRfValidation /></ProtectedRoutes>} />
        <Route path="/finance-head/po-approval" element={<ProtectedRoutes allowedRoles={[ROLE_IDS.FINANCE_HEAD, 20]}><FinanceHeadPoApproval /></ProtectedRoutes>} />
        <Route path="/finance-head/mmr-approval" element={<ProtectedRoutes allowedRoles={[ROLE_IDS.FINANCE_HEAD, 20]}><FinanceHeadMmrApproval /></ProtectedRoutes>} />
        <Route path="/finance-head/check-vouchers" element={<ProtectedRoutes allowedRoles={[ROLE_IDS.FINANCE_HEAD, 20]}><AccountingAccountsPayable mode="finance" /></ProtectedRoutes>} />
        <Route path="/teacher/request-form" element={<ProtectedRoutes allowedRoles={[14, 15, 20]}><TeacherRequestForm /></ProtectedRoutes>} />
        <Route path="/teacher/pre-section" element={<ProtectedRoutes allowedRoles={[14, 20]}><TeacherPreSection /></ProtectedRoutes>} />
        <Route path="/teacher/summary-sheet" element={<ProtectedRoutes allowedRoles={[14, 20]}><TeacherSummarySheet /></ProtectedRoutes>} />
        <Route path="/sru/pre-section" element={<ProtectedRoutes allowedRoles={[5, 22, 20]}><SruPreSection /></ProtectedRoutes>} />
        <Route path="/sru/student-rfid" element={<ProtectedRoutes allowedRoles={[5, 22, 20]}><SruStudentRfid /></ProtectedRoutes>} />
        <Route path="/sru/generate-student-id" element={<ProtectedRoutes allowedRoles={[5, 22, 20]}><SruGenerateStudentId /></ProtectedRoutes>} />
        <Route path="/sru/grade-encoding" element={<ProtectedRoutes allowedRoles={[5, 22, 20]}><SruGradeEncoding /></ProtectedRoutes>} />
        {/* School Clinic: Clinic role (26) and Super Admin only. The API enforces the same on every endpoint. */}
        <Route path="/clinic/queue" element={<ProtectedRoutes allowedRoles={[ROLE_IDS.CLINIC, 20]}><ClinicQueue /></ProtectedRoutes>} />
        <Route path="/clinic/documents" element={<ProtectedRoutes allowedRoles={[ROLE_IDS.CLINIC, 20]}><ClinicDocuments /></ProtectedRoutes>} />
        <Route path="/clinic/inventory" element={<ProtectedRoutes allowedRoles={[ROLE_IDS.CLINIC, 20]}><ClinicInventory /></ProtectedRoutes>} />
        {/* School Library: Librarian (27) and Super Admin. The API enforces the same on every endpoint. */}
        <Route path="/library/circulation" element={<ProtectedRoutes allowedRoles={[ROLE_IDS.LIBRARIAN, 20]}><LibraryCirculation /></ProtectedRoutes>} />
        <Route path="/library/books" element={<ProtectedRoutes allowedRoles={[ROLE_IDS.LIBRARIAN, 20]}><LibraryBooks /></ProtectedRoutes>} />
        {/* Read-only library catalog: students (the librarian and Super Admin can open it too) */}
        <Route path="/library-catalog" element={<ProtectedRoutes allowedRoles={[16, ROLE_IDS.LIBRARIAN, 20]}><LibraryCatalog /></ProtectedRoutes>} />
        {/* Chat: every signed-in account (the API checks that the user is a participant of each conversation) */}
        <Route path="/chat" element={<ProtectedRoutes allowedRoles={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, ROLE_IDS.PURCHASING_HEAD, ROLE_IDS.FINANCE_HEAD, ROLE_IDS.TSG_OFFICER, ROLE_IDS.CLINIC, ROLE_IDS.LIBRARIAN]} allowNoRole><Chat /></ProtectedRoutes>} />
        {/* Parent List: Admission Staff 1, SRU Staff 5, SRU Head 22, Clinic Nurse, Super Admin 20 */}
        <Route path="/parent-list" element={<ProtectedRoutes allowedRoles={[1, 5, 22, ROLE_IDS.CLINIC, 20]}><ParentList /></ProtectedRoutes>} />
        {/* Super Admin: create School Calendar activities (the API allows only super-admin) */}
        <Route path="/super-admin/school-calendar-activities" element={<ProtectedRoutes allowedRoles={[20]}><SuperAdminSchoolCalendarActivity /></ProtectedRoutes>} />
        <Route path="/super-admin/user-roles" element={<ProtectedRoutes allowedRoles={[20]}><SuperAdminUserRoleManagement /></ProtectedRoutes>} />

        {/* Department Head leave approval (any employee account; the API checks HrDepTempChildTable.DepartmentHeadId) */}
        <Route path="/department-head/leave-approval" element={<ProtectedRoutes allowedRoles={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 18, 19, 20, 21, ROLE_IDS.PURCHASING_HEAD, ROLE_IDS.FINANCE_HEAD]}><DepartmentHeadLeaveApproval /></ProtectedRoutes>} />
        {/* Student portal */}
        <Route path="/student/class-schedule" element={<ProtectedRoutes allowedRoles={[16, 20]}><StudentClassSchedule /></ProtectedRoutes>} />
        <Route path="/student/report-card" element={<ProtectedRoutes allowedRoles={[16, 20]}><StudentReportCard /></ProtectedRoutes>} />
        <Route path="/parent/report-card" element={<ProtectedRoutes allowedRoles={[17, 20]}><ParentReportCard /></ProtectedRoutes>} />
        {/* Parent portal online payment (cart) */}
        <Route path="/parent/onlinepayment" element={<ProtectedRoutes allowedRoles={[17, 20]}><ParentOnlinePayment /></ProtectedRoutes>} />

        {/* Department Head applicant rating (any employee account; the API checks HrDepTempChildTable.DepartmentHeadId) */}
        <Route
          path="/department-head/applicant-rating"
          element={
            <ProtectedRoutes allowedRoles={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 18, 19, 20, 21, ROLE_IDS.PURCHASING_HEAD, ROLE_IDS.FINANCE_HEAD]}>
              <DepartmentHeadApplicantRating />
            </ProtectedRoutes>
          }
        />

        {/* Employee Portal Routes */}
        <Route
          path="/employee/time-attendance"
          element={
            <ProtectedRoutes allowedRoles={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, ROLE_IDS.PURCHASING_HEAD, ROLE_IDS.FINANCE_HEAD, ROLE_IDS.TSG_OFFICER]} allowNoRole>
              <TimeAndAttendance />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/employee/payroll"
          element={
            <ProtectedRoutes allowedRoles={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, ROLE_IDS.PURCHASING_HEAD, ROLE_IDS.FINANCE_HEAD, ROLE_IDS.TSG_OFFICER]} allowNoRole>
              <PayrollAndCompensation />
            </ProtectedRoutes>
          }
        />

      </Route>

      {/* end of shared components */}

      {/* Catch-all route → Redirect to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </SidebarProvider>
  </Router>
);

export default AppRoutes;