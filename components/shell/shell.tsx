"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Fresh, useMe, usePhone, usePrefs, useT } from "@/components/providers";
import { ModeCard } from "@/components/shell/mode";
import { Animation, Avatar, Empty, Icon, LinkButton, Modal, PageHeader, SkeletonList } from "@/components/ui";
import { api } from "@/lib/api";
import type { Me } from "@/lib/api/types";
import type { Key } from "@/lib/i18n";
import legal from "@/lib/legal.json";

export function Logo({ light }: { light?: boolean }) {
  const { t } = useT();
  return (
    <Link href="/" className={`flex shrink-0 items-center gap-2 font-head text-xl font-bold ${light ? "text-white" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand-logo.svg" alt="" className="h-9 w-9" />
      <span className="[opacity:calc(1-var(--p,0))]">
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
    <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="btn-ghost grid h-10 w-10 place-items-center rounded text-lg" aria-label={t(theme === "dark" ? "themeLight" : "darkMode")}>
      <Icon name={theme === "dark" ? "sun" : "moon"} />
    </button>
  );
}

export function PrefButtons({ className = "" }: { className?: string }) {
  const { lang, setLang } = usePrefs();
  const { t } = useT();
  return (
    <span className={`flex items-center gap-1 ${className}`}>
      <button type="button" onClick={() => setLang(lang === "bn" ? "en" : "bn")} className="btn-ghost flex h-10 items-center gap-1.5 rounded px-2.5 text-sm font-semibold" aria-label={t("language")}>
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

/** The site's header. Below `lg` the links and settings move into its menu. */
export function Header() {
  const me = useMe().data;
  const { t } = useT();
  const path = usePathname();
  const unread = useUnread();
  const chatUnread = useChatUnread();
  const phone = usePhone();
  // On phone Home the bar is part of the navy hero, and the search docks into it.
  const navy = phone && path === "/";
  const iconButton = navy ? "text-ink hover:bg-surface-alt" : "btn-ghost";
  return (
    <header data-site-header className={`sticky top-0 z-40 border-b pt-[env(safe-area-inset-top)] has-[[aria-expanded=true]]:not-data-docked:z-60 ${navy ? "on-navy border-transparent" : "border-line bg-bg"}`}>
      <div className="shell flex h-16 items-center gap-3 max-sm:gap-2 max-sm:px-4 xl:gap-4">
        <Logo light={navy} />
        <nav className="ml-0 hidden items-center self-stretch lg:flex xl:ml-4 xl:gap-1">
          {tabs.slice(0, 4).map((tab) => (
            <Link key={tab.href} href={tab.href} aria-current={isActive(path, tab.href) ? "page" : undefined} className={`flex h-full items-center border-b-[3px] px-2 pt-[3px] font-head text-base font-semibold whitespace-nowrap transition ${isActive(path, tab.href) ? "border-chosen text-ink" : "border-transparent text-muted hover:text-ink"}`}>
              {t(tab.label)}
            </Link>
          ))}
        </nav>
        <div data-header-actions className="ml-auto flex items-center gap-1">
          {api.demo && <span className="badge text-brand-ink max-lg:hidden" title={t("demoNotice")}><span className="badge-dot" />{t("demoBadge")}</span>}
          <PrefButtons className="max-lg:hidden" />
          {me ? (
            <>
              {me.profile.role === "both" && <ModeSwitch me={me} />}
              <Link href="/messages" className={`${iconButton} relative grid h-10 w-10 place-items-center rounded text-xl`} aria-label={t("chatTitle")}>
                <Icon name="chat" />
                {chatUnread > 0 && <span className="count absolute top-0.5 right-0.5">{Math.min(chatUnread, 99)}</span>}
              </Link>
              <Link href="/notifications" className={`${iconButton} relative grid h-10 w-10 place-items-center rounded text-xl`} aria-label={t("notificationsTitle")}>
                <Icon name="bell" />
                {unread > 0 && <span className="count absolute top-0.5 right-0.5">{Math.min(unread, 99)}</span>}
              </Link>
              <Link href="/profile" className="hidden lg:block" aria-label={t("navProfile")}>
                <Avatar name={me.profile.full_name} src={api.photoUrl("avatars", me.profile.photo_path)} className="h-9 w-9" />
              </Link>
            </>
          ) : (
            <LinkButton href="/login" small>{t("signInButton")}</LinkButton>
          )}
          {/* Keyed by path, so the menu is closed after any navigation. */}
          <SiteMenu key={path} path={path} me={me ?? null} buttonClass={iconButton} />
        </div>
      </div>
    </header>
  );
}

/**
 * The hamburger and the panel it drops below the header. It holds what a footer
 * would, at every width; below `lg` also the links and settings.
 */
function SiteMenu({ path, me, buttonClass }: { path: string; me: Me | null; buttonClass: string }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [explain, setExplain] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const close = () => setOpen(false);
  useEffect(() => {
    if (!open) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open]);
  const links = [...tabs, { href: "/support", label: "helpSupport" as Key, icon: "support", active: undefined }];
  return (
    <div>
      <button ref={button} type="button" onClick={() => setOpen(!open)} className={`${buttonClass} grid h-10 w-10 place-items-center rounded text-xl`} aria-label={t("menu")} aria-expanded={open} aria-controls={id}>
        <Icon name={open ? "close" : "list"} />
      </button>
      {open && (
        <>
          <div aria-hidden="true" onClick={close} className="absolute inset-x-0 top-full h-[calc(100dvh-100%)] bg-black/45" />
          <div id={id} className="paper pop absolute inset-x-0 top-full max-h-[calc(100dvh-100%)] overflow-y-auto overscroll-contain border-b border-line bg-surface shadow-pop">
            <div className="shell space-y-4 py-3 max-sm:px-4 lg:py-6">
              <div className="space-y-4 lg:hidden">
                <nav className="rows">
                  {links.map((tab) => {
                    const on = isActive(path, tab.href);
                    return (
                      <Link key={tab.href} href={tab.href} onClick={close} aria-current={on ? "page" : undefined} className={`flex items-center gap-3 border-l-[3px] px-3 py-3 font-head text-base font-semibold ${on ? "border-l-chosen bg-surface-alt text-ink" : "border-l-transparent text-muted hover:text-ink"}`}>
                        <Icon name={(on && tab.active) || tab.icon} className="text-lg" />
                        {t(tab.label)}
                      </Link>
                    );
                  })}
                </nav>
                {me && <ModeCard me={me} />}
                <div className="flex items-center gap-3 border-t border-line pt-3">
                  <LanguageSwitch />
                  <ThemeButton />
                  {api.demo && <span className="badge ml-auto text-brand-ink" title={t("demoNotice")}><span className="badge-dot" />{t("demoBadge")}</span>}
                </div>
                {!me && (
                  <div className="grid grid-cols-2 gap-2">
                    <LinkButton href="/signup" onClick={close}>{t("signUpButton")}</LinkButton>
                    <LinkButton href={`/login?next=${encodeURIComponent(path)}`} variant="secondary" onClick={close}>{t("signInButton")}</LinkButton>
                  </div>
                )}
              </div>
              <div className="grid gap-5 border-t border-line pt-4 text-sm lg:grid-cols-3 lg:border-t-0 lg:pt-0">
                <ul className="grid grid-cols-2 gap-x-6 self-start">
                  <li>
                    <button type="button" onClick={() => { close(); setExplain(true); }} className="py-2 text-left text-muted hover:text-ink">{t("howTitle")}</button>
                  </li>
                  {footerLinks.map(([href, label]) => (
                    <li key={href}><Link href={href} onClick={close} className="block py-2 text-muted hover:text-ink">{t(label)}</Link></li>
                  ))}
                </ul>
                <address className="space-y-1 text-muted not-italic">
                  <p><a href={`tel:${legal.contact.phone.replace(/[^+\d]/g, "")}`} className="hover:text-ink">{legal.contact.phone}</a></p>
                  <p><a href={`mailto:${legal.contact.email}`} className="hover:text-ink">{legal.contact.email}</a></p>
                  <p lang="en">{legal.contact.address}</p>
                </address>
                <div className="space-y-1 text-xs text-muted">
                  <p className="font-semibold">{t("tagline")}</p>
                  <p>{t("footerPayments")}</p>
                  <p>{t("footerLicence")}</p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
      {explain && (
        <Modal open onClose={() => setExplain(false)} title={t("howTitle")}>
          <ul className="space-y-6 text-center">
            {how.map(([animation, title, body]) => (
              <li key={title}>
                <Animation name={animation} />
                <h3 className="text-base font-semibold">{t(title)}</h3>
                <p className="mt-1 text-muted">{t(body)}</p>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </div>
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
    <div className="switch mx-1 hidden h-9 grid-cols-[auto_auto] text-xs lg:grid" role="group" aria-label={t("switchMode")}>
      {(["seeker", "helper"] as const).map((next) => (
        <button key={next} type="button" aria-pressed={mode === next} disabled={change.isPending} onClick={() => mode !== next && change.mutate(next)} className="px-2.5">
          {t(next === "seeker" ? "helpSeekerMode" : "helperMode")}
        </button>
      ))}
    </div>
  );
}

/** "EN | বাং", as in the app. */
export function LanguageSwitch() {
  const { lang, setLang } = usePrefs();
  const { t } = useT();
  return (
    <span className="relative flex shrink-0 rounded border border-line bg-surface p-0.5" role="group" aria-label={t("language")}>
      <span className={`absolute top-0.5 bottom-0.5 left-0.5 w-11 rounded-sm bg-chosen transition-transform ${lang === "bn" ? "translate-x-11" : ""}`} />
      {(["en", "bn"] as const).map((l) => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={`relative h-8 w-11 text-xs font-semibold ${lang === l ? "text-on-chosen" : "text-muted"}`}>
          {l === "en" ? "EN" : t("languageBanglaShort")}
        </button>
      ))}
    </span>
  );
}

const footerLinks: [string, Key][] = [
  ["/about", "aboutLink"], ["/contact", "contactLink"], ["/terms", "termsOfService"],
  ["/privacy", "privacyPolicy"], ["/refund", "refundPolicy"], ["/delivery", "deliveryLink"],
];

const how: [Parameters<typeof Animation>[0]["name"], Key, Key][] = [
  ["bids", "onboardingTitle1", "onboardingBody1"],
  ["nearby", "onboardingTitle2", "onboardingBody2"],
  ["escrow", "onboardingTitle4", "onboardingBody4"],
];

// ---- The phone page title, under the site header

/** A 40px round header button; give it `href` or `onClick`. */
export function HeaderAction({ icon, label, href, onClick, external }: { icon: string; label: string; href?: string; onClick?: () => void; external?: boolean }) {
  const className = "press grid h-10 w-10 shrink-0 place-items-center rounded border border-line bg-surface text-sm";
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
  return (
    <header>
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
          {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {below && <div className="px-4 pb-2">{below}</div>}
    </header>
  );
}

/**
 * A page with a title. Wide screens keep the site's page header; phones get the
 * app's title row. The content stays mounted when the screen is turned.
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

export function SiteShell({ children }: { children: ReactNode }) {
  const me = useMe().data;
  const { t } = useT();
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      {me?.details.suspended_at && (
        <div className="bg-error/10 text-sm font-semibold text-error">
          <p className="shell flex items-center gap-2 py-2.5"><Icon name="warning" />{t("suspendedBanner")} <Link href="/support" className="underline">{t("liveChat")}</Link></p>
        </div>
      )}
      <main className="flex-1">{children}</main>
    </div>
  );
}

export function GuestPrompt() {
  const { t } = useT();
  const path = usePathname();
  return (
    <div className="shell max-w-md py-10">
      <Empty ghost="tasks" title={t("guestPromptTitle")} body={t("guestPromptBody")}>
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
