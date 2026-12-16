import PayrollBatches from "../Finance/PayrollBatches";

// HR Head: approves or rejects the payroll process requests saved by HR (same requests the Finance module sees)
const PayrollApproval = () => (
    <PayrollBatches
        pageTitle="Payroll Approval"
        documentTitle="Payroll Approval - Human Resources"
        breadcrumbItems={[
            { label: "Human Resources", href: "/hrd/payroll-processing" },
            { label: "Payroll Approval", href: "/hrd/payroll-approval" },
        ]}
        approverLabel="HR Head"
    />
);

export default PayrollApproval;