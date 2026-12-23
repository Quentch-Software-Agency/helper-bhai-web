"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark, Icon } from "@/components/ui";
import { useApp } from "@/components/app-provider";
import { t } from "@/lib/i18n";

const navigation = [
  { href: "/", key: "home" as const, icon: "home" },
  { href: "/post", key: "post" as const, icon: "plus" },
  { href: "/my-tasks", key: "myTasks" as const, icon: "orders" },
  { href: "/wallet", key: "wallet" as const, icon: "wallet" },
  { href: "/profile", key: "profile" as const, icon: "user" },
];

export function CustomerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { store, user, isAdmin, unreadCount, setLocale, toggleTheme, error, clearError } = useApp();
  const active = (href: string) => href === "/" ? pathname === "/" : pathname.startsWith(href);
  return (
    <div className="customer-app">
      <header className="topbar">
        <div className="topbar__inner">
          <BrandMark />
          <nav className="desktop-nav" aria-label="Main navigation">
            {navigation.map((item) => <Link key={item.href} href={item.href} className={active(item.href) ? "active" : ""}>{t(store.locale, item.key)}</Link>)}
          </nav>
          <div className="topbar__actions">
            <button className="round-action language-action" onClick={() => setLocale(store.locale === "bn" ? "en" : "bn")} aria-label="Change language">{store.locale === "bn" ? "EN" : "বাং"}</button>
            <button className="round-action theme-action" onClick={toggleTheme} aria-label="Toggle theme"><Icon name={store.theme === "light" ? "moon" : "sun"} size={18} /></button>
            <Link className="round-action notification-action" href="/notifications" aria-label={t(store.locale, "notifications")}><Icon name="bell" size={18} />{unreadCount > 0 && <i />}</Link>
            {user ? (
              <Link href="/profile" className="user-chip"><span className="avatar avatar--small">{user.name.slice(0, 1)}</span><span>{user.name.split(" ")[0]}</span></Link>
            ) : <Link href="/login" className="button button--primary topbar__login">{t(store.locale, "signIn")}</Link>}
            {isAdmin && <Link className="admin-shortcut" href="/admin">Admin</Link>}
          </div>
        </div>
      </header>
      <main className="customer-main">{error && <div className="inline-error" role="alert"><Icon name="alert_octagon" size={17}/><span>{error}</span><button aria-label="Dismiss error" onClick={clearError}>×</button></div>}{children}</main>
      <footer className="customer-footer"><div><BrandMark compact /><span>Making everyday help feel a little closer.</span></div><span>© 2026 HelperBhai · Made for Bangladesh <Link href="/admin/login">Admin access</Link></span></footer>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navigation.map((item) => <Link key={item.href} href={item.href} className={active(item.href) ? "active" : ""}><Icon name={item.icon} size={19} /><span>{t(store.locale, item.key)}</span></Link>)}
      </nav>
    </div>
  );
}

