import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import ModalComponent from "../ButtonsComponents/ModalComponent";

// Payslip PDF viewer + download for a list of payslips (HR Employee Payroll, Employee Portal My Payslips).
// fetchPdf(payrollChildId, download) must return { ok, blob, fileName } or { ok: false, error }.
// Render `modals` once at page level (not inside a table cell). While a request runs `busy` is { id, kind } and the
// buttons of every row should be disabled. Errors are shown in a Warning modal, never in a toast.

// Saves a blob with the given file name
const saveBlob = (blob, fileName) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const usePayslipPdf = (fetchPdf) => {
    const [viewing, setViewing] = useState(null); // { id, title }
    const [pdfUrl, setPdfUrl] = useState("");
    const [busy, setBusy] = useState(null); // { id, kind: "view" | "download" }
    const [warning, setWarning] = useState({ open: false, message: "" });

    // Release the PDF object URL when the viewer closes or shows another payslip
    useEffect(() => () => { if (pdfUrl) URL.revokeObjectURL(pdfUrl); }, [pdfUrl]);

    const view = async (id, title) => {
        if (busy) return;
        setViewing({ id, title });
        setPdfUrl("");
        setBusy({ id, kind: "view" });
        const res = await fetchPdf(id, false);
        setBusy(null);
        if (!res.ok) {
            setViewing(null);
            setWarning({ open: true, message: res.error || "Could not load the payslip. Please try again." });
            return;
        }
        setPdfUrl(URL.createObjectURL(res.blob));
    };

    const download = async (id) => {
        if (busy) return;
        setBusy({ id, kind: "download" });
        const res = await fetchPdf(id, true);
        setBusy(null);
        if (!res.ok) {
            setWarning({ open: true, message: res.error || "Could not download the payslip. Please try again." });
            return;
        }
        saveBlob(res.blob, res.fileName || `Payslip-${id}.pdf`);
    };

    const closeViewer = () => {
        setViewing(null);
        setPdfUrl("");
    };
    const closeWarning = () => setWarning({ open: false, message: "" });

    const modals = (
        <>
            <ModalComponent
                isOpen={!!viewing}
                onClose={closeViewer}
                title={<span className="font-bold text-base sm:text-lg text-gray-900">{viewing?.title || "Payslip"}</span>}
                size="w-[95vw] max-w-4xl"
                body={
                    <div className="p-2 h-[75vh]">
                        {!pdfUrl ? (
                            <div className="h-full flex flex-col items-center justify-center text-gray-500 gap-2">
                                <Loader2 size={32} className="animate-spin text-green-600" />
                                <span className="text-sm">Generating the payslip...</span>
                            </div>
                        ) : (
                            <iframe title={viewing?.title || "Payslip"} src={pdfUrl} className="w-full h-full rounded-lg border border-gray-200" />
                        )}
                    </div>
                }
                buttons={[
                    {
                        label: busy?.kind === "download" ? "Downloading..." : "Download PDF",
                        type: "green",
                        disabled: !viewing || !pdfUrl || !!busy,
                        closeOnClick: false, // keep the viewer open while the file downloads
                        onClick: () => viewing && download(viewing.id),
                    },
                    { label: "Close", type: "blue", onClick: closeViewer },
                ]}
            />
            <ModalComponent
                isOpen={warning.open}
                onClose={closeWarning}
                title={<span className="font-bold text-lg text-red-700">Warning</span>}
                body={<p className="p-4 text-sm text-gray-700">{warning.message}</p>}
                buttons={[{ label: "OK", type: "red", onClick: closeWarning }]}
            />
        </>
    );

    return { view, download, busy, modals };
};
