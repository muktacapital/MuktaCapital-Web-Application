export const ROLES = {
  SuperAdmin: 'SuperAdmin',
  Admin: 'Admin',
  Trader: 'Trader',
  Viewer: 'Viewer',
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];

const sameRole = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

/**
 * SuperAdmin: sab kuch.
 * Admin: sab kuch, sivay un pages ke jo SIRF SuperAdmin ke liye hain.
 * Baaki: sirf allowedRoles mein jo likha hai.
 * Backend mein bhi yahi rule rakho ([Authorize(Roles = "SuperAdmin,Admin,Trader")] jaisa).
 */
export const isRoleAllowed = (
  userRole: string | null | undefined,
  allowedRoles: readonly string[],
): boolean => {
  if (!userRole) return false;
  if (sameRole(userRole, ROLES.SuperAdmin)) return true;

  if (sameRole(userRole, ROLES.Admin)) {
    return allowedRoles.some((role) => !sameRole(role, ROLES.SuperAdmin));
  }

  return allowedRoles.some((role) => sameRole(role, userRole));
};

const ROLE_HOME_PATHS: Record<string, string> = {
  [ROLES.SuperAdmin]: '/superadmin/businesses',
  [ROLES.Admin]: '/admin/dashboard',
  [ROLES.Trader]: '/trader/dashboard',
  [ROLES.Viewer]: '/viewer/dashboard',
};

export const getHomePath = (role?: string | null): string | null => {
  if (!role) return null;

  const match = Object.entries(ROLE_HOME_PATHS).find(([name]) => sameRole(name, role));
  return match ? match[1] : null;
};