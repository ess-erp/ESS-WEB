// services/authRedirect.js
import { getDashboardPath, extractUserRoles } from '../utils/roleUtils';
import { validateSession } from '../utils/authUtils';

/**
 * Redirect user to appropriate dashboard based on their roles
 * Supports both single role (UserRoleId) and multiple roles (roles array)
 */
export const handleAuthRedirect = (navigate) => {
  // The token is in the HttpOnly cookie; the local profile copy says whether someone is logged in
  const userData = validateSession();

  if (!userData) return;

  try {
    console.log("User data:", userData);
    
    // Extract roles (supports both legacy single role and new multiple roles)
    const userRoles = extractUserRoles(userData);
    console.log("User roles:", userRoles);
    
    // No role: the announcements Dashboard (with Employee Portal and Profile)
    if (userRoles.length === 0) {
      navigate("/home");
      return;
    }
    
    // Get dashboard path based on user's primary role
    const dashboardPath = getDashboardPath(userRoles);
    console.log("Redirecting to:", dashboardPath);
    
    navigate(dashboardPath);
  } catch (err) {
    console.error("Error parsing userData:", err);
    navigate("/");
  }
};