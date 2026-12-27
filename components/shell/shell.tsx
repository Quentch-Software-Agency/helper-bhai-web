"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Fresh, useMe, usePhone, usePrefs, useT } from "@/components/providers";
import { Avatar, Empty, Icon, LinkButton, Modal, PageHeader, SheetIcon, SkeletonList } from "@/components/ui";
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

function ThemeButton() {
  const { theme, setTheme } = usePrefs();
  const { t } = useT();
  return (
    <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="btn-ghost grid h-10 w-10 place-items-center rounded-lg text-lg" aria-label={t(theme === "dark" ? "themeLight" : "darkMode")}>
      <Icon name={theme === "dark" ? "sun" : "moon"} />
    </button>
  );
}

export function PrefButtons({ className = "" }: { className?: string }) {
  const { lang, setLang } = usePrefs();
  const { t } = useT();
  return (
    <span className={`flex items-center gap-1 ${className}`}>
      <button type="button" onClick={() => setLang(lang === "bn" ? "en" : "bn")} className="btn-ghost flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold" aria-label={t("language")}>
        <Icon name="translate" />
        {t(lang === "bn" ? "languageEnglish" : "languageBanglaShort")}
      </button>
      <ThemeButton />
    </span>
  );
}

export const useUnread = () => {
  const me = useMe().data;
  const query = useQuery({ queryKey: ["notifications", me?.id], queryFn: () => api.notifications(), enabled: !!me });
  return query.data?.filter((n) => !n.read).length ?? 0;
};

export const useChats = () => {
  const me = useMe().data;
  return useQuery({ queryKey: ["chat", "list", me?.id], queryFn: () => api.chats(), enabled: !!me });
};

