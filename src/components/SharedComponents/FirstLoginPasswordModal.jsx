import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import { setFirstLoginPassword } from "../../states/SharedState/Action";
import { logout } from "../../utils/authUtils";

const SESSION_KEY = "userData";
const MIN_LENGTH = 8;

/**
 * First login: blocks the system until the user sets a new password.
 * Shown while the session says MustChangePassword (GET /auth/me). There is no close button and the backdrop
 * does not close it; the only ways out are setting the password or logging out.
 * For school accounts the API also changes the password in Google Workspace.
 */
const FirstLoginPasswordModal = ({ onDone }) => {
    const dispatch = useDispatch();
    const { loading } = useSelector((s) => s.shared?.firstLoginPasswordState || { loading: false });
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [doneMessage, setDoneMessage] = useState("");

    const handleSubmit = async () => {
        if (loading) return;
        const next = newPassword.trim();
        if (next.length < MIN_LENGTH) return setError(`Your new password must be at least ${MIN_LENGTH} characters.`);
        if (next !== confirmPassword.trim()) return setError("The passwords do not match.");
        setError("");
        const res = await dispatch(setFirstLoginPassword({ newPassword: next, confirmPassword: confirmPassword.trim() }));
        if (!res.ok) return setError(res.error || "Could not set your password. Please try again.");

        setDoneMessage(res.message || "Your password was set.");
    };

    // "Continue": the session copy no longer asks for a change, so App stops showing this modal.
    // (Done here, not right after saving: App re-reads the session copy every second.)
    const handleContinue = () => {
        try {
            const user = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
            if (user) localStorage.setItem(SESSION_KEY, JSON.stringify({ ...user, MustChangePassword: false }));
        } catch {
            // the next GET /auth/me refreshes the session copy anyway
        }
        onDone?.();
    };

    const handleLogout = async () => {
        await logout();
        window.location.href = "/";
    };

    if (doneMessage) {
        return (
            <ModalComponent
                isOpen
                onClose={handleContinue}
                showCloseButton={false}
                title={<span className="font-bold text-lg text-green-700">Password Changed</span>}
                body={doneMessage}
                buttons={[{ label: "Continue", type: "green", onClick: handleContinue, closeOnClick: false }]}
            />
        );
    }

    const inputClass = "w-full px-4 py-2.5 pr-11 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500";
    return (
        <ModalComponent
            isOpen
            onClose={() => {}}
            showCloseButton={false}
            size="w-[95vw] max-w-[520px]"
            title={
                <span className="flex items-center justify-center gap-2 font-bold text-lg text-green-700">
                    <KeyRound size={22} /> Change Your Password
                </span>
            }
            body={
                <form
                    className="space-y-4 text-left"
                    onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}
                >
                    <p className="text-sm text-gray-700">
                        This is your first time logging in. Please set a new password before you continue.
                        For school accounts, this also becomes your Google Workspace password.
                    </p>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            New Password <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                            <input
                                type={showPassword ? "text" : "password"}
                                autoComplete="new-password"
                                maxLength={100}
                                autoFocus
                                className={inputClass}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                                title={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">At least {MIN_LENGTH} characters.</p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Confirm New Password <span className="text-red-500">*</span>
                        </label>
                        <input
                            type={showPassword ? "text" : "password"}
                            autoComplete="new-password"
                            maxLength={100}
                            className={inputClass}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                        />
                    </div>
                    {error && <p className="text-sm text-red-600">{error}</p>}
                    {/* lets Enter submit the form */}
                    <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
                </form>
            }
            buttons={[
                { label: loading ? "Saving..." : "Change Password", type: "green", onClick: handleSubmit, closeOnClick: false },
                { label: "Log Out", type: "red", onClick: handleLogout, closeOnClick: false },
            ]}
        />
    );
};

export default FirstLoginPasswordModal;
