"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useMe, useSessionReset, useShowError, useT } from "@/components/providers";
import { GuestPrompt, Logo, PrefButtons } from "@/components/shell/shell";
import { Avatar, Empty, Icon, LinkButton, SkeletonList } from "@/components/ui";
import { api } from "@/lib/api";
import type { Key } from "@/lib/i18n";
import { hasPermission, type Permission } from "@/lib/permissions";

const nav: { href: string; label: Key; icon: string; need?: Permission }[] = [
  { href: "/admin", label: "navOverview", icon: "grid" },
  { href: "/admin/users", label: "navUsers", icon: "users", need: "view_users" },
  { href: "/admin/tasks", label: "navTasks", icon: "briefcase", need: "view_tasks" },
  { href: "/admin/disputes", label: "navDisputes", icon: "scale", need: "view_disputes" },
  { href: "/admin/identity", label: "navIdentity", icon: "id_card", need: "review_identity" },
  { href: "/admin/support", label: "navSupport", icon: "support", need: "support_chat" },
  { href: "/admin/withdrawals", label: "navWithdrawals", icon: "upload", need: "withdrawals" },
  { href: "/admin/payment-methods", label: "navBanks", icon: "bank", need: "payout_methods" },
  { href: "/admin/transactions", label: "navTransactions", icon: "receipt", need: "money" },
  { href: "/admin/earnings", label: "navEarnings", icon: "trending_up", need: "money" },
  { href: "/admin/categories", label: "navCategories", icon: "layers", need: "categories" },
  { href: "/admin/policies", label: "policiesTitle", icon: "file_text", need: "settings" },
  { href: "/admin/settings", label: "navSettings", icon: "settings", need: "settings" },
  { href: "/admin/audit", label: "navAudit", icon: "history", need: "activity_log" },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const { t } = useT();
  const me = useMe();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const reset = useSessionReset();
  const router = useRouter();
  const showError = useShowError();
  const leave = useMutation({
    mutationFn: () => api.signOut(),
    onSuccess: async () => {
      router.replace("/login");
      await reset();
    },
    onError: showError,
  });

  if (me.isPending) return <div className="shell py-10"><SkeletonList /></div>;
  if (!me.data) return <GuestPrompt />;
  const { profile, details } = me.data;
  // The database refuses these calls anyway; this only hides the screens.
  if (!details.is_admin && !details.is_staff) {
    return (
      <div className="shell max-w-md py-16">
        <Empty title={t("adminDeniedTitle")} body={t("adminDeniedBody")}><LinkButton href="/">{t("goHome")}</LinkButton></Empty>
      </div>
    );
  }

  return (
    <div data-ui="admin" className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between bg-navy px-4 text-white lg:hidden">
        <Logo light />
        <button type="button" className="p-2 text-xl" aria-expanded={open} aria-label={t("menu")} onClick={() => setOpen(!open)}><Icon name={open ? "close" : "list"} /></button>
      </header>
      <aside className={`${open ? "block" : "hidden"} bg-navy text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto`}>
        <div className="hidden p-5 lg:block">
          <Logo light />
          <p className="mt-1 text-[12px] font-semibold text-accent">{t("adminPanel")}{api.demo && ` · ${t("demoBadge")}`}</p>
        </div>
        <nav className="space-y-0.5 p-3">
          {nav.filter((item) => !item.need || hasPermission(details, item.need)).map((item) => {
            const on = item.href === "/admin" ? path === "/admin" : path.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)} aria-current={on ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${on ? "bg-brand text-on-brand" : "text-white/75 hover:bg-white/10 hover:text-white"}`}>
                <Icon name={item.icon} className="text-lg" />{t(item.label)}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <Avatar name={profile.full_name} src={api.photoUrl("avatars", profile.photo_path)} />
            <div className="min-w-0"><p className="truncate font-semibold">{profile.full_name}</p><p className="text-[12px] text-white/60">{t(details.is_admin ? "badgeAdmin" : "badgeStaff")}</p></div>
          </div>
          <PrefButtons className="mt-3 [&_button]:!text-white/80" />
          <Link href="/" className="mt-2 flex items-center gap-2 text-sm font-semibold text-white/75 hover:text-white"><Icon name="chevron_left" />{t("backToSite")}</Link>
          <button type="button" disabled={leave.isPending} onClick={() => leave.mutate()} className="mt-3 flex items-center gap-2 text-sm font-semibold text-white/75 hover:text-white"><Icon name="logout" />{t("signOut")}</button>
        </div>
      </aside>
      <main className="min-w-0 p-4 sm:p-8">{children}</main>
    </div>
  );
}
