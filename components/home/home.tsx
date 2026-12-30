"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Fresh, useCategories, useMe, useT } from "@/components/providers";
import { Button, Icon, LinkButton } from "@/components/ui";
import type { Category } from "@/lib/api/types";
import type { Key } from "@/lib/i18n";
import legal from "@/lib/legal.json";
import { districts } from "@/lib/rules";
import { categoryName } from "@/components/task/shared";
import { PageTransition, Reveal } from "@/components/ui/motion";

// Keyed by category icon, so a renamed or disabled category is still handled.
const services = [
  { icon: "cat_ac", photo: "ac", body: "homeServiceAc" },
  { icon: "cat_electrician", photo: "electrician", body: "homeServiceElectrician" },
  { icon: "cat_cleaning", photo: "cleaning", body: "homeServiceCleaning" },
  { icon: "cat_plumbing", photo: "plumbing", body: "homeServicePlumbing" },
  { icon: "cat_tutor", photo: "tutor", body: "homeServiceTutor" },
  { icon: "cat_cooking", photo: "cooking", body: "homeServiceCooking" },
  { icon: "cat_moving", photo: "moving", body: "homeServiceMoving" },
  { icon: "cat_beautician", photo: "beautician", body: "homeServiceBeautician" },
] as const satisfies readonly { icon: string; photo: string; body: Key }[];

export function HomePage() {
  const me = useMe().data;
  // Helpers look for work; guests and posters ask for help.
  const helper = !!me && (me.profile.role === "helper" || (me.profile.role === "both" && me.profile.active_mode === "helper"));
  return (
    <PageTransition>
    <div>
    {/* A kept-alive page would otherwise still hold the last search and open questions. */}
    <Fresh>
      <Hero helper={helper} />
      <Facts />
      <Services helper={helper} />
      <About />
      <Steps />
      <Why />
      <HelperBand signedIn={!!me} helper={helper} />
      <Areas />
      <Faq />
      <Contact helper={helper} />
    </Fresh>
    </div>
    </PageTransition>
  );
}

