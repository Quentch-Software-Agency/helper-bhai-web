"use client";

import { useState } from "react";
import { useT } from "@/components/providers";
import { date } from "@/lib/format";

/** Tasks per day for the last 30 days: one series, so no legend. */
export function DailyChart({ data }: { data: { day: string; count: number }[] }) {
  const { t, lang } = useT();
  const [active, setActive] = useState<number | null>(null);
  const [today] = useState(() => Date.now());
  const counts = new Map(data.map((d) => [d.day, d.count]));
  const days = Array.from({ length: 30 }, (_, i) => {
    const day = new Date(today - (29 - i) * 86_400_000).toISOString().slice(0, 10);
    return { day, count: counts.get(day) ?? 0 };
  });
  const max = Math.max(4, ...days.map((d) => d.count));
  const shown = active === null ? null : days[active];
  return (
    <figure className="section">
      <figcaption className="mb-1 font-head text-base font-semibold">{t("chartTasks")}</figcaption>
      <p className="h-5 text-xs text-muted" aria-live="polite">
        {shown ? `${date(shown.day, lang)} · ${t("tasksCount", { count: shown.count })}` : t("tasksCount", { count: days.reduce((a, d) => a + d.count, 0) })}
      </p>
      <div className="mt-3 flex gap-2">
        <div className="flex h-40 flex-col justify-between text-right text-[11px] text-muted"><span>{max}</span><span>0</span></div>
        <div className="flex h-40 flex-1 items-end gap-0.5 border-b border-line" onMouseLeave={() => setActive(null)}>
          {days.map((d, i) => (
            <button
              key={d.day}
              type="button"
              aria-label={`${date(d.day, lang)}: ${d.count}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              className="flex h-full flex-1 items-end"
            >
              <span className={`w-full rounded-t ${active === i ? "bg-brand" : "bg-info"}`} style={{ height: `${(d.count / max) * 100}%` }} />
            </button>
          ))}
        </div>
      </div>
      <div className="mt-1 flex justify-between pl-6 text-[11px] text-muted"><span>{date(days[0].day, lang)}</span><span>{date(days[29].day, lang)}</span></div>
      <details className="mt-2 text-xs">
        <summary className="py-1.5 text-muted">{t("view")}</summary>
        <table className="mt-2 w-full"><tbody>
          {days.filter((d) => d.count).map((d) => <tr key={d.day} className="border-t border-line"><td className="py-1">{date(d.day, lang)}</td><td className="text-right">{d.count}</td></tr>)}
        </tbody></table>
      </details>
    </figure>
  );
}
