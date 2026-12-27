"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useShowError, useT } from "@/components/providers";
import { Icon } from "@/components/ui";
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
    onSuccess: () => client.invalidateQueries({ queryKey: ["me"] }),
    onError: showError,
  });
  if (me.profile.role !== "both") return null;
  const mode = modeOf(me);
  return (
    <div className="card grid grid-cols-2 gap-1.5 p-1.5" role="group" aria-label={t("switchMode")}>
      {([["seeker", "helpSeekerMode", "search"], ["helper", "helperMode", "briefcase"]] as const).map(([next, label, icon]) => (
        <button key={next} type="button" aria-pressed={mode === next} disabled={change.isPending} onClick={() => mode !== next && change.mutate(next)} className={`press flex items-center justify-center gap-2 rounded-xl px-3 py-3 font-bold transition ${mode === next ? "bg-brand text-on-brand" : "text-muted hover:bg-surface-alt"}`}>
          <Icon name={icon} />{t(label)}
        </button>
      ))}
    </div>
  );
}
