/** Server-authoritative role and assignment contracts for Productivity workspaces. */
export const PRODUCTIVITY_MEMBER_ROLES = ["admin", "editor", "member", "viewer"] as const
export type ProductivityMemberRole = typeof PRODUCTIVITY_MEMBER_ROLES[number]

/** Viewers are read-only and must never receive task assignments. */
export function canBeAssignedProductivityTask(role: unknown): role is Exclude<ProductivityMemberRole, "viewer"> {
  return role === "admin" || role === "editor" || role === "member"
}

export function isProductivityMemberRole(value: unknown): value is ProductivityMemberRole {
  return typeof value === "string" && (PRODUCTIVITY_MEMBER_ROLES as readonly string[]).includes(value)
}
