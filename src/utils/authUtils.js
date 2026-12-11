/**
 * Authentication Utilities
 * Handle JWT decoding and user data storage for multi-role support
 */

import { jwtDecode } from "jwt-decode";
import { normalizeRoles, extractUserRoles } from './roleUtils';

/**
 * Decode JWT token and extract user data with roles
 * @param {string} token - JWT token
 * @returns {Object|null} - Decoded user data with roles or null
 */
export const decodeUserToken = (token) => {
  if (!token) return null;
  
  try {
    const decoded = jwtDecode(token);
    
    console.log('🔍 Decoded JWT token:', decoded);
    
    // Extract role claims from JWT (backend sends ClaimTypes.Role for each role)
    const roleClaims = [];
    
    // Check for role claims (can be single or array)
    if (decoded.role) {
      if (Array.isArray(decoded.role)) {
        roleClaims.push(...decoded.role);
      } else {
        roleClaims.push(decoded.role);
      }
    }
    
    // Check for http://schemas.microsoft.com/ws/2008/06/identity/claims/role (full claim type)
    const roleClaimKey = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';
    if (decoded[roleClaimKey]) {
      if (Array.isArray(decoded[roleClaimKey])) {
        roleClaims.push(...decoded[roleClaimKey]);
      } else {
        roleClaims.push(decoded[roleClaimKey]);
      }
    }
    
    console.log('🎭 Extracted role claims:', roleClaims);
    
    // Map role names to role IDs (based on UserRoleTable)
    const roleNameToIdMap = {
      // Exact database role names
      'admission': 1,
      'cfw-pyschometrician': 2,
      'cashier': 3,
      'finance-admin': 4,
      'sru': 5,
      'academic-staff': 6,
      'hrd-talent-management': 7,
      'hrd-time-keeping': 8,
      'hrd-training-development': 9,
      'hrd-head-development': 10,
      'sac-academic': 11,
      'ap-academic': 12,
      'principal': 13,
      'adviser-teacher': 14,
      'non-adviser-teacher': 15,
      'student': 16,
      'parent': 17,
      'account-receivable': 18,
      'purchasing': 19,
      'super-admin': 20,
      'account-payable': 21,
      
      // Aliases and variations (for flexibility)
      'Admission': 1,
      'Admission Staff': 1,
      'CFW': 2,
      'Pyschometrician': 2,
      'Cashier': 3,
      'Cashier Staff': 3,
      'Finance': 4,
      'Finance Admin': 4,
      'SRU': 5,
      'Registrar': 5,
      'Student Record Unit Staff': 5,
      'Academic': 6,
      'Academic Staff': 6,
      'HRD Talent Management': 7,
      'HR Talent Management': 7,
      'HRD Time Keeping': 8,
      'HR Time Keeping': 8,
      'HRD Training Development': 9,
      'HR Training and Development': 9,
      'HRD Head Development': 10,
      'HR Head Department': 10,
      'SAC': 11,
      'SAC Academic': 11,
      'Subject Area Coordinator': 11,
      'AP': 12,
      'AP Academic': 12,
      'Assistant Principal': 12,
      'Principal': 13,
      'Adviser': 14,
      'Adviser Teacher': 14,
      'Teacher': 15,
      'Non-Adviser Teacher': 15,
      'Faculty': 15,
      'Student': 16,
      'Parent': 17,
      'Account Receivable': 18,
      'Purchasing': 19,
      'Purchasing Staff': 19,
      'Super Admin': 20,
      'SuperAdmin': 20,
      'Account Payable': 21
    };
    
    // Convert role names to IDs
    const roleIds = roleClaims
      .map(roleName => {
        // Try direct match first
        if (roleNameToIdMap[roleName]) {
          return roleNameToIdMap[roleName];
        }
        // Try with underscore replacement
        const normalizedName = roleName.replace(/\s+/g, '_');
        if (roleNameToIdMap[normalizedName]) {
          return roleNameToIdMap[normalizedName];
        }
        // Case-insensitive match that treats spaces, underscores and hyphens alike
        // ("account payable", "Account_Payable" and "account-payable" are the same role)
        // Only letters and digits count, so odd separators or invisible characters can't break the match
        const slug = (name) => String(name).toLowerCase().replace(/[^a-z0-9]/g, '');
        const target = slug(roleName);
        const key = Object.keys(roleNameToIdMap).find((k) => slug(k) === target);
        return key ? roleNameToIdMap[key] : undefined;
      })
      .filter(id => id !== undefined);
    
    console.log('🔢 Mapped role IDs:', roleIds);
    
    // Build user data object
    const userData = {
      UserId: decoded.UserId ? parseInt(decoded.UserId) : null,
      Email: decoded.Email || decoded.email || '',
      Fname: decoded.Fname || decoded.given_name || '',
      Mname: decoded.Mname || '',
      Lname: decoded.Lname || decoded.family_name || '',
      ActiveStatus: decoded.ActiveStatus || 'Active',
      CampusId: decoded.CampusId ? parseInt(decoded.CampusId) : null,
      UserRoleId: decoded.UserRoleId ? parseInt(decoded.UserRoleId) : (roleIds[0] || null), // Primary role for backward compatibility
      roles: roleIds, // Multiple role IDs
      roleNames: roleClaims, // Role names from JWT
      DateOfFirstLoggedin: decoded.DateOfFirstLoggedin || null,
      DateOfLastLoggedIn: decoded.DateOfLastLoggedIn || null,
      exp: decoded.exp, // Token expiration
      iat: decoded.iat, // Token issued at
    };
    
    console.log('✅ Decoded user data:', {
      userId: userData.UserId,
      userRoleId: userData.UserRoleId,
      roles: userData.roles,
      roleNames: userData.roleNames
    });
    
    return userData;
  } catch (error) {
    console.error('❌ Error decoding JWT token:', error);
    return null;
  }
};

