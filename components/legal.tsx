"use client";

import Link from "next/link";
import { useT } from "@/components/providers";
import { Screen } from "@/components/shell/shell";
import { Icon } from "@/components/ui";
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
          <h2 className="text-xl font-bold">{s.title[lang]}</h2>
          {s.body && <p className="mt-1.5">{s.body[lang]}</p>}
          {s.bullets && <ul className="mt-1.5 list-disc space-y-1 pl-5">{s.bullets.map((b) => <li key={b.en}>{b[lang]}</li>)}</ul>}
        </section>
      ))}
    </>
  );
}

/** On a narrow screen, slides the strip of links sideways to the page being read. */
const showInStrip = (link: HTMLAnchorElement | null) => {
  const strip = link?.parentElement;
  if (strip) strip.scrollLeft = link.offsetLeft - strip.offsetLeft - strip.clientWidth / 2 + link.offsetWidth / 2;
};

/** A published policy, with the text taken word for word from helperbhai.com. */
export function PolicyPage({ slug }: { slug: PolicySlug }) {
  const { t, lang } = useT();
  const policy = legal.documents[slug] as Policy;
  return (
    <Screen title={policy.title[lang]} subtitle={t("policyVersion", { date: date(legal.version, lang) })} back="/" className="max-w-3xl">
      <nav className="tabs no-scrollbar mb-6 md:flex-wrap md:*:h-9" aria-label={t("policiesTitle")}>
        {Object.values(legal.documents).map((d) => (
          <Link key={d.slug} ref={d.slug === slug ? showInStrip : undefined} href={`/${d.slug}`} aria-current={d.slug === slug ? "page" : undefined} className="flex items-center">{d.title[lang]}</Link>
        ))}
      </nav>
      <article className="max-w-prose text-base leading-relaxed">
        <p className="font-semibold">{policy.intro[lang]}</p>
        <Sections policy={policy} />
        {policy.notice && <p className="marked mt-6 rounded bg-surface-alt py-4 pr-4 pl-5">{policy.notice[lang]}</p>}
      </article>
      <h2 className="section mt-10 mb-3 text-xl font-bold">{t("relatedPolicies")}</h2>
      <div className="rows">
        {(legal.related as Policy[]).map((p) => (
          <details key={p.slug} className="group open:pb-4">
            <summary className="flex cursor-pointer items-center justify-between py-4 font-semibold">
              {p.title[lang]}
              <Icon name="chevron_down" className="transition group-open:rotate-180" />
            </summary>
            <p className="text-muted">{p.intro[lang]}</p>
            <Sections policy={p} />
          </details>
        ))}
      </div>
    </Screen>
  );
}
