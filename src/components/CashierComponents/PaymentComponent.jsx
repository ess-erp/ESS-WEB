import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Printer, Trash2, Receipt, Plus, ChevronDown, ChevronUp, DollarSign, Lock, LogOut } from "lucide-react";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import {
    fetchTransactionTypeData,
    fetchStudentAppData,
    fetchEnrolledStudentsData,
    fetchOrNumberData,
    fetchGetRealtimeDailyBalanceData,
    fetchGetDailyBalanceData,
    fetchInsertDailyBalanceData,
    fetchPrintReceiptData,
    fetchInsertSubmitPaymentData,
    fetchStudentAppAssessmentData,
    fetchGetCashierMiscBreakdownData,
    fetchCashierPendingTransactionData,
    fetchCashierAssessmentDue,
    fetchCashierTuitionInstallments,
} from "../../states/CashierState/Action";
import SearchBoxAppNo from "../ButtonsComponents/SearchBoxAppNo";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import { fetchBankAccounts } from "../../states/AccountingState/Action";
import {
    isPrinterSupported,
    isPrinterConnected,
    reconnectPrinter,
    connectPrinter,
    printReceipt,
    printTestPage,
} from "../../services/dotMatrixPrinter";

// ─── helpers ─────────────────────────────────────────────────────────────────
const fmt = (n) =>
    Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const READONLY =
    "w-full px-3 py-2.5 text-sm rounded-lg border border-gray-200 bg-gray-50 text-gray-600 cursor-not-allowed select-none focus:outline-none";

const INPUT =
    "w-full px-3 py-2.5 text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-400 transition bg-white text-gray-800";

