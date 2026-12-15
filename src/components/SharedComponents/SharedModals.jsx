import ModalComponent from "../ButtonsComponents/ModalComponent";

// Success / Error modal shown after a request. result: { open, success, message }
export const ResultModal = ({ result, onClose }) => (
    <ModalComponent
        isOpen={Boolean(result?.open)}
        onClose={onClose}
        title={<span className={`font-bold text-lg ${result?.success ? "text-green-700" : "text-red-700"}`}>{result?.success ? "Success" : "Error"}</span>}
        body={result?.message}
        buttons={[{ label: "OK", type: result?.success ? "green" : "red", onClick: onClose, closeOnClick: false }]}
    />
);

// Warning confirmation shown before saving. While busy, both buttons are disabled so a request cannot be sent twice.
export const ConfirmModal = ({ isOpen, message, details, confirmLabel = "Yes, Continue", busy = false, onConfirm, onCancel }) => (
    <ModalComponent
        isOpen={isOpen}
        onClose={() => { if (!busy) onCancel(); }}
        title={<span className="font-bold text-lg text-red-700">Warning</span>}
        body={
            <div className="text-left space-y-2">
                <p className="text-center">{message}</p>
                {details && <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm space-y-1">{details}</div>}
            </div>
        }
        size="w-[95vw] max-w-md"
        buttons={[
            { label: busy ? "Please wait..." : confirmLabel, type: "green", onClick: () => { if (!busy) onConfirm(); }, closeOnClick: false, disabled: busy },
            { label: "Cancel", type: "red", onClick: () => { if (!busy) onCancel(); }, closeOnClick: false, disabled: busy },
        ]}
    />
);