export const useChatUnread = () => {
  const me = useMe().data?.id;
  return useChats().data?.reduce((sum, c) => sum + (c.poster_id === me ? c.poster_unread : c.helper_unread), 0) ?? 0;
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
  const chatUnread = useChatUnread();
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
              {me.profile.role === "both" && <ModeSwitch me={me} />}
              <Link href="/messages" className="btn-ghost relative grid h-10 w-10 place-items-center rounded-lg text-xl" aria-label={t("chatTitle")}>
                <Icon name="chat" />
                {chatUnread > 0 && <span className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-on-brand">{Math.min(chatUnread, 99)}</span>}
              </Link>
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

function ModeSwitch({ me }: { me: Me }) {
  const { t } = useT();
  const router = useRouter();
  const client = useQueryClient();
  const mode = me.profile.active_mode ?? "seeker";
  const change = useMutation({
    mutationFn: (next: "seeker" | "helper") => api.setActiveMode(next),
    onSuccess: (_, next) => {
      void client.invalidateQueries({ queryKey: ["me"] });
      router.push(next === "helper" ? "/" : "/my-tasks");
    },
  });
  return (
    <div className="hidden items-center gap-1 rounded-full border border-line bg-surface-alt p-1 sm:flex" role="group" aria-label={t("switchMode")}>
      {(["seeker", "helper"] as const).map((next) => (
        <button key={next} type="button" disabled={change.isPending} onClick={() => mode !== next && change.mutate(next)} className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${mode === next ? "bg-brand text-on-brand" : "text-muted hover:text-ink"}`}>
          {t(next === "seeker" ? "helpSeekerMode" : "helperMode")}
        </button>
      ))}
    </div>
  );
}

// The app's bottom bar order; only these pages show it, the rest have a back button.
const phoneTabs = [tabs[0], tabs[2], tabs[1], tabs[3], tabs[4]];
const isTabPage = (path: string) => tabs.some((tab) => tab.href === path);

function BottomNav() {
  const { t } = useT();
  const path = usePathname();
  const me = useMe().data;
  const [locked, setLocked] = useState<string | null>(null);
  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_var(--shade)]">
        <div className="grid h-16 grid-cols-5">
          {phoneTabs.map((tab) => {
            const on = isActive(path, tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={on ? "page" : undefined}
                onClick={(e) => {
                  if (me !== null || tab.href === "/") return;
                  e.preventDefault();
                  setLocked(tab.href);
                }}
                className={`press flex min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-[12.5px] leading-tight whitespace-nowrap ${on ? "font-bold text-brand-ink" : "font-medium text-muted"}`}
              >
                {tab.href === "/post" ? (
                  <>
                    <span className="-mt-7 grid h-14 w-14 shrink-0 place-items-center rounded-full border-4 border-surface bg-linear-to-br from-brand to-brand-deep text-[19px] text-on-brand shadow-[0_8px_16px_color-mix(in_srgb,var(--brand)_32%,transparent)]">
                      <Icon name="plus" className={`transition-transform duration-300 ${on ? "rotate-45" : ""}`} />
                    </span>
                    <span className="font-bold">{t(tab.label)}</span>
                  </>
                ) : (
                  <>
                    <Icon name={(on && tab.active) || tab.icon} className={`text-[19px] ${on ? "scale-108 text-brand" : ""}`} />
                    {t(tab.label)}
                  </>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
      {locked && <GuestSheet next={locked} onClose={() => setLocked(null)} />}
    </>
  );
}

/** What a guest sees on tapping something that needs an account. */
export function GuestSheet({ next, onClose }: { next: string; onClose: () => void }) {
  const { t } = useT();
  return (
    <Modal open onClose={onClose} title={t("guestPromptTitle")} center={<SheetIcon name="lock" />}>
      <p className="-mt-3 mb-6 text-center text-muted">{t("guestPromptBody")}</p>
      <div className="space-y-3">
        <LinkButton href="/signup" className="w-full" onClick={onClose}><Icon name="sparkles" />{t("signUpButton")}</LinkButton>
        <LinkButton href={`/login?next=${encodeURIComponent(next)}`} variant="secondary" className="w-full" onClick={onClose}>{t("signInButton")}</LinkButton>
      </div>
    </Modal>
  );
}

/** "EN | বাং", as in the app. */
export function LanguageSwitch() {
  const { lang, setLang } = usePrefs();
  const { t } = useT();
  return (
    <span className="relative flex shrink-0 rounded-full border border-line bg-surface p-0.5" role="group" aria-label={t("language")}>
      <span className={`absolute top-0.5 bottom-0.5 left-0.5 w-11 rounded-full bg-brand transition-transform ${lang === "bn" ? "translate-x-11" : ""}`} />
      {(["en", "bn"] as const).map((l) => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={`relative h-8 w-11 text-[12.5px] font-semibold ${lang === l ? "text-on-brand" : "text-muted"}`}>
          {l === "en" ? "EN" : t("languageBanglaShort")}
        </button>
      ))}
    </span>
  );
}

/** The footer's content, cut down for the bottom of the phone Home. */
export function CompactFooter() {
  const { t } = useT();
  return (
    <footer className="space-y-3 px-6 pt-8 pb-2 text-center text-[12.5px] text-muted">
      <div>
        <p className="flex items-center justify-center gap-1"><Icon name="lock" className="text-success" />{t("footerPayments")}</p>
        <p className="mt-1 text-hint">{t("footerLicence")}</p>
      </div>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2">
        {footerLinks.map(([href, label]) => <li key={href}><Link href={href} className="underline-offset-2 hover:underline">{t(label)}</Link></li>)}
      </ul>
      <div className="flex items-center justify-center gap-3">
        <LanguageSwitch />
        <ThemeButton />
      </div>
    </footer>
  );
}

const footerLinks: [string, Key][] = [
  ["/about", "aboutLink"], ["/contact", "contactLink"], ["/terms", "termsOfService"],
  ["/privacy", "privacyPolicy"], ["/refund", "refundPolicy"], ["/delivery", "deliveryLink"],
];

// ---- The phone header of every page but Home

const onScroll = (listener: () => void) => {
  window.addEventListener("scroll", listener, { passive: true });
  return () => window.removeEventListener("scroll", listener);
};

/** A 40px round header button; give it `href` or `onClick`. */
export function HeaderAction({ icon, label, href, onClick, external }: { icon: string; label: string; href?: string; onClick?: () => void; external?: boolean }) {
  const className = "press grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-[13px]";
  if (!href) return <button type="button" onClick={onClick} className={className} aria-label={label} title={label}><Icon name={icon} /></button>;
  return external ? (
    <a href={href} target="_blank" rel="noreferrer" className={className} aria-label={label} title={label}><Icon name={icon} /></a>
  ) : (
    <Link href={href} className={className} aria-label={label} title={label}><Icon name={icon} /></Link>
  );
}

function ScreenHeader({ title, subtitle, back, actions, tabs: below }: { title: ReactNode; subtitle?: ReactNode; back?: string; actions?: ReactNode; tabs?: ReactNode }) {
  const { t } = useT();
  const router = useRouter();
  const scrolled = useSyncExternalStore(onScroll, () => window.scrollY > 4, () => false);
  return (
    <header className={`sticky top-0 z-30 border-b bg-bg pt-[env(safe-area-inset-top)] transition-shadow ${scrolled ? "border-line shadow-[0_8px_24px_var(--shade)]" : "border-transparent"}`}>
      <div className={`flex items-center gap-2 px-4 ${subtitle ? "h-16" : "h-14"}`}>
        {back ? (
          <span className="mr-1 flex">
            <HeaderAction icon="chevron_left" label={t("back")} onClick={() => (window.history.length > 1 ? router.back() : router.push(back))} />
          </span>
        ) : (
          <span className="w-1" />
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold">{title}</h1>
          {subtitle && <p className="truncate text-[12.5px] text-muted">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {below && <div className="px-4 pb-2">{below}</div>}
    </header>
  );
}

/**
 * A page with a title. Wide screens keep the site's page header; phones get the
 * app's pinned one. The content stays mounted when the screen is turned.
 */
export function Screen({ title, subtitle, back, wideBack, actions, wideActions, tabs: below, plain, className = "", children }: {
  title: ReactNode; subtitle?: ReactNode;
  /** Where the back button goes when there is no history. */
  back?: string; wideBack?: string;
  /** Header buttons on phones and on wide screens. */
  actions?: ReactNode; wideActions?: ReactNode;
  tabs?: ReactNode;
  /** No page header on wide screens. */
  plain?: boolean;
  className?: string; children: ReactNode;
}) {
  const phone = usePhone();
  return (
    <div className={phone ? "" : `shell py-8 ${className}`}>
      {phone ? (
        <ScreenHeader title={title} subtitle={subtitle} back={back} actions={actions} tabs={below} />
      ) : (
        !plain && <PageHeader title={title} subtitle={subtitle} back={wideBack}>{wideActions}</PageHeader>
      )}
      <div className={phone ? `shell pt-2 pb-6 ${className}` : undefined}>{children}</div>
    </div>
  );
}

function Footer() {
  const { t, lang } = useT();
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="shell grid gap-8 py-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-2 text-muted">{t("tagline")}</p>
          <PrefButtons className="mt-3 -ml-2.5" />
        </div>
        <ul className="grid grid-cols-2 gap-2 self-start text-sm">
          {footerLinks.map(([href, label]) => (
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
  const path = usePathname();
  const phone = usePhone();
  const nav = phone && isTabPage(path);
  return (
    <div className={`flex min-h-dvh flex-col ${nav ? "pb-[calc(88px+env(safe-area-inset-bottom))]" : ""}`}>
      {!phone && <Header />}
      {me?.details.suspended_at && (
        <div className="bg-error/12 text-sm font-medium text-error">
          <p className="shell flex items-center gap-2 py-2.5"><Icon name="warning" />{t("suspendedBanner")} <Link href="/support" className="underline">{t("liveChat")}</Link></p>
        </div>
      )}
      <main className="flex-1">{children}</main>
      {!phone && <Footer />}
      {nav && <BottomNav />}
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
  return me.data ? <Fresh>{children(me.data)}</Fresh> : <GuestPrompt />;
}
