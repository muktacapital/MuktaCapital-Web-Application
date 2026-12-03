// Backend ke RoleNames (Admin, Trader, Viewer) se bilkul same spelling
export const ROLES = {
  Admin: 'Admin',
  Trader: 'Trader',
  Viewer: 'Viewer',
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];