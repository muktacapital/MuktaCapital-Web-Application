// Backend ke RoleNames (Admin, Trader, Viewer) se bilkul same spelling
export const ROLES = {
  Admin: 'Admin',
  Trader: 'Trader',
  Viewer: 'Viewer',
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];

const sameRole = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

/**
 * Role allowed hai ya nahi. Admin ko HAMESHA sab ka access hai (Trader aur Viewer ke pages bhi).
 * Backend mein bhi yahi rule rakhna: [Authorize(Roles = "Admin,Trader")] jaisa.
 */
export const isRoleAllowed = (
  userRole: string | null | undefined,
  allowedRoles: readonly string[],
): boolean => {
  if (!userRole) return false;
  if (sameRole(userRole, ROLES.Admin)) return true;
  return allowedRoles.some((role) => sameRole(role, userRole));
};

// Login ke baad har role ka apna "ghar". Jis role ka yahan nahi, uska null.
const ROLE_HOME_PATHS: Record<string, string> = {
  [ROLES.Admin]: '/admin/dashboard',
  [ROLES.Trader]: '/trader/dashboard',
  [ROLES.Viewer]: '/viewer/dashboard',
};

export const getHomePath = (role?: string | null): string | null => {
  if (!role) return null;

  const match = Object.entries(ROLE_HOME_PATHS).find(([name]) => sameRole(name, role));
  return match ? match[1] : null;
};