/**
 * Store user data in localStorage with token
 * @param {string} token - JWT token
 * @param {Object} userData - User data from login response
 */
export const storeUserSession = (token, userData) => {
  if (!token) {
    console.error('No token provided to storeUserSession');
    return;
  }
  
  try {
    // Store token
    localStorage.setItem('token', token);
    
    // Decode token to get all claims including roles
    const decodedData = decodeUserToken(token);
    
    // Determine primary role
    let primaryRoleId = null;
    
    // Priority 1: userData.UserRoleId (from regular login)
    if (userData?.UserRoleId) {
      primaryRoleId = userData.UserRoleId;
    }
    // Priority 2: Find primary role from Roles array
    else if (userData?.Roles && Array.isArray(userData.Roles)) {
      const primaryRole = userData.Roles.find(r => r.IsPrimaryRole === true);
      if (primaryRole) {
        primaryRoleId = primaryRole.UserRoleId;
      } else if (userData.Roles.length > 0) {
        // Use first role if no primary role flagged
        primaryRoleId = userData.Roles[0].UserRoleId;
      }
    }
    // Priority 3: Use first role from decoded roles
    else if (decodedData?.roles && decodedData.roles.length > 0) {
      primaryRoleId = decodedData.roles[0];
    }
    // Priority 4: Use first role from RoleIds array
    else if (userData?.RoleIds && Array.isArray(userData.RoleIds) && userData.RoleIds.length > 0) {
      primaryRoleId = userData.RoleIds[0];
    }
    
    // Merge with userData from API (userData may have additional fields)
    const mergedData = {
      ...userData,
      ...decodedData,
      UserRoleId: primaryRoleId, // Ensure primary role is set
      // Ensure roles array exists - try multiple sources
      // An empty array is truthy, so pick the first source that actually has roles
      roles: [
        decodedData?.roles,
        userData?.RoleIds,
        userData?.Roles?.map(r => r.UserRoleId),
      ].find((r) => Array.isArray(r) && r.length > 0) ||
             (primaryRoleId ? [primaryRoleId] : []),
    };
    
    // Store merged user data
    localStorage.setItem('userData', JSON.stringify(mergedData));
    
    console.log('User session stored:', {
      userId: mergedData.UserId,
      roles: mergedData.roles,
      primaryRole: mergedData.UserRoleId,
      source: 'storeUserSession'
    });
    
    return mergedData;
  } catch (error) {
    console.error('Error storing user session:', error);
    return null;
  }
};

/**
 * Get user data from localStorage
 * @returns {Object|null} - User data or null
 */
export const getUserSession = () => {
  try {
    const userData = localStorage.getItem('userData');
    if (!userData) return null;
    
    const parsed = JSON.parse(userData);
    
    // Ensure roles array exists
    if (!parsed.roles) {
      parsed.roles = extractUserRoles(parsed);
    }
    
    return parsed;
  } catch (error) {
    console.error('Error getting user session:', error);
    return null;
  }
};

/**
 * Check if token is expired
 * @param {string} token - JWT token
 * @returns {boolean} - True if expired
 */
export const isTokenExpired = (token) => {
  if (!token) return true;
  
  try {
    const decoded = jwtDecode(token);
    const currentTime = Date.now() / 1000;
    return decoded.exp < currentTime;
  } catch (error) {
    return true;
  }
};

/**
 * Clear user session (logout)
 */
export const clearUserSession = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('userData');
  console.log('User session cleared');
};

/**
 * Validate and refresh user session
 * @returns {Object|null} - Valid user data or null
 */
export const validateSession = () => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    console.warn('No token found');
    clearUserSession();
    return null;
  }
  
  if (isTokenExpired(token)) {
    console.warn('Token expired');
    clearUserSession();
    return null;
  }
  
  return getUserSession();
};
