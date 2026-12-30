"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createPortal } from "react-dom";
import { useShowError, useT } from "@/components/providers";
import { Icon } from "@/components/ui";
import { SlidingPill } from "@/components/ui/motion";
import { api } from "@/lib/api";
import type { Me } from "@/lib/api/types";

/** Which side of the marketplace someone is looking at now. */
export const modeOf = (me: Me): "seeker" | "helper" =>
  me.profile.role === "both" ? (me.profile.active_mode ?? "seeker") : me.profile.role;

/** The large Help Seeker / Helper switch, for accounts that are both. */
export function ModeCard({ me }: { me: Me }) {
  const { t } = useT();
  const client = useQueryClient();
  const showError = useShowError();
  const change = useMutation({
    mutationFn: (next: "seeker" | "helper") => api.setActiveMode(next),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["me"] }),
        client.invalidateQueries({ queryKey: ["tasks"] }),
        client.invalidateQueries({ queryKey: ["wallet"] }),
      ]);
    },
    onError: showError,
  });
  if (me.profile.role !== "both") return null;
  const mode = modeOf(me);
  return (
    <>
    {/* On <body>: the frosted menu would otherwise hold this inside itself. */}
    {change.isPending && createPortal(<div className="fixed inset-0 z-[100] grid place-items-center bg-bg/95 p-6" role="status" aria-live="polite">
      <div className="max-w-sm text-center">
        <Icon name={mode === "helper" ? "briefcase" : "search"} className="mb-4 text-3xl text-brand-ink" />
        <p className="text-xl font-bold">{t(mode === "helper" ? "modeSwitchingHelper" : "modeSwitchingSeeker")}</p>
        <p className="mt-2 text-muted">{t(mode === "helper" ? "modeHelperHint" : "modeSeekerHint")}</p>
        <span className="progress mt-5 block" />
      </div>
    </div>, document.body)}
    <div className="card relative grid grid-cols-2 gap-1.5 p-1.5" role="group" aria-label={t("switchMode")}>
      <SlidingPill className="rounded-xl bg-brand" />
      {([["seeker", "helpSeekerMode", "search"], ["helper", "helperMode", "briefcase"]] as const).map(([next, label, icon]) => (
        <button key={next} type="button" data-active={mode === next} aria-pressed={mode === next} disabled={change.isPending} onClick={() => mode !== next && change.mutate(next)} className={`press relative flex items-center justify-center gap-2 rounded-xl px-3 py-3 font-bold ${mode === next ? "text-on-brand" : "text-muted hover:bg-surface-alt"}`}>
          <Icon name={icon} />{t(label)}
        </button>
      ))}
    </div>
    </>
  );
}
