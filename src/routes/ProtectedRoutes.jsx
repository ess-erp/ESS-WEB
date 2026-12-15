import { useEffect, useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { hasAnyRole, extractUserRoles } from "../utils/roleUtils";
import { validateSession } from "../utils/authUtils";

// The login token is in an HttpOnly cookie, so this checks the local profile copy (roles, exp).
// The API still checks the cookie on every call; a 401 there ends the session (services/apiFetch.js).
// allowNoRole: also let in a logged-in account that has no role (Dashboard, Employee Portal, Profile).
const ProtectedRoutes = ({ children, allowedRoles, allowNoRole = false }) => {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => validateSession());
  const [isValid, setIsValid] = useState(null);

  useEffect(() => {
    const session = validateSession();
    if (!session) {
      setIsValid(false);
      navigate("/");
      return;
    }
    setUser(session);
    setIsValid(true);
  }, [navigate]);

  // While checking the session
  if (isValid === null) return null;
  if (!isValid) return null;

  // Role restriction check using multi-role support
  if (allowedRoles && allowedRoles.length > 0 && user) {
    const userRoles = extractUserRoles(user);
    const noRoleAllowed = allowNoRole && userRoles.length === 0;

    if (!noRoleAllowed && !hasAnyRole(userRoles, allowedRoles)) {
      console.warn("Access denied. User roles:", userRoles, "Required roles:", allowedRoles);
      return <Navigate to="/accessdenied" replace />;
    }
  }

  return children;
};

export default ProtectedRoutes;
