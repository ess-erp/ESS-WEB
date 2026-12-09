// services/dotMatrixPrinter.js
// Driverless printing for the Epson LX-310 (ESC/P, 9-pin dot matrix) using WebUSB.
// Sends raw bytes straight to the printer: no print dialog, no Windows printer driver.
//
// Requirements:
//  - Chrome or Edge, served over HTTPS (or localhost).
//  - On Windows the printer's USB interface must use the WinUSB driver
//    (install once per PC with Zadig), otherwise Windows' usbprint driver blocks WebUSB.

const EPSON_VENDOR_ID = 0x04b8;
const PRINTER_CLASS = 0x07;

const ESC = 0x1b;
const CMD = {
  INIT: [ESC, 0x40],           // ESC @    reset printer
  DRAFT: [ESC, 0x78, 0x00],    // ESC x 0  draft mode (fast, good for carbon copies)
  PICA: [ESC, 0x50],           // ESC P    10 cpi
  BOLD_ON: [ESC, 0x45],        // ESC E
  BOLD_OFF: [ESC, 0x46],       // ESC F
  FORM_FEED: [0x0c],
};

const LINE_WIDTH = 40; // characters per line at 10 cpi; the LX-310 allows up to 80

let device = null;
let outEndpoint = null;
let interfaceNumber = null;

export const isPrinterSupported = () => typeof navigator !== "undefined" && !!navigator.usb;
export const isPrinterConnected = () => !!device && device.opened;

const openDevice = async (usbDevice) => {
  await usbDevice.open();
  if (usbDevice.configuration === null) await usbDevice.selectConfiguration(1);

  for (const iface of usbDevice.configuration.interfaces) {
    const alt = iface.alternates.find((a) => a.interfaceClass === PRINTER_CLASS);
    if (!alt) continue;
    const ep = alt.endpoints.find((e) => e.direction === "out");
    if (!ep) continue;
    await usbDevice.claimInterface(iface.interfaceNumber);
    if (alt.alternateSetting !== 0) {
      await usbDevice.selectAlternateInterface(iface.interfaceNumber, alt.alternateSetting);
    }
    device = usbDevice;
    interfaceNumber = iface.interfaceNumber;
    outEndpoint = ep.endpointNumber;
    return true;
  }
  throw new Error("No printer interface found on this USB device.");
};

/** Re-open a printer the cashier already approved in this browser (no prompt). */
export const reconnectPrinter = async () => {
  if (!isPrinterSupported()) return false;
  if (isPrinterConnected()) return true;
  try {
    const known = await navigator.usb.getDevices();
    const printer = known.find((d) => d.vendorId === EPSON_VENDOR_ID);
    if (!printer) return false;
    await openDevice(printer);
    return true;
  } catch (err) {
    console.warn("Printer reconnect failed:", err);
    return false;
  }
};

/** Ask the cashier to pick the printer. Must be called from a click handler. */
export const connectPrinter = async () => {
  if (!isPrinterSupported()) {
    throw new Error("This browser does not support USB printing. Use Chrome or Edge.");
  }
  const selected = await navigator.usb.requestDevice({
    filters: [{ vendorId: EPSON_VENDOR_ID }],
  });
  await openDevice(selected);
  return selected.productName || "Epson printer";
};

export const disconnectPrinter = async () => {
  if (!device) return;
  try {
    await device.releaseInterface(interfaceNumber);
    await device.close();
  } catch {
    /* already closed */
  }
  device = null;
  outEndpoint = null;
  interfaceNumber = null;
};

// ── ESC/P receipt builder ────────────────────────────────────────────────────
const clean = (v) =>
  String(v ?? "")
    .replace(/₱/g, "PHP ")
    .replace(/[^\x20-\x7e]/g, ""); // dot matrix default charset is ASCII

const money = (n) =>
  Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const center = (text) => {
  const t = clean(text).slice(0, LINE_WIDTH);
  return " ".repeat(Math.floor((LINE_WIDTH - t.length) / 2)) + t;
};

const leftRight = (left, right) => {
  const r = clean(right);
  const l = clean(left).slice(0, Math.max(0, LINE_WIDTH - r.length - 1));
  return l + " ".repeat(Math.max(1, LINE_WIDTH - l.length - r.length)) + r;
};

const rule = (ch = "-") => ch.repeat(LINE_WIDTH);

