"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { PolicyText } from "@/components/policy-text";
import { useSettings, useShowError, useT } from "@/components/providers";
import { Badge, Button, Field, Input, Loaded, PageHeader, Select, Textarea, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import type { Policy, PolicyDocument } from "@/lib/api/types";
import { date } from "@/lib/format";
import { AdminAction } from "./kit";

type Edits = Record<string, PolicyDocument>;
const languages = ["en", "bn"] as const;
const same = (a: PolicyDocument, b: PolicyDocument) => languages.every((l) => a.title[l] === b.title[l] && a.body[l] === b.body[l]);
const filled = (d: PolicyDocument) => languages.every((l) => d.title[l].trim() && d.body[l].trim());

export function PoliciesPage() {
  const { t } = useT();
  const query = useQuery({ queryKey: ["admin", "policy"], queryFn: () => api.policy() });
  const settings = useSettings();
  return (
    <>
      <PageHeader title={t("policiesTitle")} />
      <div className="mb-5 max-w-5xl">
        <Loaded query={settings}>{(data) => <Enforce key={data.updated_at} saved={data.enforce_policy_acceptance} />}</Loaded>
      </div>
      <Loaded query={query}>{(current) => <Editor current={current} />}</Loaded>
    </>
  );
}

function Enforce({ saved }: { saved: boolean }) {
  const { t } = useT();
  const [on, setOn] = useState(saved);
  return (
    <div className="card space-y-3 p-5 sm:p-6">
      <Toggle checked={on} onChange={setOn} label={t("settingEnforcePolicy")} />
      {on && <p className="rounded-xl bg-error/10 p-3 text-[13px] text-error">{t("settingEnforcePolicyWarn")}</p>}
      {on !== saved && <AdminAction label={t("save")} variant="primary" run={() => api.admin.saveSettings({ enforce_policy_acceptance: on })} />}
    </div>
  );
}

function Editor({ current }: { current: Policy }) {
  const { t, lang } = useT();
  const [slug, setSlug] = useState("terms");
  // Unpublished edits, and the version they were made on.
  const [draft, setDraft] = useState<{ base: number; edits: Edits } | null>(null);
  const [ask, setAsk] = useState(false);
  const [preview, setPreview] = useState(false);

  const published = current.documents.find((d) => d.slug === slug) ?? current.documents[0];
  const page = draft?.edits[published.slug] ?? published;
  const changed = Object.values(draft?.edits ?? {}).filter((d) => {
    const now = current.documents.find((x) => x.slug === d.slug);
    return now && !same(d, now);
  });
  const stale = !!draft && draft.base !== current.version;
  const next = current.version + 1;
  const discard = () => {
    setDraft(null);
    setAsk(false);
  };
  const edit = (field: "title" | "body", language: "en" | "bn", value: string) =>
    setDraft({
      base: draft?.base ?? current.version,
      edits: { ...draft?.edits, [page.slug]: { ...page, [field]: { ...page[field], [language]: value } } },
    });

  return (
    <div className="max-w-5xl space-y-5">
      <div className="card space-y-4 p-5 sm:p-6">
        <p className="text-muted">{t("policyEditorIntro", { version: current.version })}</p>
        <Field label={t("policyPageLabel")}>
          <Select value={page.slug} onChange={(e) => setSlug(e.target.value)}>
            {current.documents.map((d) => (
              <option key={d.slug} value={d.slug}>{d.title[lang]}{changed.some((c) => c.slug === d.slug) ? ` • ${t("policyEdited")}` : ""}</option>
            ))}
          </Select>
        </Field>
        <p className="text-[13px] text-muted">{t("policyFormat")}</p>
        <Toggle checked={preview} onChange={setPreview} label={t("policyPreview")} />
        <div className="grid gap-5 lg:grid-cols-2">
          {languages.map((language) => {
            const name = t(language === "en" ? "policyEnglish" : "policyBangla");
            return (
              <div key={language} className="min-w-0 space-y-3">
                <Field label={`${t("policyPageTitle")} (${name})`}>
                  <Input lang={language} maxLength={120} value={page.title[language]} onChange={(e) => edit("title", language, e.target.value)} />
                </Field>
                {preview ? (
                  <div lang={language} className="max-h-[32rem] overflow-y-auto rounded-2xl border border-line p-4 leading-relaxed"><PolicyText text={page.body[language]} /></div>
                ) : (
                  <Field label={`${t("policyPageText")} (${name})`}>
                    <Textarea lang={language} rows={20} maxLength={40000} value={page.body[language]} onChange={(e) => edit("body", language, e.target.value)} />
                  </Field>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="card space-y-4 p-5 sm:p-6">
        {stale && <p className="rounded-xl bg-error/10 p-3 text-[13px] text-error">{t("err_policy_changed")}</p>}
        <Toggle checked={ask} onChange={setAsk} label={t("policyAskAgain")} hint={t("policyAskAgainHint")} />
        <div className="flex flex-wrap items-center gap-3">
          {!stale && changed.length > 0 && changed.every(filled) ? (
            <AdminAction
              label={t("policyPublish", { version: next })}
              body={t(ask ? "policyPublishAskBody" : "policyPublishBody", { count: changed.length })}
              note={t("policyNote")}
              variant="primary"
              small={false}
              run={async (note) => {
                await api.admin.publishPolicy(draft!.base, changed, ask, note);
                discard();
              }}
            />
          ) : (
            <p className="text-[13px] text-muted">{t(changed.length ? "policyIncomplete" : "policyNoChanges")}</p>
          )}
          {draft && <Button small variant="secondary" onClick={discard}>{t("policyDiscard")}</Button>}
        </div>
      </div>

      <History current={current} onLoad={(documents) => setDraft({ base: current.version, edits: Object.fromEntries(documents.map((d) => [d.slug, d])) })} />
    </div>
  );
}

function History({ current, onLoad }: { current: Policy; onLoad: (documents: PolicyDocument[]) => void }) {
  const { t, lang } = useT();
  const showError = useShowError();
  const query = useQuery({ queryKey: ["admin", "policy-versions"], queryFn: () => api.admin.policyVersions() });
  const load = (version: number) =>
    api.admin.policyVersion(version).then((documents) => {
      onLoad(documents);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, showError);
  return (
    <div className="card p-5 sm:p-6">
      <h2 className="mb-2 font-semibold">{t("policyHistory")}</h2>
      <Loaded query={query}>
        {(rows) => (
          <ul className="divide-y divide-line">
            {rows.map((row) => (
              <li key={row.version} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {t("policyRecord", { version: row.version })}
                    {row.version === current.version && <Badge tone="success">{t("policyCurrent")}</Badge>}
                    {row.requires_acceptance && <Badge tone="info">{t("policyAsked")}</Badge>}
                  </p>
                  <p className="text-[13px] break-words text-muted">
                    {[date(row.published_at, lang), row.publisher?.full_name, row.note].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {row.version !== current.version && <Button small variant="secondary" onClick={() => void load(row.version)}>{t("policyLoad")}</Button>}
              </li>
            ))}
          </ul>
        )}
      </Loaded>
    </div>
  );
}
