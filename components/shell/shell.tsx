"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useMe, usePrefs, useT } from "@/components/providers";
import { Avatar, Empty, Icon, LinkButton, SkeletonList } from "@/components/ui";
import { api } from "@/lib/api";
import type { Me } from "@/lib/api/types";
import type { Key } from "@/lib/i18n";
import legal from "@/lib/legal.json";

export function Logo({ light }: { light?: boolean }) {
  const { t } = useT();
  return (
    <Link href="/" className={`flex items-center gap-2 text-lg font-extrabold ${light ? "text-white" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand-logo.svg" alt="" className="h-9 w-9" />
      <span>
        {t("brandFirst")}
        <span className="text-brand">{t("brandSecond")}</span>
      </span>
    </Link>
  );
}

export function PrefButtons({ className = "" }: { className?: string }) {
  const { lang, theme, setLang, setTheme } = usePrefs();
  const { t } = useT();
  return (
    <span className={`flex items-center gap-1 ${className}`}>
      <button type="button" onClick={() => setLang(lang === "bn" ? "en" : "bn")} className="btn-ghost flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold" aria-label={t("language")}>
        <Icon name="translate" />
        {t(lang === "bn" ? "languageEnglish" : "languageBanglaShort")}
      </button>
      <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="btn-ghost grid h-10 w-10 place-items-center rounded-lg text-lg" aria-label={t(theme === "dark" ? "themeLight" : "darkMode")}>
        <Icon name={theme === "dark" ? "sun" : "moon"} />
      </button>
    </span>
  );
}

export const useUnread = () => {
  const me = useMe().data;
  const query = useQuery({ queryKey: ["notifications", me?.id], queryFn: () => api.notifications(), enabled: !!me });
  return query.data?.filter((n) => !n.read).length ?? 0;
};

const tabs: { href: string; label: Key; icon: string; active?: string }[] = [
  { href: "/", label: "navHome", icon: "home", active: "home_fill" },
  { href: "/post", label: "navPostTask", icon: "plus" },
  { href: "/my-tasks", label: "navMyTasks", icon: "briefcase", active: "briefcase_fill" },
  { href: "/wallet", label: "navWallet", icon: "wallet", active: "wallet_fill" },
  { href: "/profile", label: "navProfile", icon: "user", active: "user_fill" },
];
const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

function Header() {
  const me = useMe().data;
  const { t } = useT();
  const path = usePathname();
  const unread = useUnread();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur">
      <div className="shell flex h-16 items-center gap-4">
        <Logo />
        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {tabs.slice(0, 4).map((tab) => (
            <Link key={tab.href} href={tab.href} aria-current={isActive(path, tab.href) ? "page" : undefined} className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive(path, tab.href) ? "bg-surface-alt text-ink" : "text-muted hover:text-ink"}`}>
              {t(tab.label)}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          {api.demo && <span className="badge bg-warning/15 text-accent-ink" title={t("demoNotice")}>{t("demoBadge")}</span>}
          <PrefButtons className="max-sm:hidden" />
          {me ? (
            <>
              <Link href="/notifications" className="btn-ghost relative grid h-10 w-10 place-items-center rounded-lg text-xl" aria-label={t("notificationsTitle")}>
                <Icon name="bell" />
                {unread > 0 && <span className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-on-brand">{Math.min(unread, 99)}</span>}
              </Link>
              <Link href="/profile" className="hidden md:block" aria-label={t("navProfile")}>
                <Avatar name={me.profile.full_name} src={api.photoUrl("avatars", me.profile.photo_path)} className="h-9 w-9" />
              </Link>
            </>
          ) : (
            <LinkButton href="/login" small>{t("signInButton")}</LinkButton>
          )}
        </div>
      </div>
    </header>
  );
}

function BottomNav() {
  const { t } = useT();
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      {tabs.map((tab) => {
        const on = isActive(path, tab.href);
        return (
          <Link key={tab.href} href={tab.href} aria-current={on ? "page" : undefined} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${on ? "text-brand-ink" : "text-muted"}`}>
            {tab.href === "/post" ? (
              <span className="-mt-6 grid h-12 w-12 place-items-center rounded-full bg-brand text-2xl text-on-brand shadow-pop"><Icon name="plus" /></span>
            ) : (
              <Icon name={(on && tab.active) || tab.icon} className="text-xl" />
            )}
            {t(tab.label)}
          </Link>
        );
      })}
    </nav>
  );
}

function Footer() {
  const { t, lang } = useT();
  const links: [string, Key][] = [
    ["/about", "aboutLink"], ["/contact", "contactLink"], ["/terms", "termsOfService"],
    ["/privacy", "privacyPolicy"], ["/refund", "refundPolicy"], ["/delivery", "deliveryLink"],
  ];
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="shell grid gap-8 py-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-2 text-muted">{t("tagline")}</p>
          <PrefButtons className="mt-3 -ml-2.5" />
        </div>
        <ul className="grid grid-cols-2 gap-2 self-start text-sm">
          {links.map(([href, label]) => (
            <li key={href}><Link href={href} className="text-muted hover:text-ink">{t(label)}</Link></li>
          ))}
        </ul>
        <address className="space-y-1 text-sm text-muted not-italic">
          <p>{legal.contact.phone}</p>
          <p>{legal.contact.email}</p>
          <p lang="en">{legal.contact.address}</p>
        </address>
      </div>
      <div className="shell space-y-1 border-t border-line py-4 text-[12.5px] text-muted" lang={lang}>
        <p>{t("footerPayments")}</p>
        <p>{t("footerLicence")}</p>
      </div>
    </footer>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  const me = useMe().data;
  const { t } = useT();
  return (
    <div className="flex min-h-dvh flex-col pb-20 md:pb-0">
      <Header />
      {me?.details.suspended_at && (
        <div className="bg-error/12 text-sm font-medium text-error">
          <p className="shell flex items-center gap-2 py-2.5"><Icon name="warning" />{t("suspendedBanner")} <Link href="/support" className="underline">{t("liveChat")}</Link></p>
        </div>
      )}
      <main className="flex-1">{children}</main>
      <Footer />
      <BottomNav />
    </div>
  );
}

export function GuestPrompt() {
  const { t } = useT();
  const path = usePathname();
  return (
    <div className="shell max-w-md py-10">
      <Empty animation="nearby" title={t("guestPromptTitle")} body={t("guestPromptBody")}>
        <LinkButton href={`/login?next=${encodeURIComponent(path)}`}>{t("signInButton")}</LinkButton>
        <LinkButton href="/signup" variant="secondary">{t("signUpButton")}</LinkButton>
      </Empty>
    </div>
  );
}

/** Renders for a signed-in user; everyone else is asked to sign in. */
export function RequireAuth({ children }: { children: (me: Me) => ReactNode }) {
  const me = useMe();
  if (me.isPending) return <div className="shell py-8"><SkeletonList /></div>;
  return me.data ? children(me.data) : <GuestPrompt />;
}
