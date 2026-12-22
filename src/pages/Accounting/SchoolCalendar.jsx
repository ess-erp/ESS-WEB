import SchoolCalendar from "../SRU/SchoolCalendar";

// Accounting: the same School Calendar as the SRU module
const AccountingSchoolCalendar = () => (
    <SchoolCalendar
        documentTitle="School Calendar | Accounting"
        showEnrollment
        breadcrumbItems={[
            { label: "Dashboard", href: "/accounting/dashboard" },
            { label: "School Calendar", href: "/accounting/school-calendar" },
        ]}
    />
);

export default AccountingSchoolCalendar;