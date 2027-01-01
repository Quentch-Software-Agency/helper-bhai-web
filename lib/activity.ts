// The activity log: its areas, and each entry put into a sentence.
import type { AuditEntry, ListQuery } from "@/lib/api/types";
import type { Key, T } from "@/lib/i18n";

export const activityAreas: [area: string, label: Key, tables: string[]][] = [
  ["users", "navUsers", ["profile_private", "profiles"]],
  ["identity", "navIdentity", ["identity_verifications"]],
  ["tasks", "navTasks", ["tasks"]],
  ["disputes", "navDisputes", ["disputes"]],
  ["withdrawals", "navWithdrawals", ["withdrawals"]],
  ["payouts", "navBanks", ["payment_methods"]],
  ["categories", "navCategories", ["categories"]],
  ["settings", "navSettings", ["app_settings", "policy_versions"]],
];
export const activityTables = (area: string) => activityAreas.find(([a]) => a === area)?.[2] ?? [area];

/** The chosen days as instants, in the viewer's own time zone. */
export function activityDays({ from, to }: ListQuery) {
  const start = (day: string, add: number) => {
    const at = new Date(`${day}T00:00:00`);
    at.setDate(at.getDate() + add);
    return at.toISOString();
  };
  return { since: from ? start(from, 0) : null, before: to ? start(to, 1) : null };
}

type Change = { from?: unknown; to?: unknown };
const details = (entry: AuditEntry) => (entry.details ?? {}) as Record<string, unknown>;
const isChange = (value: unknown): value is Change => !!value && typeof value === "object" && "to" in value;

/** "Admin approved Karim's ৳500 withdrawal". */
export function describeActivity(entry: AuditEntry, t: T): string {
  const [table] = entry.target.split(":");
  const d = details(entry);
  const to = (field: string) => (isChange(d[field]) ? (d[field] as Change).to : undefined);
  const has = (field: string) => field in d;
  const vars = { actor: entry.actor_name ?? "—", name: entry.subject_name ?? "—", label: entry.label ?? "" };
  const say = (key: Key) => t(key, vars);

  if (entry.action === "delete account") return say("didDeleteAccount");
  switch (table) {
    case "profile_private":
      if (has("is_admin") || has("is_staff") || has("permissions")) return say("didRoles");
      if (has("suspended_at")) return say(to("suspended_at") ? "didSuspend" : "didUnsuspend");
      if (has("withdraw_blocked")) return say(to("withdraw_blocked") ? "didBlock" : "didUnblock");
      return say("didAccount");
    case "withdrawals":
      return say(to("status") === "approved" ? "didApproveWithdrawal" : to("status") === "rejected" ? "didRejectWithdrawal" : to("status") === "completed" ? "didPayWithdrawal" : "didWithdrawal");
    case "payment_methods":
      return say(to("verified") === true ? "didVerifyMethod" : to("verified") === false ? "didUnverifyMethod" : "didMethod");
    case "identity_verifications":
      return say(to("status") === "approved" ? "didApproveIdentity" : to("status") === "rejected" ? "didRejectIdentity" : "didIdentity");
    case "tasks":
      return say(to("status") === "cancelled" ? "didCancelTask" : "didTask");
    case "disputes":
      return say(to("status") === "refund_poster" ? "didRefundDispute" : to("status") === "pay_helper" ? "didPayDispute" : to("status") === "dismissed" ? "didDismissDispute" : "didDispute");
    case "categories":
      return say(entry.action.startsWith("insert") ? "didAddCategory" : entry.action.startsWith("delete") ? "didDeleteCategory" : "didEditCategory");
    case "app_settings":
      return say("didSettings");
    case "policy_versions":
      return say(d.requires_acceptance === false ? "didPolicyPublish" : "didPolicy");
    default:
      return `${vars.actor}: ${entry.action}`;
  }
}

// Bookkeeping columns that say nothing to a reader.
const hidden = new Set(["id", "user_id", "poster_id", "helper_id", "updated_at", "created_at", "reviewed_by", "resolved_by", "reviewed_at", "resolved_at", "published_by", "published_at"]);

/** The fields an entry touched, with the value before and after. */
export function activityChanges(entry: AuditEntry): { field: string; before: unknown; after: unknown }[] {
  const removed = entry.action.startsWith("delete");
  return Object.entries(details(entry))
    .filter(([field]) => !hidden.has(field))
    .map(([field, value]) => (isChange(value) ? { field, before: value.from, after: value.to } : { field, before: removed ? value : null, after: removed ? null : value }));
}
