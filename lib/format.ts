import type { Lang, T } from "@/lib/i18n";

const grouped = new Intl.NumberFormat("en-IN");
export const amount = (value: number) => grouped.format(value);
export const taka = (value: number) => `৳${amount(value)}`;
const locale = (lang: Lang) => (lang === "bn" ? "bn-BD-u-nu-latn" : "en-GB");
export const date = (value: string, lang: Lang) =>
  new Date(value).toLocaleDateString(locale(lang), { day: "numeric", month: "short", year: "numeric" });
export const dateTime = (value: string, lang: Lang) =>
  new Date(value).toLocaleString(locale(lang), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export function timeAgo(value: string, t: T) {
  const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60_000);
  if (minutes < 1) return t("timeJustNow");
  if (minutes < 60) return t("timeMinutesAgo", { count: minutes });
  if (minutes < 1440) return t("timeHoursAgo", { count: Math.floor(minutes / 60) });
  return t("timeDaysAgo", { count: Math.floor(minutes / 1440) });
}
export const duration = (hours: number, t: T) =>
  hours >= 24 && hours % 24 === 0 ? t("daysShort", { count: hours / 24 }) : t("hoursShort", { count: hours });
export const maskAccount = (v: string) => (v.length <= 6 || v.includes("•") ? v : `${v.slice(0, 5)}•••${v.slice(-3)}`);
