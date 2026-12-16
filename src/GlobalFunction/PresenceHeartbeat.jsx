import { useEffect } from "react";

const baseUrl = import.meta.env.VITE_BASE_URL;
const HEARTBEAT_MS = 3 * 60 * 1000; // the API counts a user as online for 5 minutes after the last heartbeat

/**
 * Tells the API the logged-in user is active (Super Admin > User Login Logs shows who is online).
 * Sends one heartbeat right away and then every 3 minutes, only while the tab is visible.
 * Failures are ignored: monitoring must never get in the user's way.
 */
const PresenceHeartbeat = () => {
    useEffect(() => {
        const beat = () => {
            if (document.visibilityState !== "visible") return;
            fetch(`${baseUrl}/auth/heartbeat`, { method: "POST" }).catch(() => {});
        };
        beat();
        const interval = setInterval(beat, HEARTBEAT_MS);
        document.addEventListener("visibilitychange", beat);
        return () => {
            clearInterval(interval);
            document.removeEventListener("visibilitychange", beat);
        };
    }, []);
    return null;
};

export default PresenceHeartbeat;