/**
 * @param {object} r
 * @param {string} r.orNumber
 * @param {string} r.cashier
 * @param {{description:string, reference?:string, name?:string, amount:number}[]} r.items
 * @param {string} r.paymentMode
 * @param {string} [r.checkNumber]
 * @param {number} r.amountTendered
 * @param {number} r.change
 */
export const buildReceiptLines = (r) => {
  const lines = [
    center("SETON SCHOOL"),
    center("OFFICIAL RECEIPT"),
    rule("="),
    leftRight("OR No.:", r.orNumber),
    leftRight("Date:", new Date().toLocaleString("en-PH")),
    leftRight("Cashier:", r.cashier),
    rule(),
  ];

  r.items.forEach((item) => {
    lines.push(leftRight(item.description, money(item.amount)));
    if (item.name) lines.push("  " + clean(item.name).slice(0, LINE_WIDTH - 2));
    if (item.reference) lines.push("  Ref: " + clean(item.reference));
  });

  const total = r.items.reduce((s, i) => s + Number(i.amount || 0), 0);
  lines.push(rule());
  lines.push(leftRight("TOTAL", "PHP " + money(total)));
  lines.push(leftRight("Payment (" + (r.paymentMode || "Cash") + ")", "PHP " + money(r.amountTendered)));
  if (r.checkNumber) lines.push(leftRight("Check No.", r.checkNumber));
  lines.push(leftRight("Change", "PHP " + money(r.change)));
  lines.push(rule("="));
  lines.push(center("Thank you!"));
  return lines;
};

const toBytes = (lines, { formFeed = false } = {}) => {
  const bytes = [...CMD.INIT, ...CMD.DRAFT, ...CMD.PICA];
  lines.forEach((line) => {
    for (const ch of line) bytes.push(ch.charCodeAt(0));
    bytes.push(0x0d, 0x0a);
  });
  bytes.push(0x0d, 0x0a, 0x0d, 0x0a, 0x0d, 0x0a);
  if (formFeed) bytes.push(...CMD.FORM_FEED);
  return new Uint8Array(bytes);
};

const PRINT_TIMEOUT_MS = 15000;

const sendBytes = async (data) => {
  if (!isPrinterConnected()) {
    const ok = await reconnectPrinter();
    if (!ok) throw new Error("Printer is not connected. Click 'Connect printer'.");
  }
  console.log("[printer] sending", data.length, "bytes", {
    product: device.productName,
    interfaceNumber,
    outEndpoint,
  });

  const timeout = new Promise((_, reject) =>
    setTimeout(
      () => reject(new Error("Printer did not respond. Check that it is ON, ONLINE, and has paper.")),
      PRINT_TIMEOUT_MS
    )
  );
  const result = await Promise.race([device.transferOut(outEndpoint, data), timeout]);
  console.log("[printer] result", result.status, "bytesWritten:", result.bytesWritten);

  if (result.status !== "ok") throw new Error("Printer write failed: " + result.status);
  if (result.bytesWritten !== data.length) {
    throw new Error(`Printer accepted ${result.bytesWritten} of ${data.length} bytes.`);
  }
};

/** Print a receipt silently. Throws if the printer is not connected or the write fails. */
export const printReceipt = async (receipt, options) => {
  await sendBytes(toBytes(buildReceiptLines(receipt), options));
};

/**
 * Print a full test page (66 lines = 11" at 6 lines/inch) and eject it with a form feed.
 * The column ruler shows how many characters fit across the paper.
 */
export const printTestPage = async () => {
  const PAGE_LINES = 66;
  const tens = Array.from({ length: 8 }, (_, i) => String(i + 1).padStart(10, " ")).join("");
  const ones = "1234567890".repeat(8);

  const lines = [
    center("ESS PRINTER TEST - FULL PAGE"),
    center(new Date().toLocaleString("en-PH")),
    rule("="),
    "Column ruler (80 columns):",
    tens,
    ones,
    rule(),
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789",
    "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~",
    rule(),
  ];
  while (lines.length < PAGE_LINES - 2) {
    const n = String(lines.length + 1).padStart(2, "0");
    lines.push(`Line ${n} ` + ".".repeat(LINE_WIDTH - 8));
  }
  lines.push(rule("="));
  lines.push(center("END OF TEST PAGE"));

  // toBytes adds 3 blank lines; form feed then ejects to the top of the next page.
  await sendBytes(toBytes(lines, { formFeed: true }));
};
