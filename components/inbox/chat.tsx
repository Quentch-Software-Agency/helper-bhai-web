"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/providers";
import { Button, Icon } from "@/components/ui";
import type { Message } from "@/lib/api/types";
import { dateTime } from "@/lib/format";

/** A support thread. `staffView` flips which side counts as "mine". */
export function Chat({ messages, staffView, onSend, busy }: { messages: Message[]; staffView?: boolean; onSend: (body: string) => Promise<unknown>; busy: boolean }) {
  const { t, lang } = useT();
  const [body, setBody] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);
  const send = async () => {
    const text = body.trim();
    if (!text || busy) return;
    setBody("");
    await onSend(text).catch(() => setBody(text));
  };
  return (
    <>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.map((m) => {
          const mine = m.from_staff === !!staffView;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${mine ? "rounded-br-md bg-brand text-on-brand" : "rounded-bl-md bg-surface-alt"}`}>
                {!mine && m.from_staff && <p className="text-[11px] font-bold text-brand-ink">{t("supportTeam")}</p>}
                <p className="break-words whitespace-pre-wrap">{m.body}</p>
                <p className="mt-0.5 text-[11px] opacity-70">{dateTime(m.created_at, lang)}</p>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <input className="input" maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} placeholder={t("supportPlaceholder")} aria-label={t("supportPlaceholder")} />
        <Button type="submit" className="!w-12 !px-0" busy={busy} disabled={!body.trim()} aria-label={t("send")}>{!busy && <Icon name="send" />}</Button>
      </form>
    </>
  );
}
