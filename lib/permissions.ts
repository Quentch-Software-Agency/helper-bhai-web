// What staff may do; the same rules as the database's can().
export const permissionGroups = [
  { label: "permGroupPeople", items: ["view_users", "manage_users", "review_identity", "support_chat"] },
  { label: "permGroupWork", items: ["view_tasks", "cancel_tasks", "view_disputes", "decide_disputes"] },
  { label: "permGroupMoney", items: ["withdrawals", "payout_methods", "money"] },
  { label: "permGroupSite", items: ["categories", "settings", "activity_log"] },
] as const;
export type Permission = (typeof permissionGroups)[number]["items"][number];
export const allPermissions: readonly Permission[] = permissionGroups.flatMap((g) => [...g.items]);
/** What a new staff member starts with. */
export const defaultPermissions: Permission[] = ["view_users", "view_tasks", "view_disputes", "review_identity", "support_chat"];

// A permission to act includes the permission to see.
const granting: Partial<Record<Permission, Permission[]>> = {
  view_users: ["view_users", "manage_users"],
  view_tasks: ["view_tasks", "cancel_tasks", "view_disputes", "decide_disputes"],
  view_disputes: ["view_disputes", "decide_disputes"],
};

type Holder = { is_admin: boolean; is_staff: boolean; permissions: string[]; suspended_at: string | null };
export function hasPermission(person: Holder | null | undefined, permission: Permission) {
  if (!person || person.suspended_at) return false;
  return person.is_admin || (person.is_staff && (granting[permission] ?? [permission]).some((p) => person.permissions.includes(p)));
}
