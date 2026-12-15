/**
 * Role Utilities for Multi-Role Support
 * Provides helper functions for role-based access control
 */

/**
 * Normalize user roles to always return an array
 * @param {number|number[]|string|string[]} roles - User role(s)
 * @returns {number[]} - Array of role IDs
 */
export const normalizeRoles = (roles) => {
  if (!roles) return [];
  
  // If already an array, ensure all items are numbers
  if (Array.isArray(roles)) {
    return roles.map(role => typeof role === 'string' ? parseInt(role) : role).filter(r => !isNaN(r));
  }
  
  // If single value, convert to array
  const roleNum = typeof roles === 'string' ? parseInt(roles) : roles;
  return isNaN(roleNum) ? [] : [roleNum];
};

/**
 * Check if user has any of the allowed roles
 * @param {number|number[]} userRoles - User's role ID(s)
 * @param {number[]} allowedRoles - Array of allowed role IDs
 * @returns {boolean} - True if user has at least one allowed role
 */
export const hasAnyRole = (userRoles, allowedRoles) => {
  if (!allowedRoles || allowedRoles.length === 0) return true;
  
  const normalizedUserRoles = normalizeRoles(userRoles);
  
  // Super Admin (role 20) has access to everything
  if (normalizedUserRoles.includes(20)) return true;
  
  // Check if user has any of the allowed roles
  return normalizedUserRoles.some(role => allowedRoles.includes(role));
};

/**
 * Check if user has a specific role
 * @param {number|number[]} userRoles - User's role ID(s)
 * @param {number} roleId - Role ID to check
 * @returns {boolean} - True if user has the specific role
 */
export const hasRole = (userRoles, roleId) => {
  const normalizedUserRoles = normalizeRoles(userRoles);
  return normalizedUserRoles.includes(roleId);
};

/**
 * Get the primary role (first role or highest priority role)
 * @param {number|number[]} userRoles - User's role ID(s)
 * @returns {number|null} - Primary role ID or null
 */
export const getPrimaryRole = (userRoles) => {
  const normalizedUserRoles = normalizeRoles(userRoles);
  
  if (normalizedUserRoles.length === 0) return null;
  
  // If user has Super Admin role, that's always primary
  if (normalizedUserRoles.includes(20)) return 20;
  
  // Otherwise return first role
  return normalizedUserRoles[0];
};

/**
 * Get dashboard path based on user's roles
 * @param {number|number[]} userRoles - User's role ID(s)
 * @returns {string} - Dashboard path
 */
/**
 * Role IDs created by ess-api/docs/RequisitionApprovalFlow_Schema.sql (UserRoleTable).
 * Check them with: SELECT UserRoleId, UserRole FROM UserRoleTable WHERE UserRole IN ('purchasing-head', 'finance-head')
 * and change them here only; routes, sidebar and login mapping all read these.
 */
export const ROLE_IDS = {
  PURCHASING_HEAD: 23, // purchasing-head (confirmed)
  FINANCE_HEAD: 24,    // finance-head (confirmed from UserRoleTable; 22 is sru-head)
  TSG_OFFICER: 25,     // tsg-officer: Ticketing only (ticket admin for their campus; Both-Campus sees every campus)
};

export const getDashboardPath = (userRoles) => {
  const primaryRole = getPrimaryRole(userRoles);
  
  const roleDashboardMap = {
    1: "/admission/dashboard",
    2: "/cfw/dashboard",
    3: "/cashier/dashboard",
    4: "/finance/dashboard",
    5: "/sru/dashboard",
    6: "/academic/dashboard",
    7: "/hrd/dashboard",
    8: "/hrd/dashboard",
    9: "/hrd/dashboard",
    10: "/hrd/dashboard",
    11: "/sac/dashboard",
    12: "/ap/dashboard",
    13: "/principal/dashboard",
    14: "/teacher/dashboard",
    15: "/teacher/dashboard",
    16: "/student/dashboard",
    17: "/parent/dashboard",
    18: "/accounting/dashboard",
    19: "/purchasing/dashboard",
    20: "/super-admin/dashboard",
    21: "/accounting/dashboard",
    [ROLE_IDS.PURCHASING_HEAD]: "/purchasing/dashboard", // Purchasing Head works in the Purchasing module
    [ROLE_IDS.FINANCE_HEAD]: "/finance-head/dashboard",
    [ROLE_IDS.TSG_OFFICER]: "/ticketing",
  };
  
  // No role, or a role without its own module: the announcements Dashboard
  return roleDashboardMap[primaryRole] || "/home";
};

