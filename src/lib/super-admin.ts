/**
 * Super Admin Protection helper (Phase 34 Section 5C2).
 * Any account carrying the SUPER_ADMIN role is immutable through ordinary
 * User Governance operations (suspend, deactivate, role edit, delete).
 */
export function parseRoles(rolesInput: string | string[] | null | undefined): string[] {
  if (!rolesInput) return [];
  if (Array.isArray(rolesInput)) {
    return rolesInput.map((r) => r.trim().toUpperCase()).filter(Boolean);
  }
  return rolesInput
    .split(",")
    .map((r) => r.trim().toUpperCase())
    .filter(Boolean);
}

export function isProtectedSuperAdmin(rolesInput: string | string[] | null | undefined): boolean {
  return parseRoles(rolesInput).includes("SUPER_ADMIN");
}

export function hasAdminRole(rolesInput: string | string[] | null | undefined): boolean {
  const roles = parseRoles(rolesInput);
  return roles.includes("ADMIN") || roles.includes("SUPER_ADMIN");
}

export function hasInstructorRole(rolesInput: string | string[] | null | undefined): boolean {
  const roles = parseRoles(rolesInput);
  return roles.includes("INSTRUCTOR") || roles.includes("ADMIN") || roles.includes("SUPER_ADMIN");
}
