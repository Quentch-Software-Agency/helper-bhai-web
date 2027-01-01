"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { PolicyText } from "@/components/policy-text";
import { useT } from "@/components/providers";
import { Screen } from "@/components/shell/shell";
import { Icon, Loaded } from "@/components/ui";
import { Reveal } from "@/components/ui/motion";
import { api } from "@/lib/api";
import { date } from "@/lib/format";
import legal from "@/lib/legal.json";

export type PolicySlug = "about" | "contact" | "terms" | "privacy" | "refund" | "delivery";

/** A published policy page, in the latest version. */
export function PolicyPage({ slug }: { slug: PolicySlug }) {
  const { t, lang } = useT();
  const query = useQuery({ queryKey: ["public", "policy"], queryFn: () => api.policy() });
  const policy = query.data?.documents.find((d) => d.slug === slug);
  // The shipped title stands in while the published one loads.
  const title = (policy ?? legal.documents.find((d) => d.slug === slug))?.title[lang] ?? "";
  return (
    <Screen title={title} subtitle={query.data && t("policyVersion", { date: date(query.data.published_at, lang) })} back="/" className="max-w-3xl">
      <Loaded query={query}>
        {({ documents }) => (
          <>
            <nav className="no-scrollbar mb-5 flex gap-2 overflow-x-auto" aria-label={t("policiesTitle")}>
              {documents.filter((d) => d.kind === "page").map((d) => (
                <Link key={d.slug} href={`/${d.slug}`} className={`chip ${d.slug === slug ? "chip-on" : ""}`}>{d.title[lang]}</Link>
              ))}
            </nav>
            <Reveal><article className="card p-5 leading-relaxed sm:p-8">
              <PolicyText text={policy?.body[lang] ?? ""} />
            </article></Reveal>
            <h2 className="mt-8 mb-3 text-lg font-bold">{t("relatedPolicies")}</h2>
            <div className="space-y-2">
              {documents.filter((d) => d.kind === "related").map((d) => (
                <details key={d.slug} className="card group p-4">
                  <summary className="flex cursor-pointer items-center justify-between font-semibold">
                    {d.title[lang]}
                    <Icon name="chevron_down" className="transition group-open:rotate-180" />
                  </summary>
                  <div className="mt-2"><PolicyText text={d.body[lang]} /></div>
                </details>
              ))}
            </div>
          </>
        )}
      </Loaded>
    </Screen>
  );
}