/**
 * Role ID to Name mapping (based on UserRoleTable)
 */
export const ROLE_NAMES = {
  1: "Admission Staff",
  2: "Pyschometrician",
  3: "Cashier Staff",
  4: "Finance Admin",
  5: "Student Record Unit Staff",
  6: "Academic Staff",
  7: "HRD Talent Management",
  8: "HRD Time Keeping",
  9: "HRD Training and Development",
  10: "HRD Head Department",
  11: "Subject Area Coordinator",
  12: "Assistant Principal",
  13: "Principal",
  14: "Adviser Teacher",
  15: "Non-Adviser Teacher",
  16: "Student",
  17: "Parent",
  18: "Account Receivable",
  19: "Purchasing Staff",
  20: "Super Admin",
  21: "Account Payable",
  [ROLE_IDS.PURCHASING_HEAD]: "Purchasing Head",
  [ROLE_IDS.FINANCE_HEAD]: "Finance Head",
  [ROLE_IDS.TSG_OFFICER]: "TSG Officer",
};

/**
 * Get role name from role ID
 * @param {number} roleId - Role ID
 * @returns {string} - Role name
 */
export const getRoleName = (roleId) => {
  return ROLE_NAMES[roleId] || "Unknown Role";
};

/**
 * Get multiple role names
 * @param {number[]} roleIds - Array of role IDs
 * @returns {string[]} - Array of role names
 */
export const getRoleNames = (roleIds) => {
  const normalizedRoles = normalizeRoles(roleIds);
  return normalizedRoles.map(getRoleName);
};

/**
 * Filter menu items based on user's roles
 * @param {Array} menuItems - Menu configuration items
 * @param {number|number[]} userRoles - User's role ID(s)
 * @returns {Array} - Filtered menu items
 */
export const filterMenuByRoles = (menuItems, userRoles) => {
  if (!menuItems || menuItems.length === 0) return [];
  
  return menuItems.filter(item => {
    // Keep separators
    if (item.separator) return true;
    
    // If no role restriction, show to everyone
    if (!item.allowedRoles || item.allowedRoles.length === 0) return true;
    
    // Check if user has access
    return hasAnyRole(userRoles, item.allowedRoles);
  }).map(item => {
    // Recursively filter children
    if (item.children && item.children.length > 0) {
      return {
        ...item,
        children: item.children.filter(child => {
          if (!child.allowedRoles || child.allowedRoles.length === 0) return true;
          return hasAnyRole(userRoles, child.allowedRoles);
        })
      };
    }
    return item;
  });
};

/**
 * Check if user data contains valid roles
 * @param {Object} userData - User data object
 * @returns {boolean} - True if user has valid roles
 */
export const hasValidRoles = (userData) => {
  if (!userData) return false;
  
  // Check for UserRoleId (legacy single role)
  if (userData.UserRoleId) return true;
  
  // Check for roles array
  if (userData.roles && Array.isArray(userData.roles) && userData.roles.length > 0) return true;
  
  // Check for userRoleIds array
  if (userData.userRoleIds && Array.isArray(userData.userRoleIds) && userData.userRoleIds.length > 0) return true;
  
  return false;
};

/**
 * Extract roles from user data (supports multiple formats)
 * @param {Object} userData - User data object
 * @returns {number[]} - Array of role IDs
 */
export const extractUserRoles = (userData) => {
  if (!userData) return [];
  
  // Check for roles array first (new format)
  // An empty array falls through to the other sources
  if (Array.isArray(userData.roles) && userData.roles.length > 0) {
    return normalizeRoles(userData.roles);
  }
  
  // Check for userRoleIds array
  if (Array.isArray(userData.userRoleIds) && userData.userRoleIds.length > 0) {
    return normalizeRoles(userData.userRoleIds);
  }
  // Role IDs returned by the login API
  if (Array.isArray(userData.RoleIds) && userData.RoleIds.length > 0) {
    return normalizeRoles(userData.RoleIds);
  }
  
  // Fall back to single UserRoleId (legacy format)
  if (userData.UserRoleId) {
    return normalizeRoles(userData.UserRoleId);
  }
  
  return [];
};
