import { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ParentCartComponent from "../../components/ParentPortalComponents/ParentCartComponent";
import { fetchParentTransactionHistoryData } from "../../states/ParentState/Action";

const peso = (n) =>
  `\u20B1${Number(n || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const PAGE_SIZE = 10;

// Payments of the signed-in parent's children (the API returns only their own transactions)
const PaymentHistory = ({ refreshKey }) => {
  const dispatch = useDispatch();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await dispatch(fetchParentTransactionHistoryData("", "", page, PAGE_SIZE, ""));
    setLoading(false);
    if (res?.ok) {
      setRows(Array.isArray(res.data) ? res.data : []);
      setTotal(Number(res.totalRecords || 0));
    } else {
      setError("Could not load the payment history.");
    }
  }, [dispatch, page]);

  useEffect(() => { load(); }, [load, refreshKey]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return (
    <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <h2 className="mb-3 text-base font-semibold text-gray-800">Payment history</h2>
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2">Student</th>
              <th className="px-3 py-2">Payment for</th>
              <th className="px-3 py-2">SI No.</th>
              <th className="px-3 py-2">Mode</th>
              <th className="px-3 py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-3 py-6 text-center text-gray-400">Loading...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={6} className="px-3 py-6 text-center text-gray-400">No payments yet.</td></tr>
            ) : rows.map((r, i) => (
              <tr key={`${r.TransId}-${i}`} className="border-t border-gray-100">
                <td className="px-3 py-2 whitespace-nowrap">{r.DateCreated ? new Date(r.DateCreated).toLocaleDateString("en-PH") : ""}</td>
                <td className="px-3 py-2">{`${r.Lname || ""}, ${r.Fname || ""}`.replace(/^, |, $/g, "")}</td>
                <td className="px-3 py-2">{r.TypeOfTransaction}</td>
                <td className="px-3 py-2">{r.OrNumberUsed || "-"}</td>
                <td className="px-3 py-2">{r.ModeOfPayment || "-"}</td>
                <td className="px-3 py-2 text-right font-medium">{peso(r.Amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {total > PAGE_SIZE && (
        <div className="mt-3 flex items-center justify-end gap-2 text-sm">
          <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-gray-300 px-3 py-1 disabled:opacity-40">Previous</button>
          <span className="text-gray-500">Page {page} of {pages}</span>
          <button type="button" disabled={page >= pages || loading} onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-gray-300 px-3 py-1 disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  );
};

const OnlinePayment = () => {
  const [user, setUser] = useState(null);
  const [historyKey, setHistoryKey] = useState(0);
  useEffect(() => {
    const savedUser = localStorage.getItem("userData");
    if (savedUser) setUser(JSON.parse(savedUser));
    document.title = "Online Payment";
  }, []);
  const breadcrumbItems = [
    { label: "Dashboard", href: "/parent/dashboard" },
    { label: "Online Payment", href: "/parent/onlinepayment" },
  ];
  return (
    <div className="p-4 sm:p-6">
      <Breadcrumb items={breadcrumbItems} />
      <h1 className="mb-4 mt-2 text-2xl font-bold text-gray-800">Online Payment</h1>
      {user ? <ParentCartComponent userId={user.UserId} onPaid={() => setHistoryKey((k) => k + 1)} /> : null}
      {user ? <PaymentHistory refreshKey={historyKey} /> : null}
    </div>
  );
};
export default OnlinePayment;
