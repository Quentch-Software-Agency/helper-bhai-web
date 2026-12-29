"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useMe, useT } from "@/components/providers";
import { TaskStatus } from "@/components/task/shared";
import { Avatar, Badge, Button, Empty, Loaded, Modal, PageHeader, Toggle } from "@/components/ui";
import { PrivateImages } from "@/components/ui/private-images";
import { txKinds } from "@/components/wallet/wallet";
import { api } from "@/lib/api";
import type { AdminUser, AdminUserDetail, Enum, IdentityFull } from "@/lib/api/types";
import { date, dateTime, taka } from "@/lib/format";
import type { Key } from "@/lib/i18n";
import { defaultPermissions, permissionGroups } from "@/lib/permissions";
import { toLocalPhone } from "@/lib/rules";
import { AdminAction, AdminList, useCan, useIsAdmin } from "./kit";

const roleKey: Record<Enum<"user_role">, Key> = { seeker: "roleSeekerShort", helper: "roleHelperShort", both: "roleBothTitle" };
const verification: Record<Enum<"verification_status">, [Key, "warning" | "success" | "error"]> = {
  pending: ["bidPending", "warning"], approved: ["verifiedBadge", "success"], rejected: ["withdrawRejected", "error"],
};

function Flags({ user }: { user: AdminUser }) {
  const { t } = useT();
  return (
    <span className="inline-flex flex-wrap gap-1">
      {user.details?.is_admin && <Badge tone="premium">{t("badgeAdmin")}</Badge>}
      {user.details?.is_staff && <Badge tone="info">{t("badgeStaff")}</Badge>}
      {user.verified && <Badge tone="success">{t("verifiedBadge")}</Badge>}
      {user.details?.suspended_at && <Badge tone="error">{t("badgeSuspended")}</Badge>}
      {user.details?.withdraw_blocked && <Badge tone="warning">{t("badgeBlocked")}</Badge>}
      {user.deleted && <Badge>{t("badgeDeleted")}</Badge>}
      {!user.deleted && !user.details?.suspended_at && <Badge>{t("badgeActive")}</Badge>}
    </span>
  );
}

export function Users() {
  const { t, lang } = useT();
  const router = useRouter();
  return (
    <AdminList<AdminUser>
      name="users"
      title={t("navUsers")}
      load={(q) => api.admin.users(q)}
      search={t("usersSearch")}
      filters={[["", t("all")], ["seeker", t("roleSeekerShort")], ["helper", t("roleHelperShort")], ["both", t("roleBothTitle")], ["staff", t("badgeStaff")], ["admin", t("badgeAdmin")]]}
      onRow={(u) => router.push(`/admin/users/${u.id}`)}
      columns={[
        { label: t("colName"), wide: true, render: (u) => <span className="inline-flex items-center gap-2"><Avatar name={u.full_name} src={api.photoUrl("avatars", u.photo_path)} className="h-8 w-8" />{u.full_name}</span> },
        { label: t("colPhone"), render: (u) => toLocalPhone(u.details?.phone) || "—" },
        { label: t("colRole"), render: (u) => t(roleKey[u.role]) },
        { label: t("colStatus"), render: (u) => <Flags user={u} /> },
        { label: t("colJoined"), render: (u) => date(u.created_at, lang) },
      ]}
    />
  );
}

export function UserDetail() {
  const { id } = useParams<{ id: string }>();
  const { t } = useT();
  const user = useQuery({ queryKey: ["admin", "user", id], queryFn: () => api.admin.user(id) });
  return (
    <>
      <PageHeader title={t("navUsers")} back="/admin/users" />
      <Loaded query={user}>{(data) => (data ? <UserCard user={data} /> : <Empty title={t("notFoundTitle")} />)}</Loaded>
    </>
  );
}

