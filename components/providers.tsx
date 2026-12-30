"use client";

import { MutationCache, QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { createContext, Fragment, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { LocationKeeper } from "@/components/location";
import { PolicyGate } from "@/components/policy";
import { api } from "@/lib/api";
import { errorCode } from "@/lib/api/errors";
import { translate, type Key, type Lang, type T } from "@/lib/i18n";

// ---- Language and theme, kept on <html> (set before paint by the root layout)

type Theme = "light" | "dark";
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
function setPref(name: "lang" | "theme", value: string) {
  if (name === "lang") document.documentElement.lang = value;
  else document.documentElement.dataset.theme = value;
  try {
    localStorage.setItem(`hb.${name}`, value);
  } catch {}
  listeners.forEach((l) => l());
}

export function usePrefs() {
  const lang = useSyncExternalStore<Lang>(subscribe, () => (document.documentElement.lang === "bn" ? "bn" : "en"), () => "en");
  const theme = useSyncExternalStore<Theme>(subscribe, () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"), () => "light");
  return { lang, theme, setLang: (v: Lang) => setPref("lang", v), setTheme: (v: Theme) => setPref("theme", v) };
}
export function useT() {
  const { lang } = usePrefs();
  const t: T = useCallback((key, vars) => translate(lang, key, vars), [lang]);
  return { t, lang };
}

// ---- Screen size

const phoneQuery = "(max-width: 767px)";
const subscribePhone = (listener: () => void) => {
  const query = window.matchMedia(phoneQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};

/** True below the `md` breakpoint, where the site looks like the app. The admin console keeps one layout. */
export function usePhone() {
  const path = usePathname();
  const phone = useSyncExternalStore(subscribePhone, () => window.matchMedia(phoneQuery).matches, () => false);
  return phone && !path.startsWith("/admin");
}

// ---- Toasts

type Toast = { id: number; text: string; bad: boolean };
const ToastContext = createContext<(text: string, bad?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastContext);

/** Shows an API error in the user's language. */
export function useShowError() {
  const toast = useToast();
  const { t } = useT();
  return useCallback((error: unknown) => toast(t(errorKey(error)), true), [toast, t]);
}
export function errorKey(error: unknown): Key {
  const keys: Partial<Record<ReturnType<typeof errorCode>, Key>> = {
    not_signed_in: "guestPromptTitle", not_found: "actionFailed", not_allowed: "actionFailed",
    insufficient_balance: "errorNotEnoughBalance", top_up_disabled: "topUpOff", username_taken: "errorUsernameTaken",
    invalid_otp: "errorInvalidOtp", duplicate: "methodDuplicate", too_many_attempts: "errorTooManyAttempts",
    invalid_credentials: "errorInvalidCredentials", wrong_password: "errorWrongPassword", phone_taken: "errorPhoneTaken",
    location_required: "locationRequired", network: "errorOfflineBody", unknown: "actionFailed",
  };
  const code = errorCode(error);
  return keys[code] ?? (`err_${code}` as Key);
}

// ---- Session

export const useMe = () => useQuery({ queryKey: ["me"], queryFn: () => api.me(), staleTime: 60_000 });
export const useSettings = () => useQuery({ queryKey: ["public", "settings"], queryFn: () => api.settings() });
export const useCategories = () => useQuery({ queryKey: ["public", "categories"], queryFn: () => api.categories() });

/** Reloads who is signed in and drops everything read as the previous person. */
export function useSessionReset() {
  const client = useQueryClient();
  return useCallback(async () => {
    await client.cancelQueries();
    client.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" && q.queryKey[0] !== "public" });
    await client.refetchQueries({ queryKey: ["me"] });
  }, [client]);
}

function LiveUpdates() {
  const client = useQueryClient();
  useEffect(() => {
    const pending = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = api.subscribe((topic) => {
      pending.add(topic);
      clearTimeout(timer);
      timer = setTimeout(() => {
        const topics = new Set(pending);
        pending.clear();
        // Demo mode reports every change as "other", which refreshes it all.
        void client.invalidateQueries({ predicate: (q) => topics.has("other") || topics.has(String(q.queryKey[0])) || q.queryKey[0] === "admin" });
      }, 250);
    });
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [client]);
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(0);
  const toast = useCallback((text: string, bad = false) => {
    const id = ++next.current;
    setToasts((list) => [...list.slice(-2), { id, text, bad }]);
    setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), 4500);
  }, []);
  const [client] = useState(
    () => {
      const created: QueryClient = new QueryClient({
        defaultOptions: { queries: { staleTime: 15_000, retry: 1 }, mutations: { retry: 0 } },
        // A change may move money or statuses anywhere, so refresh what is on screen.
        mutationCache: new MutationCache({ onSettled: () => void created.invalidateQueries() }),
      });
      return created;
    },
  );
  return (
    <QueryClientProvider client={client}>
      <ToastContext value={toast}>
        <LiveUpdates />
        <LocationKeeper />
        <PolicyGate>{children}</PolicyGate>
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-60 flex flex-col items-center gap-2 px-4 md:bottom-6" role="status">
          {toasts.map((x) => (
            <div key={x.id} className="toast pop flex max-w-md items-center gap-2.5 rounded-xl bg-navy px-4 py-3 text-sm font-medium text-white shadow-pop">
              <Icon name={x.bad ? "alert_octagon" : "check_circle"} className={x.bad ? "text-[#f87171]" : "text-[#34d399]"} />
              {x.text}
            </div>
          ))}
        </div>
      </ToastContext>
    </QueryClientProvider>
  );
}

/**
 * Next keeps recently visited pages alive, typed values included. This starts
 * its children over on a fresh visit; browser Back still restores them.
 */
export function Fresh({ children }: { children: ReactNode }) {
  const { bfcacheId } = useRouter();
  return <Fragment key={bfcacheId}>{children}</Fragment>;
}

/**
 * Pages read the browser's session, language and theme, so they render only
 * after mounting; the server sends the fallback.
 */
export function ClientOnly({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  return mounted ? children : (fallback ?? <Splash />);
}

export function Splash() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand-logo.svg" alt="HelperBhai" className="h-14 w-14 animate-pulse" />
    </div>
  );
}
