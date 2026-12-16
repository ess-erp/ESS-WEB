import { useState, useEffect } from "react";
import AppRoutes from "./routes/AppRoutes";
import SignalRListener from "./GlobalFunction/SignalRListener";
import PresenceHeartbeat from "./GlobalFunction/PresenceHeartbeat";
import FirstLoginPasswordModal from "./components/SharedComponents/FirstLoginPasswordModal";
import { refreshUserSession } from "./utils/authUtils";

function App() {
  const [userId, setUserId] = useState(null);
  const [userRole, setUserRole] = useState(null);
  // First login: block the system until the user sets a new password
  const [mustChangePassword, setMustChangePassword] = useState(false);
  // On page load, confirm the HttpOnly login cookie is still valid and refresh the local profile copy.
  // A 401 clears the copy and sends the user to the login page (services/apiFetch.js).
  useEffect(() => {
    if (localStorage.getItem("userData")) refreshUserSession();
  }, []);

  // Monitor localStorage for user changes
  useEffect(() => {
    const checkUser = () => {
      const userData = localStorage.getItem("userData");
      if (userData) {
        try {
          const user = JSON.parse(userData);
          setUserId(user?.UserId || null);
          setUserRole(user?.UserRoleId || null);
          setMustChangePassword(user?.MustChangePassword === true);
        } catch (error) {
          console.error("Failed to parse userData:", error);
          setUserId(null);
          setUserRole(null);
          setMustChangePassword(false);
        }
      } else {
        setUserId(null);
        setUserRole(null);
        setMustChangePassword(false);
      }
    };

    // Check on mount
    checkUser();

    // Listen for storage changes (handles logout/login in other tabs)
    window.addEventListener("storage", checkUser);

    // Optional: Poll for changes in same tab (if you update localStorage directly)
    const interval = setInterval(checkUser, 1000);

    return () => {
      window.removeEventListener("storage", checkUser);
      clearInterval(interval);
    };
  }, []);

  return (
    <>
      {userId && userRole && <SignalRListener userId={userId} userRole={userRole} />}
      {userId && <PresenceHeartbeat />}
      {userId && mustChangePassword && (
        <FirstLoginPasswordModal onDone={() => setMustChangePassword(false)} />
      )}
      <AppRoutes />
    </>
  );
}

export default App;