function UserCard({ user }: { user: AdminUserDetail }) {
  const { t, lang } = useT();
  const admin = useIsAdmin();
  const can = useCan();
  const self = useMe().data?.id === user.id;
  const [roles, setRoles] = useState(false);
  const d = user.details;
  // Only an admin acts on an admin or on other staff.
  const manage = can("manage_users") && (admin || !(d?.is_admin || d?.is_staff));
  const rows: [Key, string | null | undefined][] = [
    ["phoneLabel", toLocalPhone(d?.phone)], ["emailOptional", d?.email], ["addressOptional", d?.address],
    ["usernameLabel", user.username], ["colJoined", date(user.created_at, lang)], ["userReason", d?.suspended_reason],
  ];
  return (
    <div className="grid items-start gap-x-8 gap-y-8 xl:grid-cols-[1fr_1.3fr]">
      <div className="space-y-8">
        <section className="section">
          <div className="mb-4 flex items-center gap-3">
            <Avatar name={user.full_name} src={api.photoUrl("avatars", user.photo_path)} className="h-14 w-14 text-xl" />
            <div><h2 className="text-xl font-bold break-words">{user.full_name}</h2><Flags user={user} /></div>
          </div>
          <dl className="rows">
            {rows.filter((r) => r[1]).map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-2"><dt className="text-muted">{t(label)}</dt><dd className="text-right font-semibold break-all">{value}</dd></div>
            ))}
          </dl>
        </section>

        {!user.deleted && (manage || user.wallet) && (
          <section className="section space-y-4">
            {user.wallet && (
              <dl className="grid grid-cols-2 gap-1">
                <div className="bg-surface-alt p-3"><dt className="text-xs text-muted">{t("totalBalance")}</dt><dd className="money text-2xl font-bold">{taka(user.wallet.balance)}</dd></div>
                <div className="bg-surface-alt p-3"><dt className="text-xs text-muted">{t("statEscrow")}</dt><dd className="money text-2xl font-bold">{taka(user.wallet.locked)}</dd></div>
              </dl>
            )}
            {manage && <div className="flex flex-wrap gap-2">
              {admin && <Button small variant="secondary" onClick={() => setRoles(true)}>{t("userRoles")}</Button>}
              <AdminAction
                label={t(d?.withdraw_blocked ? "userUnblock" : "userBlock")}
                run={() => api.admin.blockWithdrawals(user.id, !d?.withdraw_blocked)}
              />
              {!self && (
                <>
                  <AdminAction
                    label={t(d?.suspended_at ? "userUnsuspend" : "userSuspend")}
                    danger={!d?.suspended_at}
                    note={d?.suspended_at ? undefined : t("userReason")}
                    run={(note) => api.admin.suspend(user.id, !d?.suspended_at, note)}
                  />
                  {admin && <AdminAction label={t("userDelete")} danger body={t("deleteAccountBody")} run={() => api.admin.deleteUser(user.id)} />}
                </>
              )}
            </div>}
          </section>
        )}

        <section className="section">
          <h2 className="text-base font-semibold">{t("policyAcceptances")}</h2>
          {user.acceptances.length ? (
            <ul className="mt-2 divide-y divide-line">
              {user.acceptances.map((a) => (
                <li key={a.id} className="py-2">
                  <p className="font-semibold">{t("policyRecord", { version: a.version })} · {dateTime(a.accepted_at, lang)}</p>
                  <p className="text-xs break-words text-muted">{t(a.context === "signup" ? "policyAtSignUp" : "policyAtUpdate")} · {a.language === "bn" ? "বাংলা" : "English"}{a.user_agent && ` · ${a.user_agent}`}</p>
                </li>
              ))}
            </ul>
          ) : <p className="mt-1 text-muted">{t("policyNone")}</p>}
        </section>

        {user.identity && (
          <section className="section">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">{t("identityVerification")}</h2>
              <Badge tone={verification[user.identity.status][1]}>{t(verification[user.identity.status][0])}</Badge>
            </div>
            <PrivateImages bucket="identity" paths={[user.identity.selfie_path, user.identity.id_front_path, user.identity.id_back_path]} />
          </section>
        )}
      </div>

      <div className="space-y-8">
        {can("view_tasks") && <section className="section">
          <h2 className="mb-1 text-base font-semibold">{t("navTasks")}</h2>
          {user.tasks.length ? (
            <ul className="divide-y divide-line">
              {user.tasks.map((task) => (
                <li key={task.id} className="flex items-center justify-between gap-3 py-3">
                  <a href={`/tasks/${task.id}`} className="-my-1 min-w-0 truncate py-1 font-semibold hover:underline">{task.title}</a>
                  <TaskStatus task={task} />
                </li>
              ))}
            </ul>
          ) : <p className="text-muted">{t("emptyList")}</p>}
        </section>}
        {can("money") && (
          <section className="section">
            <h2 className="mb-1 text-base font-semibold">{t("navTransactions")}</h2>
            {user.transactions.length ? (
              <ul className="divide-y divide-line">
                {user.transactions.map((x) => (
                  <li key={x.id} className="flex items-center justify-between gap-3 py-3">
                    <span><span className="block font-semibold">{t(txKinds[x.kind].label)}</span><span className="text-xs text-muted">{dateTime(x.created_at, lang)}</span></span>
                    <span className="money text-base font-bold">{txKinds[x.kind].sign}{taka(x.amount)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-muted">{t("emptyList")}</p>}
          </section>
        )}
      </div>
      {roles && <Roles user={user} self={self} onClose={() => setRoles(false)} />}
    </div>
  );
}

function Roles({ user, self, onClose }: { user: AdminUserDetail; self: boolean; onClose: () => void }) {
  const { t } = useT();
  const [isAdmin, setAdmin] = useState(!!user.details?.is_admin);
  const [isStaff, setStaff] = useState(!!user.details?.is_staff);
  const [permissions, setPermissions] = useState<string[]>(user.details?.is_staff ? user.details.permissions : [...defaultPermissions]);
  const toggle = (p: string) => setPermissions((list) => (list.includes(p) ? list.filter((x) => x !== p) : [...list, p]));
  return (
    <Modal open onClose={onClose} title={t("userRoles")}>
      <div className="space-y-4">
        <Toggle checked={isAdmin} onChange={setAdmin} label={t("badgeAdmin")} hint={t("adminAllHint")} disabled={self} />
        <Toggle checked={isStaff} onChange={setStaff} label={t("badgeStaff")} />
        {isStaff && !isAdmin && permissionGroups.map((group) => (
          <fieldset key={group.label} className="rounded bg-surface-alt p-3">
            <legend className="float-left mb-1 w-full text-xs font-semibold text-muted">{t(group.label)}</legend>
            {group.items.map((p) => (
              <label key={p} className="clear-left flex items-center gap-3 py-1">
                <input type="checkbox" className="h-4 w-4 accent-chosen" checked={permissions.includes(p)} onChange={() => toggle(p)} />
                {t(`perm_${p}`)}
              </label>
            ))}
          </fieldset>
        ))}
        <div className="flex justify-end"><AdminAction label={t("save")} variant="primary" small={false} run={async () => { await api.admin.setRoles(user.id, isAdmin, isStaff, permissions); onClose(); }} /></div>
      </div>
    </Modal>
  );
}

export function IdentityQueue() {
  const { t, lang } = useT();
  const me = useMe().data?.id;
  const [open, setOpen] = useState<IdentityFull | null>(null);
  return (
    <>
      <AdminList<IdentityFull>
        name="identity"
        title={t("navIdentity")}
        load={(q) => api.admin.identities(q)}
        initial="pending"
        filters={[["pending", t("bidPending")], ["approved", t("withdrawApproved")], ["rejected", t("withdrawRejected")], ["", t("all")]]}
        onRow={setOpen}
        columns={[
          { label: t("colName"), wide: true, render: (v) => v.user?.full_name },
          { label: t("colDate"), render: (v) => dateTime(v.created_at, lang) },
          { label: t("colStatus"), render: (v) => <Badge tone={verification[v.status][1]}>{t(verification[v.status][0])}</Badge> },
        ]}
      />
      {open && (
        <Modal open onClose={() => setOpen(null)} title={open.user?.full_name ?? ""}>
          <div className="grid grid-cols-2 gap-4">
            <figure>
              <figcaption className="text-xs font-semibold text-muted">{t("profilePhoto")}</figcaption>
              <Avatar name={open.user?.full_name ?? ""} src={api.photoUrl("avatars", open.user?.photo_path ?? null)} className="mt-2 h-40 w-40 text-4xl" />
            </figure>
            {([["selfie", open.selfie_path], ["idFront", open.id_front_path], ["idBack", open.id_back_path]] as const).map(([label, path]) => (
              <figure key={label}>
                <figcaption className="text-xs font-semibold text-muted">{t(label)}</figcaption>
                {path ? <PrivateImages large bucket="identity" paths={[path]} /> : <p className="mt-2 text-error">{t("photoMissing")}</p>}
              </figure>
            ))}
          </div>
          {open.reject_reason && <p className="mt-3 text-muted">{t("verifyReason", { reason: open.reject_reason })}</p>}
          {open.status === "pending" && open.user_id !== me && (
            <div className="mt-6 flex justify-end gap-3">
              <AdminAction label={t("reject")} danger note={t("rejectReason")} noteRequired run={async (note) => { await api.admin.reviewIdentity(open.id, false, note); setOpen(null); }} />
              {open.id_back_path && <AdminAction label={t("approve")} variant="primary" run={async () => { await api.admin.reviewIdentity(open.id, true, ""); setOpen(null); }} />}
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