// ─── Transaction card with collapsible misc ───────────────────────────────────
const TransactionCard = ({ t, onRemove }) => {
    const [showMisc, setShowMisc] = useState(false);
    const hasMisc = Array.isArray(t.miscBreakdown) && t.miscBreakdown.length > 0;
    const miscTotal = hasMisc ? t.miscBreakdown.reduce((s, r) => s + Number(r.Amount || 0), 0) : 0;

    return (
        <div className="bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm shadow-sm">
            <div className="flex items-start justify-between">
                <div className="flex-1">
                    <p className="font-semibold text-gray-800">
                        {t.transType === "Assessment Plan" ? `${t.transType} — ${t.planName}` : t.transType}
                    </p>
                    <p className="text-xs text-gray-400">{t.referenceNumber} · {t.fullName}</p>
                    <p className="text-xs text-gray-400">{t.paymentMode?.label}{t.checkNumber ? ` · ${t.checkNumber}` : ""}</p>
                </div>
                <div className="flex items-center gap-3">
                    <span className="font-semibold text-gray-800">₱{fmt(t.price)}</span>
                    <button onClick={() => onRemove(t.id)} className="text-red-400 hover:text-red-600 transition">
                        <Trash2 size={15} />
                    </button>
                </div>
            </div>

            {/* Misc breakdown toggle */}
            {hasMisc && (
                <div className="mt-2 pt-2 border-t border-gray-100">
                    <button
                        onClick={() => setShowMisc(!showMisc)}
                        className="w-full flex items-center justify-between text-xs font-medium text-blue-600 hover:text-blue-700 transition"
                    >
                        <span>Miscellaneous Fees</span>
                        <div className="flex items-center gap-2">
                            <span>₱{fmt(miscTotal)}</span>
                            {showMisc ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </div>
                    </button>
                    {showMisc && (
                        <div className="mt-2 space-y-1 pl-2 border-l-2 border-blue-200">
                            {t.miscBreakdown.map((item, i) => (
                                <div key={i} className="flex justify-between text-[11px] text-gray-500">
                                    <span className="truncate max-w-[70%]">{item.FeeName}</span>
                                    <span>₱{fmt(item.Amount)}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

// ─── Drawer balance card ──────────────────────────────────────────────────────
const DrawerCard = ({ label, amount, color = "gray" }) => {
    const colorMap = {
        gray: "bg-gray-50  border-gray-200  text-gray-700",
        green: "bg-green-50 border-green-200 text-green-700",
    };
    return (
        <div className={`border rounded-xl px-4 py-3 flex flex-col gap-0.5 ${colorMap[color].split(" ").slice(0, 2).join(" ")}`}>
            <p className="text-xs text-gray-400 font-medium">{label}</p>
            <p className={`text-base font-bold ${colorMap[color].split(" ")[2]}`}>₱{fmt(amount)}</p>
        </div>
    );
};

// ─── Receipt panel ────────────────────────────────────────────────────────────
const ReceiptPanel = ({ orNumber, transactions, dailyBalance, realtimeBalance, summaryAmountToPay, summaryChange, summaryPaymentMode, summaryCheckNumber, summaryOverpayment, advanceChoice }) => {
    const total = transactions.reduce((s, t) => s + Number(t.price || 0), 0);
    const [expandedTxMisc, setExpandedTxMisc] = useState({}); // Track which transaction misc is expanded

    const toggleTxMisc = (txId) => {
        setExpandedTxMisc(prev => ({ ...prev, [txId]: !prev[txId] }));
    };

    // Check if there are any Assessment Plan transactions
    const hasAssessmentPlan = transactions.some(t => t.transType === "Assessment Plan");

    return (
        <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-5 font-mono text-sm sticky top-0 space-y-4">
            {/* Header */}
            <div className="text-center">
                <Receipt className="mx-auto mb-1 text-green-600" size={28} />
                <p className="font-bold text-base text-gray-800 uppercase tracking-widest">Cashier Payment</p>
                <p className="text-xs text-gray-400">Receipt Preview</p>
            </div>

            {/* Drawer balances - moved to top */}
            <div className="border-t border-b border-dashed border-gray-200 py-3 space-y-2">
                {/* Starting Drawer Balance - Blue Box */}
                <div className="border-2 border-blue-400 rounded-lg px-3 py-2 bg-blue-50">
                    <p className="text-[10px] text-blue-600 font-medium mb-0.5">Starting Drawer Balance</p>
                    <p className="text-lg font-bold text-blue-700">₱{fmt(dailyBalance?.Amount)}</p>
                </div>

                {/* Current Drawer Balance - Green Box */}
                <div className="border-2 border-green-400 rounded-lg px-3 py-2 bg-green-50">
                    <p className="text-[10px] text-green-600 font-medium mb-0.5">Current Drawer Balance</p>
                    <p className="text-lg font-bold text-green-700">₱{fmt(realtimeBalance?.Amount)}</p>
                </div>
            </div>

            {/* OR number + date */}
            <div className="border-b border-dashed border-gray-200 pb-3 space-y-1 text-xs text-gray-600">
                <div className="flex justify-between">
                    <span className="text-gray-400">SI No.</span>
                    <span className="font-semibold">{orNumber || "—"}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-400">Date</span>
                    <span className="font-semibold">{new Date().toLocaleDateString("en-PH")}</span>
                </div>
            </div>

            {/* Transaction lines with detailed breakdown */}
            {transactions.length === 0 ? (
                <p className="text-center text-xs text-gray-300 py-4 italic">No transactions added yet</p>
            ) : (
                <div className="space-y-3">
                    {transactions.map((t) => {
                        const hasMisc = Array.isArray(t.miscBreakdown) && t.miscBreakdown.length > 0;
                        const tMiscTotal = hasMisc ? t.miscBreakdown.reduce((s, r) => s + Number(r.Amount || 0), 0) : 0;
                        const installmentAmount = t.advancePaymentAmount || (t.price - tMiscTotal);

                        return (
                            <div key={t.id} className="border-b border-dashed border-gray-100 pb-3 last:border-0">
                                {/* Transaction header */}
                                <div className="flex justify-between items-start mb-2">
                                    <div className="max-w-[65%]">
                                        <p className="font-semibold text-gray-700 text-xs">
                                            {t.transType === "Assessment Plan" ? `${t.transType} — ${t.planName}` : t.transType}
                                        </p>
                                        <p className="text-[10px] text-gray-400 truncate">{t.referenceNumber} · {t.fullName}</p>
                                    </div>
                                    <span className="font-bold text-gray-800 text-xs">₱{fmt(t.price)}</span>
                                </div>

                                {/* Breakdown details */}
                                {t.transType === "Assessment Plan" && (
                                    <div className="space-y-0.5 text-[10px] pl-2 border-l-2 border-green-200 bg-green-50 p-2 rounded-r">
                                        {t.numInstallmentsPaid > 1 && (
                                            <div className="flex justify-between text-purple-700 font-semibold">
                                                <span>📝 {t.numInstallmentsPaid} Installment(s)</span>
                                                <span>₱{fmt(installmentAmount)}</span>
                                            </div>
                                        )}
                                        {!t.numInstallmentsPaid || t.numInstallmentsPaid === 1 ? (
                                            <div className="flex justify-between text-green-700">
                                                <span>Installment Payment</span>
                                                <span>₱{fmt(installmentAmount)}</span>
                                            </div>
                                        ) : null}
                                        {hasMisc && (
                                            <>
                                                <button
                                                    onClick={() => toggleTxMisc(t.id)}
                                                    className="w-full flex justify-between text-blue-700 font-medium hover:text-blue-800 transition"
                                                >
                                                    <span className="flex items-center gap-1">
                                                        Miscellaneous Fees
                                                        {expandedTxMisc[t.id] ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                                                    </span>
                                                    <span>₱{fmt(tMiscTotal)}</span>
                                                </button>
                                                {expandedTxMisc[t.id] && (
                                                    <div className="mt-1 space-y-0.5 pl-3 border-l-2 border-blue-200">
                                                        {t.miscBreakdown.map((item, i) => (
                                                            <div key={i} className="flex justify-between text-gray-600">
                                                                <span className="truncate max-w-[60%]">• {item.FeeName}</span>
                                                                <span>₱{fmt(item.Amount)}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </>
                                        )}
                                        {t.overpaymentCredit > 0 && (
                                            <div className="flex justify-between text-blue-700 font-semibold pt-1 border-t border-blue-200">
                                                <span>💰 Credit Stored</span>
                                                <span>₱{fmt(t.overpaymentCredit)}</span>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Totals */}
            <div className="border-t border-dashed border-gray-200 pt-3 space-y-1.5 text-xs">
                {transactions.length > 0 && summaryAmountToPay && (
                    <>
                        <div className="flex justify-between text-gray-500">
                            <span>Amount Tendered</span>
                            <span className="font-medium text-gray-800">₱{fmt(summaryAmountToPay)}</span>
                        </div>
                        <div className="flex justify-between text-gray-500">
                            <span>Change</span>
                            <span className={`font-medium ${Number(summaryChange) > 0 ? "text-green-600" : "text-gray-800"}`}>
                                ₱{fmt(advanceChoice === "change" ? summaryChange : Math.max(0, summaryChange - summaryOverpayment))}
                            </span>
                        </div>
                        {summaryOverpayment > 0 && advanceChoice && (
                            <div className="flex justify-between text-gray-500">
                                <span>{advanceChoice === "advance" ? "Advance Credit" : "Total Change"}</span>
                                <span className={`font-medium ${advanceChoice === "advance" ? "text-blue-600" : "text-green-600"}`}>
                                    ₱{fmt(advanceChoice === "advance" ? summaryOverpayment : summaryChange)}
                                </span>
                            </div>
                        )}
                    </>
                )}
                {transactions.length > 0 && summaryPaymentMode && (
                    <div className="flex justify-between text-gray-500">
                        <span>Mode</span>
                        <span className="font-medium text-gray-800">{summaryPaymentMode.label}</span>
                    </div>
                )}
                {transactions.length > 0 && summaryPaymentMode?.value === "Check" && summaryCheckNumber && (
                    <div className="flex justify-between text-gray-500">
                        <span>Check No.</span>
                        <span className="font-medium text-gray-800">{summaryCheckNumber}</span>
                    </div>
                )}
            </div>

            <div className="border-t border-dashed border-gray-200 pt-3">
                <div className="flex justify-between text-sm font-bold text-gray-900">
                    <span>TOTAL</span>
                    <span className="text-green-700">₱{fmt(total)}</span>
                </div>
            </div>

            <p className="text-center text-[10px] text-gray-300 italic mt-3">
                This is a preview — not an official receipt.
            </p>
        </div>
    );
};

// ─── Main component ───────────────────────────────────────────────────────────
const PaymentComponent = () => {
    const dispatch = useDispatch();
    const [user] = useState(() => {
        const saved = localStorage.getItem("userData");
        return saved ? JSON.parse(saved) : null;
    });
    const userId = user.UserId;

    // ── selectors ─────────────────────────────────────────────────────────────
    const transData = useSelector((s) => s.cashier.transactionTypeState.data || []);
    const studentApp = useSelector((s) => s.cashier.studentAppState.data || []);
    const assessmentData = useSelector((s) => s.cashier.studentAppAssessmentState.data || []);
    const orNumberData = useSelector((s) => s.cashier.orNumberState.data || {});
    const dailyBalance = useSelector((s) => s.cashier.dailyBalanceState.data || {});
    const realtimeBalance = useSelector((s) => s.cashier.realtimeBalanceState.data || {});
    const receiptData = useSelector((s) => s.cashier.printReceiptState.data || {});
    const receiptLoading = useSelector((s) => s.cashier.printReceiptState.loading);
    const miscBreakdown = useSelector((s) => s.cashier.cashierMiscBreakdownState?.data || []);
    const miscLoading = useSelector((s) => s.cashier.cashierMiscBreakdownState?.loading || false);
    const pendingTxData = useSelector((s) => s.cashier.cashierPendingTransactionState?.data || []);
    const pendingTxLoading = useSelector((s) => s.cashier.cashierPendingTransactionState?.loading || false);

    // ── dot-matrix printer (Epson LX-310 via WebUSB) ──────────────────────────
    const [printerReady, setPrinterReady] = useState(false);
    const [printerError, setPrinterError] = useState("");

    useEffect(() => {
        reconnectPrinter().then(setPrinterReady);
    }, []);

    const handleConnectPrinter = async () => {
        setPrinterError("");
        try {
            await connectPrinter();
            setPrinterReady(isPrinterConnected());
        } catch (err) {
            if (err.name !== "NotFoundError") setPrinterError(err.message); // NotFound = user cancelled
        }
    };

    const handleTestPrint = async () => {
        setPrinterError("");
        try {
            await printTestPage();
        } catch (err) {
            console.error("Test print failed:", err);
            setPrinterReady(isPrinterConnected());
            setPrinterError(err.message);
        }
    };

    // ── transaction type dropdown ─────────────────────────────────────────────
    const transList = transData.map((item) => ({
        value: item.FeesChildId,
        label: item.TransType,
        transCode: item.TransCode,
        transGroup: item.TransGroup,
        amount: item.Value,
    }));

    // ── form state ────────────────────────────────────────────────────────────
    const [transType, setIsTransType] = useState("");
    const [transDropdown, setTransDropdown] = useState(null);
    const [amountValue, setAmountValue] = useState(0);
    const [studentId, setStudentId] = useState(0);
    const [userFormId, setUserFormId] = useState(0);
    const [fullName, setFullname] = useState("");
    const [referenceNumber, setRefNumber] = useState("");
    const [planAmount, setPlanAmount] = useState(0);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [paymentMode, setPaymentMode] = useState(null);
    const [tuitionChildId, setTuitionChildId] = useState(0);
    const [planId, setPlanId] = useState(0);
    const [selectedPlan, setSelectedPlan] = useState(null);
    const [installmentRows, setInstallmentRows] = useState([]);
    const [numInstallmentsToPay, setNumInstallmentsToPay] = useState(1); // Number of installments to pay
    // Assessment Plan total computed by the API (first N installments + miscellaneous); the API rejects any other amount
    const [assessmentDue, setAssessmentDue] = useState(null);
    const [assessmentDueError, setAssessmentDueError] = useState("");
    // Tuition Fee: the student's installment plan and the next installment to pay (from the API)
    const [tuitionPlan, setTuitionPlan] = useState(null);
    const [tuitionPlanLoading, setTuitionPlanLoading] = useState(false);
    const [tuitionPlanError, setTuitionPlanError] = useState("");
    const [advancePaymentAmount, setAdvancePaymentAmount] = useState(0); // Total for advance payments
    const [overpaymentCredit, setOverpaymentCredit] = useState(0); // Credit from overpayment
    const [amountToPay, setAmountToPay] = useState(0);
    const [change, setChange] = useState(0);
    const [totalAmount, setTotalAmount] = useState(0);
    const [checkNumber, setCheckNumber] = useState("");
    const [errors, setErrors] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [isAmount, setIsAmount] = useState(false);
    const [amountError, setAmountError] = useState("");
    const [isCheckError, setIsCheckError] = useState(false);
    const [checkError, setCheckError] = useState("");

    // ── Summary-level payment fields (filled AFTER all transactions are added) ──
    const [summaryAmountToPay, setSummaryAmountToPay] = useState("");
    const [summaryPaymentMode, setSummaryPaymentMode] = useState(null);
    const [summaryCheckNumber, setSummaryCheckNumber] = useState("");
    // Bank transfer / online / GCash SIs post straight to the selected Cash-in-Bank account
    const [bankOptions, setBankOptions] = useState([]);
    const [summaryBank, setSummaryBank] = useState(null);
    const [summaryBankRef, setSummaryBankRef] = useState("");
    const [summaryChange, setSummaryChange] = useState(0);
    const [summaryOverpayment, setSummaryOverpayment] = useState(0);
    const [advanceChoice, setAdvanceChoice] = useState(null); // 'change' | 'advance'
    const [advanceStudentId, setAdvanceStudentId] = useState(null); // Which student gets the advance credit
    const [summaryErrors, setSummaryErrors] = useState({});

    // cart
    const [transactions, setTransactions] = useState([]);

    // modals
    const [isPreviewModal, setIsPreviewModal] = useState(false);
    const [isConfirmModal, setIsConfirmModal] = useState(false);

    // ── Drawer balance modals ─────────────────────────────────────────────────
    const [isStartBalanceModal, setIsStartBalanceModal] = useState(false);
    const [isCloseDrawerModal, setIsCloseDrawerModal] = useState(false);
    const [isCloseDrawerConfirmModal, setIsCloseDrawerConfirmModal] = useState(false);
    const [startingBalance, setStartingBalance] = useState("");
    const [startBalanceError, setStartBalanceError] = useState("");
    const [closingAmount, setClosingAmount] = useState("");
    const [closingRemarks, setClosingRemarks] = useState("");
    const [closeDrawerErrors, setCloseDrawerErrors] = useState({});

    // ── payment options ───────────────────────────────────────────────────────
    const paymentOptions = [
        { value: "Cash", label: "Cash" },
        { value: "Check", label: "Check" },
        { value: "Bank Transfer", label: "Bank Transfer" },
        { value: "Online", label: "Online" },
        { value: "GCash", label: "GCash" },
    ];
    const isBankMode = !!summaryPaymentMode && summaryPaymentMode.value !== "Cash" && summaryPaymentMode.value !== "Check";

    useEffect(() => {
        let alive = true;
        dispatch(fetchBankAccounts(true)).then((res) => {
            if (alive && res?.ok) setBankOptions((res.data || []).map((b) => ({ value: b.BankAccountId, label: `${b.BankName} - ${b.AccountNumber}` })));
        });
        return () => { alive = false; };
    }, [dispatch]);

    // Server total for the selected plan and number of installments (same calculation as the Parent Portal)
    useEffect(() => {
        if (transType !== "Assessment Plan" || !studentId || !tuitionChildId) {
            setAssessmentDue(null);
            setAssessmentDueError("");
            return;
        }
        let alive = true;
        setAssessmentDue(null);
        setAssessmentDueError("");
        fetchCashierAssessmentDue(studentId, tuitionChildId, numInstallmentsToPay || 1).then((res) => {
            if (!alive) return;
            if (res.ok) setAssessmentDue(res.data);
            else setAssessmentDueError(res.error || "Could not compute the Assessment Plan total.");
        });
        return () => { alive = false; };
    }, [transType, studentId, tuitionChildId, numInstallmentsToPay]);

    // ── computed ──────────────────────────────────────────────────────────────
    const due = transType === "Assessment Plan" ? assessmentDue : null;
    // Miscellaneous fees: the server's lines once a plan is chosen
    // (only for the Assessment Plan: another type never carries the miscellaneous fees of an earlier selection)
    const miscRows = due ? (due.MiscLines || []) : (transType === "Assessment Plan" && Array.isArray(miscBreakdown) ? miscBreakdown : []);
    const miscTotal = due
        ? Number(due.MiscTotal || 0)
        : miscRows.reduce((s, r) => s + Number(r.Amount || 0), 0);

    // For Assessment Plan: calculate advance payment amount based on number of installments
    const unpaidInstallments = installmentRows.filter(row => row.Status !== "Paid");
    const maxInstallmentsCanPay = Math.min(numInstallmentsToPay, unpaidInstallments.length);
    const localInstallmentAmount = unpaidInstallments
        .slice(0, maxInstallmentsCanPay)
        .reduce((sum, row) => sum + Number(row.Amount || 0), 0);
    const calculatedAdvanceAmount = due ? Number(due.InstallmentTotal || 0) : localInstallmentAmount;

    // Price calculation (Assessment Plan: the server's grand total = installments + miscellaneous)
    const priceToUse = transType === "Assessment Plan"
        ? (due ? Number(due.GrandTotal || 0) : calculatedAdvanceAmount || Number(planAmount || 0))
        : Number(amountValue || 0);

    // Total for current form - Assessment Plan uses only installment amount (misc not included until added)
    const baseTotal = transType === "Assessment Plan"
        ? calculatedAdvanceAmount
        : Number(amountValue || 0);

    const transactionsTotal = transactions.reduce((s, t) => s + Number(t.price || 0), 0);
    const grandTotal = transactionsTotal + baseTotal;

    // ── init ──────────────────────────────────────────────────────────────────
    useEffect(() => {
        dispatch(fetchTransactionTypeData());
        dispatch(fetchGetDailyBalanceData(userId));
        dispatch(fetchGetRealtimeDailyBalanceData(userId));
        dispatch(fetchOrNumberData(userId));
    }, [dispatch, userId]);

    // Check if starting balance needs to be entered
    useEffect(() => {
        if (dailyBalance && dailyBalance.success === false) {
            setIsStartBalanceModal(true);
        } else {
            setIsStartBalanceModal(false);
        }
    }, [dailyBalance]);

    // ── handlers ──────────────────────────────────────────────────────────────
    
    // Handle starting balance submission
    const handleStartBalanceSubmit = async () => {
        if (!startingBalance || startingBalance === "0" || startingBalance === "") {
            setStartBalanceError("Please enter your starting balance amount.");
            return;
        }

        const res = await dispatch(fetchInsertDailyBalanceData(userId, startingBalance));
        
        if (res.ok) {
            setIsStartBalanceModal(false);
            setStartingBalance("");
            setStartBalanceError("");
            // Refresh daily balance data
            dispatch(fetchGetDailyBalanceData(userId));
            dispatch(fetchGetRealtimeDailyBalanceData(userId));
        } else {
            setStartBalanceError(res.error || "Failed to save starting balance.");
        }
    };
    
    // Helper function to validate if student is enrolled for tuition payments
    const validateEnrolledStudent = (student) => {
        return student && student.Status === "Y";
    };

    // Helper function to get enrolled students count for display
    const getEnrolledStudentsInfo = () => {
        if (transType === "Tuition Fee" && Array.isArray(studentApp)) {
            const enrolledCount = studentApp.filter(student => student.Status === "Y").length;
            return {
                total: studentApp.length,
                enrolled: enrolledCount
            };
        }
        return null;
    };
    const resetForm = () => {
        // setStudentId(0);
        setUserFormId(0);
        setFullname("");
        setRefNumber("");
        setPlanAmount(0);
        setAmountValue(0);
        setAmountToPay(0);
        setChange(0);
        setTotalAmount(0);
        setIsAmount(false);
        setAmountError("");
        setErrors(false);
        setErrorMessage("");
        setSelectedStudent(null);
        setCheckNumber("");
        setIsCheckError(false);
        setCheckError("");
        setSelectedPlan(null);
        setInstallmentRows([]);
        setNumInstallmentsToPay(1);
        setOverpaymentCredit(0);
        setAdvancePaymentAmount(0);
        setTuitionPlan(null);
        setTuitionPlanError("");
        setTuitionPlanLoading(false);
    };

    // Every Cashier payment needs an SI/OR number from the cashier's own series (Accounting > SI Series)
    const orProblem = () => (!orNumberData?.OrChildId || !orNumberData?.LatestOrAvailable
        ? "You have no SI/OR number series assigned, so a payment cannot be saved. Ask Accounting to assign one (Accounting > SI Series), then refresh this page."
        : "");

    const resetFormAndType = () => {
        resetForm();
        setTransDropdown(null);
        setIsTransType("");
        setPaymentMode(null);
        setTuitionChildId(0);
        setPlanId(0);
        // Reset summary-level payment fields
        setSummaryAmountToPay("");
        setSummaryPaymentMode(null);
        setSummaryCheckNumber("");
      setSummaryBank(null);
      setSummaryBankRef("");
        setSummaryChange(0);
        setSummaryOverpayment(0);
        setAdvanceChoice(null);
        setAdvanceStudentId(null);
        setSummaryErrors({});
    };

    const handleSelectTransType = (data) => {
        resetForm();
        setAmountValue(data.amount);
        setIsTransType(data.label);
        setTransDropdown(data);

        // Special handling for Tuition Fee - only fetch enrolled students (status "Y")
        if (data.label === "Tuition Fee") {
            dispatch(fetchEnrolledStudentsData());
        } else {
            // Map other TransType labels OR TransGroups to the correct student filter status
            const statusByLabel = {
                "Test Permit":    "O-EXAMINATION-CASHIER",
                "Enlistment Fee": "O-RESERVATION",
                "Assessment Plan":"O-RESERVED",
            };
            const statusByGroup = {
                "ASSESSMENT": "O-RESERVED",
                "TUITION":    "Y",
            };

            const status = statusByLabel[data.label] || statusByGroup[data.transGroup];
            if (status) dispatch(fetchStudentAppData(status));
        }
    };

    const handleStudentSelect = (student) => {
        console.log(student);
        
        // Additional validation for Tuition Fee - ensure student is enrolled (status "Y")
        if (transType === "Tuition Fee" && student.Status !== "Y") {
            setErrors(true);
            setErrorMessage("This student is not enrolled yet. Only enrolled students can make tuition payments.");
            return;
        }
        
        setRefNumber(transType === "Tuition Fee" ? student.StudentNumber : student.AppNumber);
        setStudentId(student.StudentId);
        // setUserFormId(student.StudentId);
        setFullname(`${student.Fname} ${student?.Mname || ""} ${student.Lname}`.replace(/\s+/g, " ").trim());
        dispatch(fetchStudentAppAssessmentData(student.AppId));
        
        if (transType === "Assessment Plan") {
            // Fetch full plan list with installment schedule (same as parent portal)
            setUserFormId(student.AppId);
            console.log(userFormId);
            dispatch(fetchCashierPendingTransactionData(student.AppId));
            // Also fetch misc breakdown for this level
            if (student.LevelId) dispatch(fetchGetCashierMiscBreakdownData(student.LevelId));
            // Reset plan selection when a new student is picked
            setSelectedPlan(null);
            setInstallmentRows([]);
            setPlanAmount(0);
            setTuitionChildId(0);
            setPlanId(0);
        }
        else if (transType === "Tuition Fee") {
            setUserFormId(student.StudentId);
            loadTuitionPlan(student.StudentId);
        }
        else{
            setUserFormId(student.AppId);
        }
        
        // Clear any previous errors
        setErrors(false);
        setErrorMessage("");
    };

    // Tuition Fee: load the student's installment plan; the price is the balance of the next unpaid installment
    const loadTuitionPlan = async (sid) => {
        setTuitionPlan(null);
        setTuitionPlanError("");
        setPlanId(0);
        setTuitionChildId(0);
        setAmountValue(0);
        if (!sid) return;
        setTuitionPlanLoading(true);
        const res = await fetchCashierTuitionInstallments(sid);
        setTuitionPlanLoading(false);
        if (!res.ok) { setTuitionPlanError(res.error || "Could not load the tuition installments."); return; }
        const plan = res.data || {};
        setTuitionPlan(plan);
        if (plan.NextInstallmentChildId) {
            setPlanId(plan.NextInstallmentChildId);
            setTuitionChildId(plan.TuitionChildId || 0);
            setAmountValue(Number(plan.NextAmount || 0));
        }
    };

    // When cashier picks a plan from the dropdown
    const handlePlanSelect = (plan) => {
        setSelectedPlan(plan);
        const pendingList = Array.isArray(pendingTxData) ? pendingTxData : [];
        const rows = pendingList.filter((t) => t.TuitionChildId === plan.value);
        setInstallmentRows(rows);
        // Pre-fill with first installment amount
        const firstAmount = rows[0]?.Amount || 0;
        setPlanAmount(Number(firstAmount));
        setTuitionChildId(plan.value);
        setPlanId(rows[0]?.PlanId || 0);
        // Reset amount fields when plan changes
        setAmountToPay(0);
        setChange(0);
        setTotalAmount(0);
    };

    const handleAmountChange = (value) => {
        const cash = Number(value || 0);
        const price = baseTotal; // Use baseTotal which includes misc fees
        setAmountToPay(value);

        // Calculate change or overpayment credit
        const difference = cash - price;
        if (difference >= 0) {
            setChange(Number(difference.toFixed(2)));
            // If overpayment is significant (>0), store as credit
            if (difference > 0) {
                setOverpaymentCredit(Number(difference.toFixed(2)));
            } else {
                setOverpaymentCredit(0);
            }
        } else {
            setChange(0);
            setOverpaymentCredit(0);
        }

        setTotalAmount(price);
    };

    const addTransaction = () => {
        // Only validate transaction type + student reference
        if (!transType) { setErrors(true); setErrorMessage("Please select a transaction type."); return; }
        if (!referenceNumber) { setErrors(true); setErrorMessage(transType === "Tuition Fee" ? "Please enter student number." : "Please enter application number."); return; }
        
        // Additional validation for Tuition Fee - ensure student is enrolled
        if (transType === "Tuition Fee" && selectedStudent && !validateEnrolledStudent(selectedStudent)) {
            setErrors(true); 
            setErrorMessage("Cannot process tuition payment: Student must be enrolled (Status: Y) to make tuition payments."); 
            return;
        }

        if (orProblem()) { setErrors(true); setErrorMessage(orProblem()); return; }

        // Tuition Fee: the next unpaid installment of the student's plan
        if (transType === "Tuition Fee") {
            if (tuitionPlanLoading) { setErrors(true); setErrorMessage("The installments are still loading. Please wait a moment."); return; }
            if (!tuitionPlan?.NextInstallmentChildId || !planId) {
                setErrors(true);
                setErrorMessage(tuitionPlanError || tuitionPlan?.Message || "This student has no tuition installment to pay.");
                return;
            }
            if (transactions.some((t) => t.transType === "Tuition Fee" && t.userFormId === userFormId)) {
                setErrors(true);
                setErrorMessage("This student's next installment is already in the list. Save this payment first, then collect the following installment.");
                return;
            }
        }

        // The Assessment Plan amount must be the server's total
        if (transType === "Assessment Plan" && selectedPlan && !assessmentDue) {
            setErrors(true);
            setErrorMessage(assessmentDueError || "The Assessment Plan total is still being computed. Please wait a moment.");
            return;
        }

        // NEW: Validation for Assessment Plan with misc fees but no plan selected
        if (transType === "Assessment Plan" && miscTotal > 0 && !selectedPlan) {
            setErrors(true);
            setErrorMessage("Please select an assessment plan before adding this transaction. Miscellaneous fees require a plan selection.");
            return;
        }

        // NEW: Validation for Assessment Plan - must select a plan if available
        if (transType === "Assessment Plan" && !selectedPlan && installmentRows.length === 0) {
            setErrors(true);
            setErrorMessage("Please select an assessment plan before adding this transaction.");
            return;
        }

        setTransactions((prev) => [...prev, {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            transType,
            transCode: transDropdown?.transCode || "",
            transGroup: transDropdown?.transGroup || "",
            feesChildId: transDropdown?.value || 0, // Store FeesChildId from dropdown
            userFormId,
            fullName,
            referenceNumber,
            price: baseTotal + miscTotal, // Total for THIS transaction
            tuitionChildId: tuitionChildId || 0,
            planId: planId || 0,
            orChildId: orNumberData.OrChildId,
            orNumberUsed: orNumberData.LatestOrAvailable,
            planName: selectedPlan?.label ?? assessmentData[0]?.PlanName ?? "",
            miscBreakdown: miscRows,
            numInstallmentsPaid: numInstallmentsToPay || 1,
            advancePaymentAmount: calculatedAdvanceAmount || 0,
            studentStatus: selectedStudent?.Status || "", // Store student status for audit trail
        }]);
        resetFormAndType();
        setNumInstallmentsToPay(1);
    };

    const removeTransaction = (id) =>
        setTransactions((prev) => prev.filter((t) => t.id !== id));

    const handlePrint = async () => {
        if (orProblem()) { setErrors(true); setErrorMessage(orProblem()); return; }
        // Validation logic depends on whether we have a cart or single transaction
        if (transactions.length > 0) {
            // Cart mode: validate summary-level payment
            let hasError = false;
            const newErrors = {};

            if (!summaryAmountToPay || Number(summaryAmountToPay) === 0) {
                newErrors.amount = true;
                newErrors.amountMsg = "Please enter the amount tendered.";
                hasError = true;
            }

            if (!summaryPaymentMode) {
                newErrors.mode = true;
                newErrors.modeMsg = "Please select a payment mode.";
                hasError = true;
            }

            if (isBankMode && (!summaryBank || !summaryBankRef.trim())) {
                newErrors.mode = true;
                newErrors.modeMsg = "Select the bank account and enter the reference number.";
                hasError = true;
            }
            if (summaryPaymentMode?.value === "Check" && !summaryCheckNumber) {
                newErrors.check = true;
                newErrors.checkMsg = "Please enter the check number.";
                hasError = true;
            }

            // NEW: Validate overpayment choice when there's overpayment
            if (summaryOverpayment > 0 && !advanceChoice) {
                newErrors.advance = true;
                newErrors.advanceMsg = "Please choose how to handle the overpayment.";
                hasError = true;
            }

            // NEW: Validate student selection when advance payment is chosen
            if (summaryOverpayment > 0 && advanceChoice === "advance" && !advanceStudentId) {
                newErrors.advanceStudent = true;
                newErrors.advanceStudentMsg = "Please select which student should receive the advance credit.";
                hasError = true;
            }

            if (hasError) {
                setSummaryErrors(newErrors);
                return;
            }

            // Use summary-level payment data for the cart
            const payload = {
                TransType: orNumberData.OrType,
                OrId: orNumberData.OrId,
                CreatedByUserId: userId,
                MiscId: transactions[0]?.miscBreakdown?.[0]?.MiscId || transactions[0]?.miscBreakdown?.[0]?.FeeChildId || null,
                ModeOfPayment: summaryPaymentMode.value,
                CheckNumber: summaryCheckNumber || "",
                BankAccountId: isBankMode ? summaryBank?.value : null,
                BankReferenceNo: isBankMode ? summaryBankRef.trim() : null,
                PaymentFormChildDtos: transactions.map((t) => ({
                    UserId: t.userFormId,
                    ReferenceId: t.userFormId,
                    ReferenceNo: t.referenceNumber,
                    TuitionChildId: t.tuitionChildId || 0,
                    TypeOfTransaction: t.transType,
                    OrChildId: t.orChildId,
                    OrNumberUsed: t.orNumberUsed,
                    Amount: t.price.toString(),
                    PlanId: t.planId || 0,
                    NumInstallmentsPaid: t.numInstallmentsPaid || 1,
                    // Only assign advance credit to the selected student
                    OverpaymentCredit: (advanceChoice === "advance" && t.userFormId === advanceStudentId) ? summaryOverpayment : 0,
                    AdvancePaymentAmount: t.advancePaymentAmount || 0,
                })),
            };

            console.log("Cart payload:", payload);
            const receiptRes = await dispatch(fetchPrintReceiptData(payload));
            if (!receiptRes.ok) {
                alert("Could not generate the receipt preview:\n" + (receiptRes.error?.message || receiptRes.error));
                return;
            }
            setIsPreviewModal(true);
        } else {
            // Single transaction mode: validate inline fields
            if (!referenceNumber) { 
                setErrors(true); 
                setErrorMessage(transType === "Tuition Fee" ? "Please enter student number." : "Please enter application number."); 
                return; 
            }

            const payload = {
                TransType: orNumberData.OrType,
                OrId: orNumberData.OrId,
                CreatedByUserId: userId,
                MiscId: miscBreakdown[0]?.MiscId || miscBreakdown[0]?.FeeChildId || null,
                ModeOfPayment: null,
                CheckNumber: "",
                PaymentFormChildDtos: [{
                    UserId: userFormId,
                    ReferenceId: userFormId,
                    ReferenceNo: referenceNumber,
                    TuitionChildId: tuitionChildId || 0,
                    TypeOfTransaction: transType,
                    OrChildId: orNumberData.OrChildId,
                    OrNumberUsed: orNumberData.LatestOrAvailable,
                    Amount: priceToUse.toString(),
                    PlanId: planId || 0,
                    NumInstallmentsPaid: numInstallmentsToPay || 1,
                    OverpaymentCredit: 0,
                    AdvancePaymentAmount: calculatedAdvanceAmount || 0,
                }],
            };

            console.log("Single transaction payload:", payload);
            const receiptRes = await dispatch(fetchPrintReceiptData(payload));
            if (!receiptRes.ok) {
                alert("Could not generate the receipt preview:\n" + (receiptRes.error?.message || receiptRes.error));
                return;
            }
            setIsPreviewModal(true);
        }
    };

    const handleSubmitAndPrint = async () => {
        // Build payload using same structure as handlePrint
        let payload;

        if (transactions.length > 0) {
            // Cart mode: use summary-level payment data
            payload = {
                TransType: orNumberData.OrType,
                OrId: orNumberData.OrId,
                CreatedByUserId: userId,
                ModeOfPayment: summaryPaymentMode.value,
                CheckNumber: summaryCheckNumber || "",
                BankAccountId: isBankMode ? summaryBank?.value : null,
                BankReferenceNo: isBankMode ? summaryBankRef.trim() : null,
                AdvanceChoice: advanceChoice || null,
                AdvanceStudentId: advanceStudentId || null,
                PaymentFormChildDtos: transactions.map((t) => ({
                    UserId: t.userFormId,
                    ReferenceId: t.userFormId,
                    ReferenceNo: t.referenceNumber,
                    // FeesChildId: for Assessment Plan use tuitionChildId, for others use stored feesChildId from dropdown
                    FeesChildId: t.transType === "Assessment Plan" ? t.tuitionChildId : (t.feesChildId || null),
                    // MiscId: comes from miscBreakdown array
                    MiscId: (t.miscBreakdown && t.miscBreakdown.length > 0) ? (t.miscBreakdown[0]?.MiscId || null) : null,
                    TuitionChildId: t.tuitionChildId || 0,
                    TypeOfTransaction: t.transType,
                    OrChildId: t.orChildId,
                    OrNumberUsed: t.orNumberUsed,
                    Amount: t.price.toString(),
                    PlanId: t.planId || 0,
                    NumInstallmentsPaid: t.numInstallmentsPaid || 1,
                    // Only assign advance credit to the selected student
                    OverpaymentCredit: (advanceChoice === "advance" && t.userFormId === advanceStudentId) ? summaryOverpayment : 0,
                    AdvancePaymentAmount: t.advancePaymentAmount || 0,
                })),
            };
        } else {
            // Single transaction mode
            payload = {
                TransType: orNumberData.OrType,
                OrId: orNumberData.OrId,
                CreatedByUserId: userId,
                ModeOfPayment: null,
                CheckNumber: "",
                AdvanceChoice: null,
                AdvanceStudentId: null,
                PaymentFormChildDtos: [{
                    UserId: userFormId,
                    ReferenceId: userFormId,
                    ReferenceNo: referenceNumber,
                    // FeesChildId: for Assessment Plan use tuitionChildId, for others use dropdown value
                    FeesChildId: transType === "Assessment Plan" ? tuitionChildId : (transDropdown?.value || null),
                    // MiscId: comes from miscBreakdown array
                    MiscId: (miscBreakdown && miscBreakdown.length > 0) ? (miscBreakdown[0]?.MiscId || null) : null,
                    TuitionChildId: tuitionChildId || 0,
                    TypeOfTransaction: transType,
                    OrChildId: orNumberData.OrChildId,
                    OrNumberUsed: orNumberData.LatestOrAvailable,
                    Amount: priceToUse.toString(),
                    PlanId: planId || 0,
                    NumInstallmentsPaid: numInstallmentsToPay || 1,
                    OverpaymentCredit: 0,
                    AdvancePaymentAmount: calculatedAdvanceAmount || 0,
                }],
            };
        }

        console.log("Submit & Print payload:", payload);

        // Snapshot receipt content now; the form state is reset below.
        const isCart = transactions.length > 0;
        const dotMatrixReceipt = {
            orNumber: orNumberData.LatestOrAvailable,
            cashier: `${user?.Fname || ""} ${user?.Lname || ""}`.trim(),
            paymentMode: (isCart ? summaryPaymentMode?.label : paymentMode?.label) || "Cash",
            checkNumber: isCart ? summaryCheckNumber : checkNumber,
            amountTendered: Number(isCart ? summaryAmountToPay : amountToPay) || 0,
            change: Number(isCart ? summaryChange : change) || 0,
            items: isCart
                ? transactions.map((t) => ({
                      description: t.transType === "Assessment Plan" ? `${t.transType} - ${t.planName}` : t.transType,
                      reference: t.referenceNumber,
                      name: t.fullName,
                      amount: Number(t.price) || 0,
                  }))
                : [{
                      description: transType,
                      reference: referenceNumber,
                      name: fullName,
                      amount: Number(priceToUse) || 0,
                  }],
        };

        // Submit the transaction
        const result = await dispatch(fetchInsertSubmitPaymentData(payload));
        console.log("[printer] submit result:", result, "receipt:", dotMatrixReceipt);

        // Print silently on the dot-matrix printer; fall back to the PDF print dialog.
        let printedDirect = false;
        if (!result?.ok) {
            alert("Payment was not saved, so no receipt was printed.\n" + (result?.error?.message || ""));
        } else if (isPrinterSupported()) {
            try {
                await printReceipt(dotMatrixReceipt);
                printedDirect = true;
                setPrinterError("");
            } catch (err) {
                console.error("Dot-matrix print failed:", err);
                setPrinterReady(isPrinterConnected());
                setPrinterError(err.message);
                alert("Payment saved, but the receipt did not print:\n" + err.message);
            }
        }

        // Print the receipt if PDF is available
        if (!printedDirect && receiptData?.PdfBase64) {
            const iframe = document.createElement("iframe");
            iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:none;";
            iframe.src = `data:application/pdf;base64,${receiptData.PdfBase64}`;
            document.body.appendChild(iframe);
            iframe.onload = () => {
                setTimeout(() => {
                    iframe.contentWindow.focus();
                    iframe.contentWindow.print();
                    setTimeout(() => document.body.removeChild(iframe), 1000);
                }, 300);
            };
        }

        // Refresh OR number and balances
        dispatch(fetchOrNumberData(userId));
        dispatch(fetchGetDailyBalanceData(userId));
        dispatch(fetchGetRealtimeDailyBalanceData(userId));

        // Close modals and reset
        setIsPreviewModal(false);
        setIsConfirmModal(false);
        setTransactions([]);
        resetFormAndType();
    };

    const canPrint = transactions.length > 0 || (transType && referenceNumber);

    // ── Drawer balance handlers ───────────────────────────────────────────────
    const handleOpenStartBalanceModal = () => {
        setStartingBalance("");
        setStartBalanceError("");
        setIsStartBalanceModal(true);
    };

    const handleSubmitStartBalance = () => {
        const amount = Number(startingBalance);
        if (!startingBalance || amount <= 0) {
            setStartBalanceError("Please enter a valid starting balance amount.");
            return;
        }

        // Call backend to insert starting balance
        dispatch(fetchInsertDailyBalanceData(userId, amount))
            .then(() => {
                // Refresh balances
                dispatch(fetchGetDailyBalanceData(userId));
                dispatch(fetchGetRealtimeDailyBalanceData(userId));
                setIsStartBalanceModal(false);
                setStartingBalance("");
            })
            .catch(err => {
                setStartBalanceError("Failed to set starting balance. Please try again.");
            });
    };

    const handleOpenCloseDrawerModal = () => {
        setClosingAmount(realtimeBalance?.Amount || "");
        setClosingRemarks("");
        setCloseDrawerErrors({});
        setIsCloseDrawerModal(true);
    };

    const handleCloseDrawerConfirm = () => {
        const amount = Number(closingAmount);
        const errors = {};

        if (!closingAmount || amount < 0) {
            errors.amount = "Please enter the closing cash amount.";
        }

        if (Object.keys(errors).length > 0) {
            setCloseDrawerErrors(errors);
            return;
        }

        setIsCloseDrawerModal(false);
        setIsCloseDrawerConfirmModal(true);
    };

    const handleFinalCloseDrawer = () => {
        const amount = Number(closingAmount);
        
        // For now, just log and close - backend endpoint can be added later
        console.log("Closing drawer:", {
            userId,
            closingAmount: amount,
            expectedAmount: realtimeBalance?.Amount || 0,
            remarks: closingRemarks,
            discrepancy: amount - (realtimeBalance?.Amount || 0)
        });

        // TODO: Call backend endpoint when ready
        // dispatch(fetchCloseDrawerData({ ... }))

        alert(`Drawer closed successfully!\nClosing amount: ₱${fmt(amount)}\nExpected: ₱${fmt(realtimeBalance?.Amount || 0)}`);
        
        setIsCloseDrawerConfirmModal(false);
        setIsCloseDrawerModal(false);
    };

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <div className="bg-white p-4 min-h-screen">
            <div className="max-w-6xl mx-auto">
                {/* ── Top Action Bar ───────────────────────────────────────────── */}
                <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-200">
                    <h2 className="text-2xl font-bold text-gray-900">Payment Form</h2>
                    
                    <div className="flex gap-2">
                        {/* Starting Balance Button */}
                        {(!dailyBalance || !dailyBalance.Amount || dailyBalance.Amount === 0) && (
                            <button
                                onClick={handleOpenStartBalanceModal}
                                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
                            >
                                <DollarSign size={16} />
                                Set Starting Balance
                            </button>
                        )}
                        
                        {/* Close Drawer Button */}
                        <button
                            onClick={handleOpenCloseDrawerModal}
                            className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
                        >
                            <LogOut size={16} />
                            Close Drawer
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

                    {/* ── LEFT: Payment form ───────────────────────────────── */}
                    <div className="lg:col-span-3 space-y-5">
                        {/* Transaction type selector */}
                        <div>
                            <SearchableSelect
                                options={transList}
                                value={transDropdown}
                                onChange={handleSelectTransType}
                                placeholder="— Select Transaction Type —"
                                label="Transaction Type"
                            />
                        </div>

                        {/* Student search — only shown when a type is selected */}
                        {transType && (
                            <div className="space-y-4 border border-gray-200 rounded-xl p-4 bg-gray-50">
                                <h3 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-2">
                                    {transType}
                                </h3>

                                {/* App / Student No search */}
                                <div>
                                    <label className="text-xs font-medium text-gray-500 mb-1 block">
                                        {transType === "Tuition Fee" ? "Student Number" : "Application Number"}
                                        {transType === "Tuition Fee" && (
                                            <span className="ml-1 text-blue-600 font-normal">(Enrolled Students Only)</span>
                                        )}
                                    </label>
                                    <SearchBoxAppNo
                                        label="Search Student"
                                        placeholder={
                                            transType === "Tuition Fee" 
                                                ? "Search enrolled students by student number or name..." 
                                                : "Search by application number or name..."
                                        }
                                        required
                                        options={studentApp}
                                        value={selectedStudent}
                                        onSelect={(student) => { handleStudentSelect(student); setSelectedStudent(student); }}
                                    />
                                    {errors && <p className="text-red-500 text-xs mt-1">{errorMessage}</p>}
                                    
                                    {/* Enrolled students info for Tuition Fee */}
                                    {transType === "Tuition Fee" && Array.isArray(studentApp) && studentApp.length > 0 && (
                                        <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                                            <div className="flex items-center gap-2">
                                                <span className="text-blue-600">ℹ️</span>
                                                <p className="text-xs text-blue-700">
                                                    <strong>{studentApp.length}</strong> enrolled student{studentApp.length !== 1 ? 's' : ''} found.
                                                    {studentApp.length === 0 && " No enrolled students available for tuition payments."}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* OR Number */}
                                <div>
                                    <label className="text-xs font-medium text-gray-500 mb-1 block">Official Receipt No.</label>
                                    <input readOnly className={READONLY} value={orNumberData.LatestOrAvailable || ""} />
                                </div>

                                {/* Full name */}
                                <div>
                                    <label className="text-xs font-medium text-gray-500 mb-1 block">Full Name</label>
                                    <input readOnly className={READONLY} value={fullName || ""} />
                                </div>

                                {/* ── Tuition Fee: the student's installments and the next one to pay ── */}
                                {transType === "Tuition Fee" && fullName && (
                                    <div className="border border-blue-200 rounded-xl overflow-hidden">
                                        <div className="bg-blue-50 px-3 py-2 text-xs font-bold uppercase tracking-wide text-blue-700 border-b border-blue-200">
                                            {tuitionPlan?.PlanName ? `${tuitionPlan.PlanName} — Installments` : "Tuition Installments"}
                                        </div>
                                        {tuitionPlanLoading && <div className="p-3 text-xs text-gray-500">Loading installments...</div>}
                                        {!tuitionPlanLoading && tuitionPlanError && <div className="p-3 text-xs text-red-600">{tuitionPlanError}</div>}
                                        {!tuitionPlanLoading && !tuitionPlanError && tuitionPlan && (
                                            <>
                                                {tuitionPlan.Installments?.length > 0 && (
                                                    <table className="w-full text-xs">
                                                        <thead className="bg-gray-50">
                                                            <tr>
                                                                {["#", "Due Date", "Amount", "Paid", "Balance", "Status"].map((h) => (
                                                                    <th key={h} className="px-2 py-1.5 text-left font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200">{h}</th>
                                                                ))}
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {tuitionPlan.Installments.map((r) => (
                                                                <tr key={r.InstallmentChildId} className={r.IsNext ? "bg-blue-50 font-semibold" : ""}>
                                                                    <td className="px-2 py-1.5">{r.No}</td>
                                                                    <td className="px-2 py-1.5">{r.DueDate ? new Date(r.DueDate).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : "—"}</td>
                                                                    <td className="px-2 py-1.5">₱{fmt(r.AmountDue)}</td>
                                                                    <td className="px-2 py-1.5">₱{fmt(r.AmountPaid)}</td>
                                                                    <td className="px-2 py-1.5">₱{fmt(r.Balance)}</td>
                                                                    <td className="px-2 py-1.5">
                                                                        {r.IsNext ? <span className="text-blue-700">Next{r.IsOverdue ? " (overdue)" : ""}</span>
                                                                            : r.Status === "Paid" ? <span className="text-green-700">Paid</span>
                                                                            : <span className={r.IsOverdue ? "text-red-600" : "text-gray-500"}>{r.Status}{r.IsOverdue ? " (overdue)" : ""}</span>}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                )}
                                                <div className="px-3 py-2 text-xs border-t border-blue-100">
                                                    {tuitionPlan.NextInstallmentChildId
                                                        ? <span className="text-blue-800">Next payment: installment {tuitionPlan.NextNo}, due {tuitionPlan.NextDueDate ? new Date(tuitionPlan.NextDueDate).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : "—"}, <strong>₱{fmt(tuitionPlan.NextAmount)}</strong>. Remaining balance ₱{fmt(tuitionPlan.RemainingBalance)}.</span>
                                                        : <span className="text-gray-600">{tuitionPlan.Message}</span>}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                )}

                                {/* ── Assessment Plan breakdown ── */}
                                {transType === "Assessment Plan" && fullName && (
                                    <>
                                        {/* Plan picker */}
                                        <div>
                                            {pendingTxLoading ? (
                                                <div className="h-12 bg-gray-100 animate-pulse rounded-lg" />
                                            ) : (
                                                <SearchableSelect
                                                    options={(() => {
                                                        const pendingList = Array.isArray(pendingTxData) ? pendingTxData : [];
                                                        const uniquePlans = new Map();
                                                        pendingList.forEach((t) => {
                                                            if (!uniquePlans.has(t.TuitionChildId)) {
                                                                uniquePlans.set(t.TuitionChildId, {
                                                                    value: t.TuitionChildId,
                                                                    label: t.PlanName || "Unnamed Plan",
                                                                });
                                                            }
                                                        });
                                                        return Array.from(uniquePlans.values());
                                                    })()}
                                                    value={selectedPlan}
                                                    onChange={handlePlanSelect}
                                                    placeholder="— Select Payment Plan —"
                                                    label="Choose Assessment Plan"
                                                />
                                            )}
                                        </div>

                                        {/* Installment schedule for selected plan */}
                                        {selectedPlan && installmentRows.length > 0 && (
                                            <div className="border border-green-200 rounded-xl overflow-hidden">
                                                <div className="bg-green-50 px-3 py-2 text-xs font-bold uppercase tracking-wide text-green-700 border-b border-green-200">
                                                    {selectedPlan.label} — Payment Schedule
                                                </div>
                                                <table className="w-full text-xs">
                                                    <thead className="bg-gray-50">
                                                        <tr>
                                                            {["Payment", "Amount", "Due Date", "Status"].map((h) => (
                                                                <th key={h} className="px-3 py-2 text-left font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200">{h}</th>
                                                            ))}
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {installmentRows.map((row, i) => {
                                                            const isPaid = row.Status === "Paid";
                                                            return (
                                                                <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50/60"}>
                                                                    <td className="px-3 py-2 text-gray-700">{row.NumberOfPayment || "—"}</td>
                                                                    <td className={`px-3 py-2 font-medium ${isPaid ? "text-gray-400 line-through" : "text-gray-800"}`}>
                                                                        ₱{fmt(row.Amount)}
                                                                    </td>
                                                                    <td className="px-3 py-2 text-gray-500">
                                                                        {row.DateOfPayment ? new Date(row.DateOfPayment).toLocaleDateString("en-US", {
                                                                            month: "short", day: "numeric", year: "numeric"
                                                                        }) : "—"}
                                                                    </td>
                                                                    <td className="px-3 py-2">
                                                                        {isPaid ? (
                                                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">
                                                                                Paid
                                                                            </span>
                                                                        ) : (
                                                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-700">
                                                                                Pending
                                                                            </span>
                                                                        )}
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}

                                        {/* Miscellaneous breakdown - MOVED UP */}
                                        <div className="border border-blue-200 rounded-xl overflow-hidden">
                                            <div className="bg-blue-50 px-3 py-2 text-xs font-bold uppercase tracking-wide text-blue-700 border-b border-blue-200">
                                                Miscellaneous Fees Breakdown
                                            </div>
                                            {miscLoading ? (
                                                <div className="space-y-1 p-3">
                                                    {[...Array(3)].map((_, i) => (
                                                        <div key={i} className="h-6 bg-gray-100 animate-pulse rounded" />
                                                    ))}
                                                </div>
                                            ) : miscRows.length > 0 ? (
                                                <table className="w-full text-xs">
                                                    <thead className="bg-gray-50">
                                                        <tr>
                                                            <th className="px-3 py-2 text-left font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200">Fee Item</th>
                                                            <th className="px-3 py-2 text-right font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200">Amount</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {miscRows.map((row, i) => (
                                                            <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50/60"}>
                                                                <td className="px-3 py-2 text-gray-700">{row.FeeName || "—"}</td>
                                                                <td className="px-3 py-2 text-right font-medium text-gray-800">₱{fmt(row.Amount)}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                    <tfoot className="border-t border-gray-200 bg-blue-50">
                                                        <tr>
                                                            <td className="px-3 py-2 text-right font-bold text-blue-700 text-xs">Misc Total</td>
                                                            <td className="px-3 py-2 text-right font-bold text-blue-700 text-xs">
                                                                ₱{fmt(miscTotal)}
                                                            </td>
                                                        </tr>
                                                    </tfoot>
                                                </table>
                                            ) : (
                                                <p className="text-xs text-gray-400 italic px-3 py-3">No miscellaneous fees found for this level.</p>
                                            )}
                                        </div>

                                        {/* Number of installments to pay (for advance payment) - MOVED DOWN */}
                                        {selectedPlan && unpaidInstallments.length > 0 && (
                                            <div className="border border-purple-200 rounded-xl p-4 bg-purple-50">
                                                <label className="block text-sm font-semibold text-purple-900 mb-2">
                                                    Number of Installments to Pay
                                                </label>
                                                <div className="flex items-center gap-3">
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        max={unpaidInstallments.length}
                                                        value={numInstallmentsToPay}
                                                        onChange={(e) => {
                                                            const val = Math.max(1, Math.min(unpaidInstallments.length, Number(e.target.value)));
                                                            setNumInstallmentsToPay(val);
                                                        }}
                                                        className="w-24 px-3 py-2 text-sm rounded-lg border border-purple-300 focus:outline-none focus:ring-2 focus:ring-purple-400"
                                                    />
                                                    <span className="text-sm text-purple-700">
                                                        of {unpaidInstallments.length} unpaid installment(s)
                                                    </span>
                                                </div>
                                                <div className="mt-3 p-3 bg-white rounded-lg border border-purple-200">
                                                    <div className="flex justify-between text-sm mb-1">
                                                        <span className="text-gray-600">Installment Total:</span>
                                                        <span className="font-semibold text-gray-800">₱{fmt(calculatedAdvanceAmount)}</span>
                                                    </div>
                                                    <div className="flex justify-between text-sm mb-1">
                                                        <span className="text-gray-600">Misc Fees:</span>
                                                        <span className="font-semibold text-gray-800">₱{fmt(miscTotal)}</span>
                                                    </div>
                                                    <div className="flex justify-between text-base font-bold pt-2 border-t border-purple-200">
                                                        <span className="text-purple-900">Total Amount Due:</span>
                                                        <span className="text-purple-700">₱{fmt(calculatedAdvanceAmount + miscTotal)}</span>
                                                    </div>
                                                    {assessmentDueError && (
                                                        <p className="mt-2 text-xs text-red-600">{assessmentDueError}</p>
                                                    )}
                                                    {!assessmentDue && !assessmentDueError && (
                                                        <p className="mt-2 text-xs text-gray-500">Computing the total...</p>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}

                                {/* Price */}
                                <div>
                                    <label className="text-xs font-medium text-gray-500 mb-1 block">
                                        {transType === "Assessment Plan" ? "Amount Due (First Installment)" : transType === "Tuition Fee" ? "Amount Due (Next Installment)" : "Price"}
                                    </label>
                                    <input
                                        readOnly
                                        className={READONLY}
                                        value={transType === "Assessment Plan" ? (installmentRows[0]?.Amount || planAmount || "") : (amountValue || "")}
                                    />
                                </div>

                                {/* Add Transaction button */}
                                <button
                                    type="button"
                                    onClick={addTransaction}
                                    className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition w-full justify-center"
                                >
                                    <Plus size={16} /> Add Transaction
                                </button>
                            </div>
                        )}

                        {/* Added transactions list */}
                        {transactions.length > 0 && (
                            <div>
                                <h3 className="text-sm font-semibold text-gray-700 border-b pb-2 mb-3">
                                    Receipt Items ({transactions.length})
                                </h3>
                                <div className="space-y-2">
                                    {transactions.map((t) => (
                                        <TransactionCard key={t.id} t={t} onRemove={removeTransaction} />
                                    ))}
                                </div>

                                {/* Running total */}
                                <div className="mt-3 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 space-y-1.5 text-sm">
                                    <div className="flex justify-between text-gray-600">
                                        <span>Subtotal</span>
                                        <span className="font-medium">₱{fmt(transactionsTotal)}</span>
                                    </div>
                                    {totalAmount > 0 && (
                                        <div className="flex justify-between text-gray-600">
                                            <span>Current Entry</span>
                                            <span className="font-medium">₱{fmt(totalAmount)}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between font-bold text-gray-900 border-t border-gray-200 pt-1.5">
                                        <span>Grand Total</span>
                                        <span className="text-green-700">₱{fmt(grandTotal)}</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ── Summary-level payment section (shown when cart has items) ── */}
                        {transactions.length > 0 && (
                            <div className="border border-blue-300 rounded-xl p-4 bg-blue-50 space-y-4">
                                <h3 className="text-sm font-bold text-blue-900 border-b border-blue-200 pb-2">
                                    💳 Payment Details
                                </h3>

                                {/* Amount tendered */}
                                <div>
                                    <label className="text-xs font-medium text-gray-700 mb-1 block">
                                        Amount Tendered <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        placeholder="Enter total amount tendered"
                                        className={`${INPUT} ${summaryErrors.amount ? "border-red-500" : ""}`}
                                        value={summaryAmountToPay}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            setSummaryAmountToPay(val);
                                            const cash = Number(val || 0);
                                            const diff = cash - transactionsTotal;
                                            setSummaryChange(diff >= 0 ? diff : 0);
                                            setSummaryOverpayment(diff > 0 ? diff : 0);
                                            setSummaryErrors(prev => ({ ...prev, amount: false }));
                                            // Reset advance choice when amount changes
                                            if (advanceChoice && diff <= 0) {
                                                setAdvanceChoice(null);
                                            }
                                        }}
                                    />
                                    {summaryErrors.amount && (
                                        <p className="text-red-500 text-xs mt-1">{summaryErrors.amountMsg}</p>
                                    )}
                                    {Number(summaryAmountToPay) > 0 && (
                                        <div className="mt-2 space-y-2">
                                            <p className={`text-xs font-medium ${summaryChange >= 0 ? "text-emerald-600" : "text-amber-600"}`}>
                                                {summaryChange >= 0 
                                                    ? `Change: ₱${fmt(summaryChange)}` 
                                                    : `Short by ₱${fmt(Math.abs(summaryChange))}`}
                                            </p>
                                            
                                            {/* Overpayment choice section */}
                                            {summaryOverpayment > 0 && (
                                                <div className="border border-orange-300 rounded-lg p-3 bg-orange-50 space-y-3">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-lg">💰</span>
                                                        <p className="text-sm font-semibold text-orange-800">
                                                            Overpayment: ₱{fmt(summaryOverpayment)}
                                                        </p>
                                                    </div>
                                                    
                                                    <div className="space-y-2">
                                                        <p className="text-xs text-orange-700 font-medium">
                                                            How would you like to handle the overpayment?
                                                        </p>
                                                        
                                                        <div className="space-y-2">
                                                            <label className="flex items-center gap-2 cursor-pointer">
                                                                <input
                                                                    type="radio"
                                                                    name="overpaymentChoice"
                                                                    value="change"
                                                                    checked={advanceChoice === "change"}
                                                                    onChange={(e) => {
                                                                        setAdvanceChoice(e.target.value);
                                                                        setAdvanceStudentId(null); // Reset student selection
                                                                    }}
                                                                    className="w-4 h-4 text-green-600 focus:ring-green-500"
                                                                />
                                                                <span className="text-sm text-gray-700">
                                                                    💵 Give as <strong>Change</strong> (Cash back to customer)
                                                                </span>
                                                            </label>
                                                            
                                                            <label className="flex items-center gap-2 cursor-pointer">
                                                                <input
                                                                    type="radio"
                                                                    name="overpaymentChoice"
                                                                    value="advance"
                                                                    checked={advanceChoice === "advance"}
                                                                    onChange={(e) => setAdvanceChoice(e.target.value)}
                                                                    className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                                                                />
                                                                <span className="text-sm text-gray-700">
                                                                    🏦 Keep as <strong>Advance Payment</strong> (Credit stored in system)
                                                                </span>
                                                            </label>
                                                        </div>
                                                        
                                                        {/* Student selector for advance payment (when advance is chosen) */}
                                                        {advanceChoice === "advance" && (
                                                            <div className="mt-3 p-3 bg-blue-50 border border-blue-300 rounded-lg space-y-2">
                                                                <label className="text-xs font-semibold text-blue-900 block">
                                                                    Which student should receive the ₱{fmt(summaryOverpayment)} advance credit? <span className="text-red-500">*</span>
                                                                </label>
                                                                <select
                                                                    value={advanceStudentId || ""}
                                                                    onChange={(e) => {
                                                                        setAdvanceStudentId(Number(e.target.value));
                                                                        setSummaryErrors(prev => ({ ...prev, advanceStudent: false }));
                                                                    }}
                                                                    className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                                                        summaryErrors.advanceStudent ? "border-red-500" : "border-blue-300"
                                                                    }`}
                                                                >
                                                                    <option value="">-- Select Student --</option>
                                                                    {(() => {
                                                                        // Get unique students from transactions
                                                                        const uniqueStudents = new Map();
                                                                        transactions.forEach(t => {
                                                                            if (!uniqueStudents.has(t.userFormId)) {
                                                                                uniqueStudents.set(t.userFormId, {
                                                                                    id: t.userFormId,
                                                                                    name: t.fullName,
                                                                                    reference: t.referenceNumber
                                                                                });
                                                                            }
                                                                        });
                                                                        return Array.from(uniqueStudents.values()).map(student => (
                                                                            <option key={student.id} value={student.id}>
                                                                                {student.name} ({student.reference})
                                                                            </option>
                                                                        ));
                                                                    })()}
                                                                </select>
                                                                {summaryErrors.advanceStudent && (
                                                                    <p className="text-red-500 text-xs">{summaryErrors.advanceStudentMsg}</p>
                                                                )}
                                                                <p className="text-xs text-blue-700 italic">
                                                                    💡 The selected student will have ₱{fmt(summaryOverpayment)} added to their account as advance payment credit.
                                                                </p>
                                                            </div>
                                                        )}
                                                        
                                                        {advanceChoice && (
                                                            <div className={`mt-2 p-2 rounded text-xs font-medium ${
                                                                advanceChoice === "change" 
                                                                    ? "bg-green-100 text-green-700 border border-green-300" 
                                                                    : "bg-blue-100 text-blue-700 border border-blue-300"
                                                            }`}>
                                                                {advanceChoice === "change" 
                                                                    ? `✅ Customer will receive ₱${fmt(summaryOverpayment)} as cash change`
                                                                    : advanceStudentId 
                                                                        ? `✅ ₱${fmt(summaryOverpayment)} will be stored as advance payment credit for ${transactions.find(t => t.userFormId === advanceStudentId)?.fullName || 'selected student'}`
                                                                        : `⚠️ Please select which student should receive the advance credit`
                                                                }
                                                            </div>
                                                        )}
                                                        
                                                        {/* Error message for overpayment choice */}
                                                        {summaryErrors.advance && (
                                                            <p className="text-red-500 text-xs mt-1">
                                                                {summaryErrors.advanceMsg}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Mode of payment */}
                                <div>
                                    <SearchableSelect
                                        options={paymentOptions}
                                        value={summaryPaymentMode}
                                        onChange={(mode) => {
                                            setSummaryPaymentMode(mode);
                                            setSummaryErrors(prev => ({ ...prev, mode: false }));
                                        }}
                                        placeholder="— Select Payment Mode —"
                                        label="Mode of Payment"
                                    />
                                    {summaryErrors.mode && (
                                        <p className="text-red-500 text-xs mt-1">{summaryErrors.modeMsg}</p>
                                    )}
                                </div>

                                {/* Check number (conditional) */}
                                {summaryPaymentMode?.value === "Check" && (
                                    <div>
                                        <label className="text-xs font-medium text-gray-700 mb-1 block">
                                            Check Number <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Enter check number"
                                            className={`${INPUT} ${summaryErrors.check ? "border-red-500" : ""}`}
                                            value={summaryCheckNumber}
                                            onChange={(e) => {
                                                setSummaryCheckNumber(e.target.value);
                                                setSummaryErrors(prev => ({ ...prev, check: false }));
                                            }}
                                        />
                                        {summaryErrors.check && (
                                            <p className="text-red-500 text-xs mt-1">{summaryErrors.checkMsg}</p>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Print button */}
                        <button
                            type="button"
                            onClick={handlePrint}
                            disabled={!canPrint}
                            className="flex items-center justify-center gap-2 w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Printer size={17} /> Print Receipt
                        </button>

                        {/* Dot-matrix printer status */}
                        {isPrinterSupported() && (
                            <div className="flex items-center justify-between text-xs text-gray-500">
                                <span className={printerReady ? "text-green-600" : "text-amber-600"}>
                                    {printerReady ? "● Printer connected" : "● Printer not connected"}
                                </span>
                                {printerReady ? (
                                    <button
                                        type="button"
                                        onClick={handleTestPrint}
                                        className="text-blue-600 hover:underline font-medium"
                                    >
                                        Test print
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleConnectPrinter}
                                        className="text-blue-600 hover:underline font-medium"
                                    >
                                        Connect printer
                                    </button>
                                )}
                            </div>
                        )}
                        {printerError && <p className="text-xs text-red-500">{printerError}</p>}
                    </div>

                    {/* ── RIGHT: Receipt preview panel ─────────────────────── */}
                    <div className="lg:col-span-2">
                        <ReceiptPanel
                            orNumber={orNumberData.LatestOrAvailable}
                            transactions={transactions}
                            dailyBalance={dailyBalance}
                            realtimeBalance={realtimeBalance}
                            summaryAmountToPay={summaryAmountToPay}
                            summaryChange={summaryChange}
                            summaryPaymentMode={summaryPaymentMode}
                            summaryCheckNumber={summaryCheckNumber}
                            summaryOverpayment={summaryOverpayment}
                            advanceChoice={advanceChoice}
                        />
                    </div>
                </div>
            </div>

            {/* ── Preview Modal ─────────────────────────────────────────────── */}
            <ModalComponent
                isOpen={isPreviewModal}
                onClose={() => setIsPreviewModal(false)}
                title="Receipt Preview"
                size="w-[900px]"
                maxHeight="100vh"
                body={
                    <div className="flex justify-center items-center p-4">
                        <div className="w-full flex flex-col gap-2">
                            <div className="border rounded-lg shadow overflow-hidden flex justify-center items-center">
                                {receiptLoading ? (
                                    <div className="flex items-center justify-center h-[60vh] text-gray-400">Loading preview...</div>
                                ) : receiptData?.PdfBase64 ? (
                                    <iframe
                                        src={`data:application/pdf;base64,${receiptData.PdfBase64}`}
                                        className="w-full h-[60vh]"
                                        title="Receipt Preview"
                                    />
                                ) : (
                                    <div className="flex items-center justify-center h-[60vh] text-gray-400">No preview available</div>
                                )}
                            </div>
                        </div>
                    </div>
                }
                buttons={[
                    { label: "Submit & Print", type: "green", closeOnClick: false, onClick: () => { setIsPreviewModal(false); setIsConfirmModal(true); } },
                    { label: "Close", type: "red", onClick: () => setIsPreviewModal(false) },
                ]}
            />

            {/* ── Confirm Modal ──────────────────────────────────────────────── */}
            <ModalComponent
                isOpen={isConfirmModal}
                onClose={() => setIsConfirmModal(false)}
                title={<span className="font-bold text-lg text-red-700">Confirm Payment</span>}
                body={
                    <div className="space-y-2 text-sm text-gray-700">
                        <p>Are you sure you want to submit and print this receipt?</p>
                        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-1 text-xs">
                            <div className="flex justify-between">
                                <span className="text-gray-400">Transactions</span>
                                <span className="font-semibold">{transactions.length || 1}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-400">Total Amount</span>
                                <span className="font-semibold text-green-700">₱{fmt(grandTotal || priceToUse)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-400">OR No.</span>
                                <span className="font-semibold">{orNumberData.LatestOrAvailable || "—"}</span>
                            </div>
                        </div>
                        <p className="text-xs text-gray-400">This action cannot be undone.</p>
                    </div>
                }
                buttons={[
                    { label: "Yes, Submit & Print", type: "green", closeOnClick: false, onClick: handleSubmitAndPrint },
                    { label: "Cancel", type: "red", onClick: () => setIsConfirmModal(false) },
                ]}
            />

            {/* ── Starting Balance Modal ────────────────────────────────────── */}
            <ModalComponent
                isOpen={isStartBalanceModal}
                onClose={() => {}} // Prevent closing by clicking outside
                title={<span className="font-bold text-lg text-red-700">⚠️ Starting Balance Required</span>}
                size="md"
                showCloseButton={false} // Don't show X button
                body={
                    <div className="space-y-4">
                        <div className="bg-yellow-50 border border-yellow-400 text-yellow-700 px-4 py-3 rounded-lg">
                            <p className="text-sm">
                                <strong className="font-bold">Note:</strong> You must enter your starting drawer balance before proceeding with transactions.
                            </p>
                        </div>
                        <div>
                            <label className="text-xs font-medium text-gray-700 mb-1 block">
                                Starting Balance Amount <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-2.5 text-gray-500 font-semibold">₱</span>
                                <input
                                    type="number"
                                    step="0.01"
                                    placeholder="0.00"
                                    className={`${INPUT} pl-8 ${startBalanceError ? 'border-red-500' : ''}`}
                                    value={startingBalance}
                                    onChange={(e) => {
                                        setStartingBalance(e.target.value);
                                        setStartBalanceError("");
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            handleStartBalanceSubmit();
                                        }
                                    }}
                                />
                            </div>
                            {startBalanceError && (
                                <p className="text-red-500 text-xs mt-1">{startBalanceError}</p>
                            )}
                        </div>
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
                            💡 This amount represents the cash in your drawer at the start of your shift.
                        </div>
                    </div>
                }
                buttons={[
                    { label: "Submit", type: "green", closeOnClick: false, onClick: handleStartBalanceSubmit },
                ]}
            />

            {/* ── Close Drawer Modal ────────────────────────────────────────── */}
            <ModalComponent
                isOpen={isCloseDrawerModal}
                onClose={() => setIsCloseDrawerModal(false)}
                title="Close Cash Drawer"
                size="md"
                body={
                    <div className="space-y-4">
                        <p className="text-sm text-gray-600">
                            Count your cash and enter the closing amount. The system will calculate any discrepancies.
                        </p>
                        
                        {/* Expected vs Actual */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                                <p className="text-xs text-blue-600 font-medium mb-1">Expected Amount</p>
                                <p className="text-lg font-bold text-blue-700">₱{fmt(realtimeBalance?.Amount || 0)}</p>
                            </div>
                            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                                <p className="text-xs text-green-600 font-medium mb-1">Starting Balance</p>
                                <p className="text-lg font-bold text-green-700">₱{fmt(dailyBalance?.Amount || 0)}</p>
                            </div>
                        </div>

                        <div>
                            <label className="text-xs font-medium text-gray-700 mb-1 block">
                                Actual Cash Count <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-2.5 text-gray-500 font-semibold">₱</span>
                                <input
                                    type="number"
                                    step="0.01"
                                    placeholder="0.00"
                                    className={`${INPUT} pl-8 ${closeDrawerErrors.amount ? 'border-red-500' : ''}`}
                                    value={closingAmount}
                                    onChange={(e) => {
                                        setClosingAmount(e.target.value);
                                        setCloseDrawerErrors({});
                                    }}
                                />
                            </div>
                            {closeDrawerErrors.amount && (
                                <p className="text-red-500 text-xs mt-1">{closeDrawerErrors.amount}</p>
                            )}
                        </div>

                        {/* Discrepancy warning */}
                        {closingAmount && Number(closingAmount) !== Number(realtimeBalance?.Amount || 0) && (
                            <div className={`border rounded-lg p-3 text-sm ${
                                Number(closingAmount) > Number(realtimeBalance?.Amount || 0) 
                                    ? 'bg-amber-50 border-amber-200 text-amber-700' 
                                    : 'bg-red-50 border-red-200 text-red-700'
                            }`}>
                                <p className="font-semibold mb-1">
                                    {Number(closingAmount) > Number(realtimeBalance?.Amount || 0) ? '⚠️ Overage Detected' : '⚠️ Shortage Detected'}
                                </p>
                                <p>
                                    Difference: ₱{fmt(Math.abs(Number(closingAmount) - Number(realtimeBalance?.Amount || 0)))}
                                </p>
                            </div>
                        )}

                        <div>
                            <label className="text-xs font-medium text-gray-700 mb-1 block">
                                Remarks (Optional)
                            </label>
                            <textarea
                                rows={3}
                                placeholder="Enter any notes or explanations..."
                                className={INPUT}
                                value={closingRemarks}
                                onChange={(e) => setClosingRemarks(e.target.value)}
                            />
                        </div>
                    </div>
                }
                buttons={[
                    { label: "Close Drawer", type: "red", closeOnClick: false, onClick: handleCloseDrawerConfirm },
                    { label: "Cancel", type: "gray", onClick: () => setIsCloseDrawerModal(false) },
                ]}
            />

            {/* ── Close Drawer Confirmation Modal ───────────────────────────── */}
            <ModalComponent
                isOpen={isCloseDrawerConfirmModal}
                onClose={() => setIsCloseDrawerConfirmModal(false)}
                title="Confirm Close Drawer"
                size="md"
                body={
                    <div className="space-y-4">
                        <p className="text-sm text-gray-600">
                            You are about to close your cash drawer. Please review the details:
                        </p>
                        
                        <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-gray-600">Starting Balance:</span>
                                <span className="font-semibold">₱{fmt(dailyBalance?.Amount || 0)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-600">Expected Amount:</span>
                                <span className="font-semibold">₱{fmt(realtimeBalance?.Amount || 0)}</span>
                            </div>
                            <div className="flex justify-between border-t pt-2">
                                <span className="text-gray-600">Actual Cash Count:</span>
                                <span className="font-bold text-lg">₱{fmt(closingAmount)}</span>
                            </div>
                            {Number(closingAmount) !== Number(realtimeBalance?.Amount || 0) && (
                                <div className={`flex justify-between border-t pt-2 ${
                                    Number(closingAmount) > Number(realtimeBalance?.Amount || 0) 
                                        ? 'text-amber-600' 
                                        : 'text-red-600'
                                }`}>
                                    <span className="font-semibold">
                                        {Number(closingAmount) > Number(realtimeBalance?.Amount || 0) ? 'Overage:' : 'Shortage:'}
                                    </span>
                                    <span className="font-bold">₱{fmt(Math.abs(Number(closingAmount) - Number(realtimeBalance?.Amount || 0)))}</span>
                                </div>
                            )}
                            {closingRemarks && (
                                <div className="border-t pt-2">
                                    <p className="text-gray-600 text-xs mb-1">Remarks:</p>
                                    <p className="text-gray-800">{closingRemarks}</p>
                                </div>
                            )}
                        </div>

                        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
                            🔒 <strong>Warning:</strong> This action cannot be undone. Make sure all transactions are completed.
                        </div>
                    </div>
                }
                buttons={[
                    { label: "Confirm & Close", type: "red", closeOnClick: false, onClick: handleFinalCloseDrawer },
                    { label: "Cancel", type: "gray", onClick: () => setIsCloseDrawerConfirmModal(false) },
                ]}
            />
        </div>
    );
};

export default PaymentComponent;
