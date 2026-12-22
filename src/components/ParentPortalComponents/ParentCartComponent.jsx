import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ShoppingCart, Trash2, Plus, Minus, Check } from "lucide-react";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import {
  fetchPaymentStudentsData,
  fetchPayableItemsData,
  fetchCartCheckoutData,
} from "../../states/ParentState/Action";

const peso = (n) =>
  `\u20B1${Number(n || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDate = (d) => (d ? new Date(d).toLocaleDateString("en-PH") : "");

const studentLabel = (s) => `${s.Lname}, ${s.Fname} ${s.Mname || ""}`.trim();

// Amount of one cart line. The server recomputes this at checkout; this is for display only.
// Assessment Plan: the first N installments (StepAmounts) + the miscellaneous fees.
const lineAmount = (item, line) => {
  if (item.AllowPartial) return Number(line.amount) || 0;
  const bundle = (item.BundledItems || []).reduce((s, b) => s + Number(b.Amount || 0), 0);
  if (item.StepAmounts?.length) {
    return item.StepAmounts.slice(0, line.quantity).reduce((s, a) => s + Number(a || 0), 0) + bundle;
  }
  return item.UnitAmount * line.quantity + bundle;
};

const lineError = (item, line) => {
  if (!item.AllowPartial) return "";
  const v = Number(line.amount);
  if (!line.amount || Number.isNaN(v) || v <= 0) return "Enter an amount.";
  if (v < item.MinAmount) return `Minimum is ${peso(item.MinAmount)}.`;
  if (v > item.MaxAmount) return `Maximum is ${peso(item.MaxAmount)}.`;
  return "";
};

const ItemCard = ({ item, inCart, onAdd }) => (
  <div className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md">
    <div>
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-800">{item.Title}</h3>
        <span className="whitespace-nowrap text-sm font-bold text-green-700">
          {peso(item.UnitAmount)}
        </span>
      </div>
      {item.Description && <p className="mt-1 text-xs text-gray-500">{item.Description}</p>}
      {item.DueDate && <p className="mt-1 text-xs text-gray-400">Due {formatDate(item.DueDate)}</p>}
      {item.BundledItems?.length > 0 && (
        <ul className="mt-2 space-y-0.5 rounded-lg bg-gray-50 p-2 text-xs text-gray-600">
          {item.BundledItems.map((b, i) => (
            <li key={i} className="flex justify-between gap-2">
              <span>+ {b.Title}</span>
              <span>{peso(b.Amount)}</span>
            </li>
          ))}
        </ul>
      )}
      {item.AllowPartial && (
        <p className="mt-2 text-xs text-blue-600">Partial payment allowed</p>
      )}
    </div>
    <button
      type="button"
      onClick={() => onAdd(item)}
      disabled={inCart}
      className={`mt-4 flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-white transition ${
        inCart ? "cursor-not-allowed bg-gray-300" : "bg-green-600 hover:bg-green-700"
      }`}
    >
      {inCart ? <Check size={16} /> : <ShoppingCart size={16} />}
      {inCart ? "In cart" : "Add to cart"}
    </button>
  </div>
);

const CartLine = ({ item, line, onChange, onRemove }) => {
  const err = lineError(item, line);
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-gray-800">{item.Title}</p>
        <button
          type="button"
          onClick={() => onRemove(item.ItemKey)}
          className="text-red-400 transition hover:text-red-600"
          aria-label={`Remove ${item.Title}`}
        >
          <Trash2 size={16} />
        </button>
      </div>

      {item.AllowPartial ? (
        <div className="mt-2">
          <label className="mb-1 block text-xs text-gray-500">
            Amount to pay (max {peso(item.MaxAmount)})
          </label>
          <input
            type="number"
            min={item.MinAmount}
            max={item.MaxAmount}
            step="0.01"
            value={line.amount}
            onChange={(e) => onChange(item.ItemKey, { amount: e.target.value })}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
          />
          {err && <p className="mt-1 text-xs text-red-500">{err}</p>}
        </div>
      ) : (
        item.AllowQuantity && (
          <div className="mt-2 flex items-center gap-2">
            {item.QuantityLabel && <span className="text-xs text-gray-500">{item.QuantityLabel}</span>}
            <button
              type="button"
              disabled={line.quantity <= 1}
              onClick={() => onChange(item.ItemKey, { quantity: line.quantity - 1 })}
              className="rounded-md border border-gray-300 p-1 disabled:opacity-40"
              aria-label="Decrease quantity"
            >
              <Minus size={14} />
            </button>
            <span className="w-8 text-center text-sm">{line.quantity}</span>
            {item.StepAmounts?.length > 0 && <span className="text-xs text-gray-400">of {item.MaxQuantity}</span>}
            <button
              type="button"
              disabled={line.quantity >= item.MaxQuantity}
              onClick={() => onChange(item.ItemKey, { quantity: line.quantity + 1 })}
              className="rounded-md border border-gray-300 p-1 disabled:opacity-40"
              aria-label="Increase quantity"
            >
              <Plus size={14} />
            </button>
          </div>
        )
      )}

      {item.BundledItems?.length > 0 && (
        <p className="mt-2 text-xs text-gray-400">
          Includes {item.BundledItems.length} miscellaneous fee(s)
        </p>
      )}
      <p className="mt-2 text-right text-sm font-semibold text-green-700">
        {peso(lineAmount(item, line))}
      </p>
    </div>
  );
};

/**
 * Shopping-cart payment for the parent portal.
 * Props: userId, studentRow (optional; locks the student), onPaid (optional callback).
 */
const ParentCartComponent = ({ userId, studentRow = null, onPaid }) => {
  const dispatch = useDispatch();
  const students = useSelector((s) => s.parent.paymentStudentsState?.data || []);
  const studentsLoading = useSelector((s) => s.parent.paymentStudentsState?.loading || false);
  const payable = useSelector((s) => s.parent.payableItemsState?.data);
  const payableLoading = useSelector((s) => s.parent.payableItemsState?.loading || false);
  const payableError = useSelector((s) => s.parent.payableItemsState?.error || "");

  const [studentId, setStudentId] = useState(studentRow?.StudentId ?? "");
  const [cart, setCart] = useState([]);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [result, setResult] = useState(null); // { ok, message }
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLock = useRef(false);

  useEffect(() => {
    if (!studentRow && userId) dispatch(fetchPaymentStudentsData(userId));
  }, [dispatch, userId, studentRow]);

  useEffect(() => {
    setCart([]);
    if (studentId) dispatch(fetchPayableItemsData(studentId));
  }, [dispatch, studentId]);

  useEffect(() => {
    if (studentRow?.StudentId) setStudentId(studentRow.StudentId);
  }, [studentRow]);

  const items = useMemo(
    () => (payable && String(payable.StudentId) === String(studentId) ? payable.Items || [] : []),
    [payable, studentId]
  );
  const itemsByKey = useMemo(() => new Map(items.map((i) => [i.ItemKey, i])), [items]);
  const cartKeys = useMemo(() => new Set(cart.map((c) => c.itemKey)), [cart]);

  const addToCart = (item) => {
    setCart((prev) => {
      const withoutGroup = item.ExclusiveGroup
        ? prev.filter((c) => itemsByKey.get(c.itemKey)?.ExclusiveGroup !== item.ExclusiveGroup)
        : prev;
      return [
        ...withoutGroup,
        { itemKey: item.ItemKey, quantity: 1, amount: item.AllowPartial ? String(item.MaxAmount) : "" },
      ];
    });
  };
  const updateLine = (key, patch) =>
    setCart((prev) => prev.map((c) => (c.itemKey === key ? { ...c, ...patch } : c)));
  const removeLine = (key) => setCart((prev) => prev.filter((c) => c.itemKey !== key));

  const cartRows = cart
    .map((line) => ({ line, item: itemsByKey.get(line.itemKey) }))
    .filter((r) => r.item);
  const total = cartRows.reduce((s, r) => s + lineAmount(r.item, r.line), 0);
  const hasErrors = cartRows.some((r) => lineError(r.item, r.line));
  const canCheckout = cartRows.length > 0 && !hasErrors && !isSubmitting && total > 0;

  const handleCheckout = useCallback(async () => {
    if (submitLock.current) return;
    submitLock.current = true;
    setIsSubmitting(true);
    // Only keys, quantities and (for partial items) the amount are sent; the server recomputes everything.
    const payload = {
      StudentId: Number(studentId),
      Items: cartRows.map(({ item, line }) => ({
        ItemKey: item.ItemKey,
        Quantity: item.AllowQuantity ? line.quantity : 1,
        Amount: item.AllowPartial ? Number(line.amount) : null,
      })),
    };
    const res = await dispatch(fetchCartCheckoutData(payload));
    submitLock.current = false;
    setIsSubmitting(false);
    setIsConfirmOpen(false);
    if (res.ok && res.data?.RedirectUrl) {
      // Paynamics: the parent finishes paying on the gateway page; the school confirms it from the gateway notification
      window.location.assign(res.data.RedirectUrl);
      return;
    }
    if (res.ok) {
      setResult({
        ok: true,
        message: res.data?.Message || `Payment of ${peso(res.data?.TotalAmount)} was recorded successfully.`,
      });
      setCart([]);
      dispatch(fetchPayableItemsData(studentId));
      if (onPaid) onPaid();
    } else {
      setResult({ ok: false, message: res.error || "Payment failed. Please try again." });
    }
  }, [cartRows, dispatch, onPaid, studentId]);

  return (
    <div className="space-y-4 text-left">
      {/* Student picker */}
      {studentRow ? (
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm">
          <span className="text-gray-500">Student: </span>
          <span className="font-semibold text-gray-800">{studentLabel(studentRow)}</span>
        </div>
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <label className="mb-1 block text-sm font-medium text-gray-600" htmlFor="cart-student">
            Select student
          </label>
          <select
            id="cart-student"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            disabled={studentsLoading || isSubmitting}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
          >
            <option value="">{studentsLoading ? "Loading students..." : "-- Choose a student --"}</option>
            {students.map((s) => (
              <option key={s.StudentId} value={s.StudentId}>
                {studentLabel(s)} {s.LevelName ? `(${s.LevelName})` : ""}
              </option>
            ))}
          </select>
        </div>
      )}

      {payable?.TestMode && String(payable.StudentId) === String(studentId) && (
        <p className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
          Test mode: the online payment gateway is not active yet. Checkout records a test payment and no money is charged.
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Payable items */}
        <div className="lg:col-span-2">
          <h2 className="mb-3 text-base font-semibold text-gray-800">Payable items</h2>
          {!studentId ? (
            <p className="rounded-xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-400">
              Choose a student to see what can be paid.
            </p>
          ) : payableLoading ? (
            <p className="p-6 text-center text-sm text-gray-400">Loading payable items...</p>
          ) : payableError ? (
            <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">{payableError}</p>
          ) : items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-400">
              {payable?.Notice || "Nothing is payable for this student right now."}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {payable?.Notice && (
                <p className="sm:col-span-2 rounded-xl border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">{payable.Notice}</p>
              )}
              {items.map((item) => (
                <ItemCard key={item.ItemKey} item={item} inCart={cartKeys.has(item.ItemKey)} onAdd={addToCart} />
              ))}
            </div>
          )}
        </div>

        {/* Cart panel */}
        <aside className="h-fit rounded-2xl border border-gray-200 bg-gray-50 p-4 lg:sticky lg:top-2">
          <div className="mb-3 flex items-center gap-2">
            <ShoppingCart size={18} className="text-green-700" />
            <h2 className="text-base font-semibold text-gray-800">Your cart ({cartRows.length})</h2>
          </div>
          {cartRows.length === 0 ? (
            <p className="py-6 text-center text-sm italic text-gray-400">Your cart is empty.</p>
          ) : (
            <div className="space-y-3">
              {cartRows.map(({ item, line }) => (
                <CartLine key={item.ItemKey} item={item} line={line} onChange={updateLine} onRemove={removeLine} />
              ))}
            </div>
          )}
          <div className="mt-4 flex items-center justify-between border-t border-gray-300 pt-3">
            <span className="text-sm font-semibold text-gray-700">Total</span>
            <span className="text-lg font-bold text-green-700">{peso(total)}</span>
          </div>
          <button
            type="button"
            disabled={!canCheckout}
            onClick={() => setIsConfirmOpen(true)}
            className={`mt-3 w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition ${
              canCheckout ? "bg-green-600 hover:bg-green-700" : "cursor-not-allowed bg-gray-300"
            }`}
          >
            {isSubmitting ? "Processing..." : "Checkout"}
          </button>
        </aside>
      </div>

      <ModalComponent
        isOpen={isConfirmOpen}
        onClose={() => !isSubmitting && setIsConfirmOpen(false)}
        title="Warning"
        body={
          <div className="space-y-2 text-sm text-gray-700">
            <p>
              You are about to pay <strong className="text-green-700">{peso(total)}</strong> for{" "}
              <strong>{cartRows.length}</strong> item(s).
            </p>
            <p className="text-xs text-gray-400">The final amount is confirmed by the school system. This cannot be undone.</p>
          </div>
        }
        buttons={[
          {
            label: isSubmitting ? "Processing..." : "Yes, pay now",
            type: "green",
            closeOnClick: false,
            onClick: handleCheckout,
          },
          { label: "Cancel", type: "red", closeOnClick: false, onClick: () => !isSubmitting && setIsConfirmOpen(false) },
        ]}
      />

      <ModalComponent
        isOpen={!!result}
        onClose={() => setResult(null)}
        title={result?.ok ? "Success" : "Error"}
        body={result?.message || ""}
        buttons={[{ label: "OK", type: result?.ok ? "green" : "red", onClick: () => setResult(null) }]}
      />
    </div>
  );
};

export default ParentCartComponent;
