import { useState, useEffect } from "react";
import AppRoutes from "./routes/AppRoutes";
import SignalRListener from "./GlobalFunction/SignalRListener";
import { refreshUserSession } from "./utils/authUtils";

function App() {
  const [userId, setUserId] = useState(null);
  const [userRole, setUserRole] = useState(null);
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
        } catch (error) {
          console.error("Failed to parse userData:", error);
          setUserId(null);
          setUserRole(null);
        }
      } else {
        setUserId(null);
        setUserRole(null);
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
      <AppRoutes />
    </>
  );
}

export default App;