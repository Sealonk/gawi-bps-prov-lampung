const normalizeRoleName = (role) =>
  String(typeof role === 'string' ? role : role?.name || '')
    .trim()
    .toLowerCase();

export const checkRole = (user, allowed, excluded = []) => {
  if (!user || !user.roles || !Array.isArray(user.roles)) return false;

  const userRoles = user.roles.map(normalizeRoleName).filter(Boolean);

  // Superadmin bypass (ALWAYS ALLOW)
  if (userRoles.some((r) => r.endsWith('superadmin') || r === 'super admin')) return true;

  // Check exclusions
  const normalizedExcluded = (Array.isArray(excluded) ? excluded : [excluded])
    .map(normalizeRoleName)
    .filter(Boolean);
  if (normalizedExcluded.some((ex) => userRoles.includes(ex))) return false;

  // Check allowed
  if (allowed === 'all') return true;

  const allowedList = (Array.isArray(allowed) ? allowed : [allowed])
    .map(normalizeRoleName)
    .filter(Boolean);
  if (allowedList.length === 0) return false; // If empty list and not superadmin, deny

  return allowedList.some((pattern) => {
    // Prefix match: "admin*" matches "admin-general"
    if (pattern.endsWith('*')) {
      const prefix = pattern.slice(0, -1);
      return userRoles.some((r) => r.startsWith(prefix));
    }
    // Suffix match: "*admin" matches "general-admin"
    if (pattern.startsWith('*')) {
      const suffix = pattern.slice(1);
      return userRoles.some((r) => r.endsWith(suffix));
    }
    // Exact match (case-insensitive)
    return userRoles.includes(pattern);
  });
};

export const hasExactRole = (user, allowed) => {
  if (!user || !user.roles || !Array.isArray(user.roles)) return false;
  const userRoles = user.roles.map(normalizeRoleName).filter(Boolean);
  const allowedList = (Array.isArray(allowed) ? allowed : [allowed])
    .map(normalizeRoleName)
    .filter(Boolean);
  return allowedList.some((role) => userRoles.includes(role));
};

export const canManageResource = (user, item, hasPermissionResult) => {
  if (!hasPermissionResult) return false;
  
  // Superadmin & Admin can manage all
  // Note: checkRole already handles superadmin bypass internally, but we add *admin for regular admins
  if (checkRole(user, ['*admin'])) return true;
  
  // Others check ownership
  if (item?.created_by && user?.id) {
    return String(item.created_by) === String(user.id);
  }
  
  // Default deny if not owner and not admin
  return false;
};
