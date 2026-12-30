"use client";

import Link from "next/link";
import { useT } from "@/components/providers";
import { Screen } from "@/components/shell/shell";
import { Icon } from "@/components/ui";
import { Reveal } from "@/components/ui/motion";
import { date } from "@/lib/format";
import legal from "@/lib/legal.json";

type Text = { en: string; bn: string };
type Policy = { slug: string; title: Text; intro: Text; notice?: Text; sections: { title: Text; body?: Text; bullets?: Text[] }[] };
export type PolicySlug = keyof typeof legal.documents;

function Sections({ policy }: { policy: Policy }) {
  const { lang } = useT();
  return (
    <>
      {policy.sections.map((s) => (
        <section key={s.title.en} className="mt-6">
          <h2 className="text-lg font-bold">{s.title[lang]}</h2>
          {s.body && <p className="mt-1.5">{s.body[lang]}</p>}
          {s.bullets && <ul className="mt-1.5 list-disc space-y-1 pl-5">{s.bullets.map((b) => <li key={b.en}>{b[lang]}</li>)}</ul>}
        </section>
      ))}
    </>
  );
}

/** A published policy, with the text taken word for word from helperbhai.com. */
export function PolicyPage({ slug }: { slug: PolicySlug }) {
  const { t, lang } = useT();
  const policy = legal.documents[slug] as Policy;
  return (
    <Screen title={policy.title[lang]} subtitle={t("policyVersion", { date: date(legal.version, lang) })} back="/" className="max-w-3xl">
      <nav className="no-scrollbar mb-5 flex gap-2 overflow-x-auto" aria-label={t("policiesTitle")}>
        {Object.values(legal.documents).map((d) => (
          <Link key={d.slug} href={`/${d.slug}`} className={`chip ${d.slug === slug ? "chip-on" : ""}`}>{d.title[lang]}</Link>
        ))}
      </nav>
      <Reveal><article className="card p-5 leading-relaxed sm:p-8">
        <p className="font-medium">{policy.intro[lang]}</p>
        <Sections policy={policy} />
        {policy.notice && <p className="mt-6 rounded-xl bg-accent-soft p-4 text-accent-ink">{policy.notice[lang]}</p>}
      </article></Reveal>
      <h2 className="mt-8 mb-3 text-lg font-bold">{t("relatedPolicies")}</h2>
      <div className="space-y-2">
        {(legal.related as Policy[]).map((p) => (
          <details key={p.slug} className="card group p-4">
            <summary className="flex cursor-pointer items-center justify-between font-semibold">
              {p.title[lang]}
              <Icon name="chevron_down" className="transition group-open:rotate-180" />
            </summary>
            <p className="mt-2 text-muted">{p.intro[lang]}</p>
            <Sections policy={p} />
          </details>
        ))}
      </div>
    </Screen>
  );
}