function Heading({ eyebrow, title, body, id, center }: { eyebrow: Key; title: Key; body?: Key; id: string; center?: boolean }) {
  const { t } = useT();
  return (
    <Reveal className={`max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      <p className="text-[13px] font-bold text-brand-ink uppercase">{t(eyebrow)}</p>
      <h2 id={id} className="mt-2 text-[1.7rem] leading-tight font-bold sm:text-4xl">{t(title)}</h2>
      {body && <p className="mt-3 text-[15px] text-muted sm:text-base">{t(body)}</p>}
    </Reveal>
  );
}

function Hero({ helper }: { helper: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const [text, setText] = useState("");
  const search = () => {
    const value = text.trim();
    router.push(value ? `/browse?search=${encodeURIComponent(value)}` : "/browse");
  };
  const post = <LinkButton href="/post"><Icon name="plus" />{t("postTaskButton")}</LinkButton>;
  const find = <LinkButton href="/browse" variant={helper ? "primary" : "secondary"} className={helper ? "" : "!border-white/50 !text-white hover:!bg-white/10"}><Icon name="search" />{t("findWork")}</LinkButton>;
  return (
    <section className="relative overflow-hidden bg-navy text-white">
      <span aria-hidden="true" className="pointer-events-none absolute -top-40 -left-32 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(closest-side,rgba(243,107,22,0.3),transparent)]" />
      <div className="relative h-60 sm:h-80 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-1/2">
        <Image src="/photos/hero.jpg" alt={t("homePhotoHero")} fill preload sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-[30%_center]" />
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-navy to-transparent to-40% lg:bg-linear-to-r lg:to-35%" />
      </div>
      <div className="shell relative max-sm:px-4">
        <div className="pt-4 pb-16 lg:w-1/2 lg:py-24 lg:pr-12">
          <p className="enter text-[13px] font-bold text-brand uppercase">{t("homeEyebrow")}</p>
          <h1 style={{ "--i": 1 } as React.CSSProperties} className="enter mt-3 text-[2.1rem] leading-[1.18] font-bold sm:text-5xl">{t(helper ? "homeHeroHelperTitle" : "homeHeroTitle")}</h1>
          <p style={{ "--i": 2 } as React.CSSProperties} className="enter mt-4 max-w-lg text-base text-white/80 sm:text-lg">{t(helper ? "homeHeroHelperBody" : "homeHeroBody")}</p>
          <div style={{ "--i": 3 } as React.CSSProperties} className="enter mt-7 flex flex-wrap gap-3">{helper ? find : <>{post}{find}</>}</div>
          <form role="search" onSubmit={(event) => { event.preventDefault(); search(); }} style={{ "--i": 4 } as React.CSSProperties} className="glass enter mt-6 !bg-surface/95 flex max-w-lg items-center gap-2 rounded-2xl p-1.5 pl-4 text-ink transition focus-within:ring-3 focus-within:ring-brand/40">
            <Icon name="search" className="text-muted" />
            <input type="search" enterKeyHint="search" value={text} onChange={(event) => setText(event.target.value)} placeholder={t("searchTasksHint")} aria-label={t("searchTasksHint")} className="h-11 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-sm placeholder:text-hint" />
            <Button type="submit" small>{t("search")}</Button>
          </form>
        </div>
      </div>
    </section>
  );
}

function Facts() {
  const { t, lang } = useT();
  const facts = [
    { icon: "scan_face", title: "homeTrustVerifyTitle", body: "homeFactVerify" },
    { icon: "bid", title: "homeFactBidsTitle", body: "homeFactBids" },
    { icon: "shield_check", title: "homeFactEscrowTitle", body: "homeFactEscrow" },
    { icon: "pin", title: "homeFactAreasTitle", body: "homeFactAreas" },
  ] as const;
  return (
    <section aria-label={t("homeWhyEyebrow")} className="shell relative z-10 -mt-8 max-sm:px-4">
      <ul className="glass enter grid gap-5 rounded-3xl border border-line p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4" style={{ "--i": 5 } as React.CSSProperties}>
        {facts.map((fact) => (
          <li key={fact.title} className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft text-xl text-brand-ink"><Icon name={fact.icon} /></span>
            <span>
              <span className="block font-bold">{t(fact.title)}</span>
              <span className="block text-[13px] text-muted">{t(fact.body, { count: districts.length.toLocaleString(lang) })}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Services({ helper }: { helper: boolean }) {
  const { t, lang } = useT();
  const categories = useCategories().data;
  const cards = services
    .map((service) => ({ ...service, category: categories?.find((c) => c.icon === service.icon) }))
    .filter((card): card is typeof card & { category: Category } => !!card.category);
  return (
    <section aria-labelledby="home-services" className="shell py-14 max-sm:px-4 sm:py-20">
      <Heading id="home-services" eyebrow="homeServicesEyebrow" title="homeServicesTitle" body="homeServicesBody" center />
      <ul className="mt-9 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
        {cards.map(({ category, photo, body }, i) => (
          <Reveal as="li" index={i % 4} key={category.id}>
            <Link href={`${helper ? "/browse" : "/post"}?category=${encodeURIComponent(category.id)}`} className="group card press flex h-full flex-col overflow-hidden hover:border-brand/50 hover:shadow-pop md:hover:-translate-y-1.5">
              <span className="relative block aspect-[3/2] overflow-hidden">
                <Image src={`/photos/${photo}.jpg`} alt="" fill sizes="(min-width: 1024px) 270px, (min-width: 640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-110" />
              </span>
              <span className="flex flex-1 flex-col p-4">
                <span className="text-lg font-bold">{categoryName(category, lang)}</span>
                <span className="mt-1 flex-1 text-[13.5px] text-muted">{t(body)}</span>
                <span className="link mt-3 inline-flex items-center gap-1 text-sm">{t(helper ? "homeServiceAction" : "homeServicePost")}<Icon name="arrow_right" /></span>
              </span>
            </Link>
          </Reveal>
        ))}
      </ul>
      <div className="mt-8 text-center">
        <LinkButton href="/browse" variant="secondary">{t("homeAllServices")}<Icon name="arrow_right" /></LinkButton>
      </div>
    </section>
  );
}

/** A photo beside text; the photo moves to the right with `flip`. */
function Split({ photo, alt, flip, children }: { photo: string; alt: string; flip?: boolean; children: ReactNode }) {
  return (
    <div className="shell grid items-center gap-8 py-14 max-sm:px-4 sm:py-20 lg:grid-cols-2 lg:gap-14">
      <Reveal className={`relative aspect-[4/3] overflow-hidden rounded-3xl shadow-[0_32px_64px_-32px_var(--brand)] ${flip ? "lg:order-last" : ""}`}>
        <Image src={photo} alt={alt} fill sizes="(min-width: 1024px) 550px, 100vw" className="object-cover" />
      </Reveal>
      <Reveal index={1}>{children}</Reveal>
    </div>
  );
}

function About() {
  const { t } = useT();
  return (
    <section aria-labelledby="home-about" className="border-y border-line bg-surface/70">
      <Split photo="/photos/about.jpg" alt={t("homePhotoAbout")}>
        <Heading id="home-about" eyebrow="homeAboutEyebrow" title="homeAboutTitle" />
        <p className="mt-4 text-base">{t("homeAboutIntro")}</p>
        <p className="mt-3 text-[15px] text-muted">{t("homeAboutBody")}</p>
        <LinkButton href="/about" variant="secondary" className="mt-6">{t("homeAboutAction")}<Icon name="arrow_right" /></LinkButton>
      </Split>
    </section>
  );
}

function Steps() {
  const { t, lang } = useT();
  const steps = [
    { title: "homeStepPostTitle", body: "homeStepPostBody" },
    { title: "homeStepBidsTitle", body: "homeStepBidsBody" },
    { title: "homeStepFinishTitle", body: "homeStepFinishBody" },
  ] as const;
  return (
    <section aria-labelledby="home-how" className="shell py-14 max-sm:px-4 sm:py-20">
      <Heading id="home-how" eyebrow="howTitle" title="homeHowTitle" body="homeHowBody" center />
      <ol className="mt-9 grid gap-4 md:grid-cols-3 md:gap-5">
        {steps.map((step, i) => (
          <Reveal as="li" index={i} key={step.title} className="card relative p-6 text-center md:before:absolute md:before:top-12 md:before:right-[calc(50%+32px)] md:before:-left-[11px] md:before:h-0.5 md:before:bg-brand/30 md:after:absolute md:after:top-12 md:after:-right-[11px] md:after:left-[calc(50%+32px)] md:after:h-0.5 md:after:bg-brand/30 md:first:before:hidden md:last:after:hidden">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand text-lg font-bold text-on-brand shadow-[0_10px_24px_-8px_var(--brand)]">{(i + 1).toLocaleString(lang)}</span>
            <h3 className="mt-4 text-lg font-bold">{t(step.title)}</h3>
            <p className="mt-2 text-sm text-muted">{t(step.body)}</p>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

function Why() {
  const { t } = useT();
  const points = [
    { icon: "scan_face", title: "homeTrustVerifyTitle", body: "homeTrustVerifyBody" },
    { icon: "bid", title: "homeTrustCompareTitle", body: "homeTrustCompareBody" },
    { icon: "hand_coins", title: "escrowBannerTitle", body: "escrowBannerBody" },
    { icon: "support", title: "helpSupport", body: "homeWhySupport" },
  ] as const;
  return (
    <section aria-labelledby="home-why" className="border-y border-line bg-surface/70">
      <Split photo="/photos/why.jpg" alt={t("homePhotoWhy")} flip>
        <Heading id="home-why" eyebrow="homeWhyEyebrow" title="homeTrustTitle" body="homeTrustBody" />
        <ul className="mt-6 space-y-5">
          {points.map((point, i) => (
            <Reveal as="li" index={i} key={point.title} className="flex items-start gap-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-lg text-brand-ink"><Icon name={point.icon} /></span>
              <div>
                <h3 className="font-bold">{t(point.title)}</h3>
                <p className="mt-0.5 text-sm text-muted">{t(point.body)}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </Split>
    </section>
  );
}

function HelperBand({ signedIn, helper }: { signedIn: boolean; helper: boolean }) {
  const { t } = useT();
  return (
    <section aria-labelledby="home-helper" className="relative isolate bg-navy text-white">
      <Image src="/photos/helper.jpg" alt={t("homePhotoHelper")} fill sizes="100vw" className="-z-20 object-cover" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-navy/70 lg:bg-transparent lg:bg-linear-to-r lg:from-navy lg:via-navy/55 lg:to-transparent" />
      <div className="shell py-16 max-sm:px-4 sm:py-24">
        <Reveal className="max-w-lg rounded-3xl border border-white/15 bg-navy/45 p-6 backdrop-blur-lg sm:p-8">
          <h2 id="home-helper" className="text-[1.7rem] leading-tight font-bold sm:text-4xl">{t("homeHelperTitle")}</h2>
          <p className="mt-3 text-base text-white/85">{t("homeHelperBody")}</p>
          <LinkButton href={helper ? "/browse" : signedIn ? "/profile" : "/signup"} className="mt-6">
            {helper ? t("findWork") : signedIn ? t("navProfile") : t("homeHelperAction")}<Icon name="arrow_right" />
          </LinkButton>
        </Reveal>
      </div>
    </section>
  );
}

function Areas() {
  return (
    <section aria-labelledby="home-areas" className="shell py-14 text-center max-sm:px-4 sm:py-20">
      <Heading id="home-areas" eyebrow="homeAreasEyebrow" title="homeAreasTitle" body="homeAreasBody" center />
      <ul className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-2.5">
        {districts.map((district, i) => (
          <Reveal as="li" index={i % 8} key={district} lang="en" className="press flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold shadow-card hover:border-brand/40">
            <Icon name="pin" className="text-brand-ink" />{district}
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

function Faq() {
  const { t } = useT();
  const questions = [1, 2, 3, 4, 5, 6] as const;
  return (
    <section aria-labelledby="home-faq" className="border-y border-line bg-surface/70">
      <div className="shell py-14 max-sm:px-4 sm:py-20">
        <Heading id="home-faq" eyebrow="homeFaqEyebrow" title="homeFaqTitle" center />
        <div className="mx-auto mt-8 max-w-3xl space-y-3">
          {questions.map((n) => (
            <details key={n} className="group rounded-2xl border border-line bg-surface p-4 transition hover:border-brand/40 open:shadow-card">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
                {t(`homeFaqQ${n}`)}
                <Icon name="chevron_down" className="transition duration-300 group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-sm text-muted">{t(`homeFaqA${n}`)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Contact({ helper }: { helper: boolean }) {
  const { t } = useT();
  const details = [
    { icon: "phone", label: "homeContactPhone", value: legal.contact.phone, href: `tel:${legal.contact.phone.replace(/[^+\d]/g, "")}` },
    { icon: "mail", label: "homeContactEmail", value: legal.contact.email, href: `mailto:${legal.contact.email}` },
  ] as const;
  return (
    <section aria-labelledby="home-contact" className="shell py-14 max-sm:px-4 sm:py-20">
      <Reveal className="hero rounded-3xl p-6 text-white shadow-pop sm:p-10">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-xl">
            <h2 id="home-contact" className="text-[1.7rem] leading-tight font-bold sm:text-3xl">{t("homeContactTitle")}</h2>
            <p className="mt-2 text-white/80">{t("homeContactBody")}</p>
          </div>
          <LinkButton href={helper ? "/browse" : "/post"}>{t(helper ? "findWork" : "postTaskButton")}<Icon name="arrow_right" /></LinkButton>
        </div>
        <ul className="mt-8 grid gap-5 border-t border-white/15 pt-6 md:grid-cols-2">
          {details.map((detail) => (
            <li key={detail.label} className="flex items-start gap-3">
              <Icon name={detail.icon} className="mt-1 text-xl text-brand" />
              <div className="min-w-0 break-words">
                <p className="text-[13px] text-white/60">{t(detail.label)}</p>
                <a href={detail.href} className="font-semibold hover:underline">{detail.value}</a>
              </div>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
