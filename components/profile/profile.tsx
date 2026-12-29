"use client";

import { LocationSettings } from "@/components/location";
import { ModeCard } from "@/components/shell/mode";
import { CameraCapture } from "@/components/verify/camera";
import { categoryName } from "@/components/task/shared";
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { OtpForm } from "@/components/auth/otp";
import { useCategories, useMe, usePhone, usePrefs, useSessionReset, useShowError, useT, useToast } from "@/components/providers";
import { HeaderAction, LanguageSwitch, RequireAuth, Screen } from "@/components/shell/shell";
import { Avatar, Badge, Button, Confirm, Empty, Field, Icon, Input, LinkButton, Loaded, PasswordInput, PhotoPicker, Stars, Tabs, Textarea, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import type { Enum, Me, Profile, Review } from "@/lib/api/types";
import { date } from "@/lib/format";
import type { Key } from "@/lib/i18n";
import { isValidEmail, isValidPhone, passwordMin, toLocalPhone } from "@/lib/rules";

/** Jobs done, then the two ratings: what others said about each side. */
function Stats({ profile }: { profile: Profile }) {
  const { t } = useT();
  const stats = useQuery({ queryKey: ["tasks", "stats", profile.id], queryFn: () => api.stats(profile.id) }).data;
  const sides = ([
    ["helper", "ratingAsHelper", profile.helper_rating, profile.helper_reviews_count],
    ["seeker", "ratingAsSeeker", profile.seeker_rating, profile.seeker_reviews_count],
  ] as const).filter(([side]) => profile.role === "both" || profile.role === side);
  const cell = "flex flex-col-reverse items-center justify-end px-2 py-3 text-center";
  return (
    <dl className={`grid divide-x divide-line border-y border-line ${sides.length === 2 ? "grid-cols-3" : "grid-cols-2"}`}>
      <div className={cell}>
        <dt className="text-xs text-muted">{t("statTasksDone")}</dt>
        <dd className="money text-2xl font-bold">{stats?.tasks_done ?? "–"}</dd>
      </div>
      {sides.map(([side, label, rating, count]) => (
        <div key={side} className={cell}>
          <dt className="text-xs text-muted">{t(label, { count })}</dt>
          <dd className="money flex items-center gap-1 text-2xl font-bold">{rating ?? "—"}<Icon name="star_filled" className="text-sm text-brand" /></dd>
        </div>
      ))}
    </dl>
  );
}

function Identity({ profile, children }: { profile: Profile; children?: ReactNode }) {
  const { t, lang } = useT();
  return (
    <section className="flex items-center gap-4">
      <Avatar name={profile.full_name} src={api.photoUrl("avatars", profile.photo_path)} className="h-20 w-20 text-2xl" />
      <div className="min-w-0 flex-1">
        <h2 className="flex flex-wrap items-center gap-2 text-2xl font-bold">
          {profile.full_name}
          {profile.verified && <Badge tone="info"><Icon name="badge_check" />{t("verifiedBadge")}</Badge>}
        </h2>
        {profile.username && <p className="text-muted">@{profile.username}</p>}
        <p className="text-xs text-muted">{t("memberSince", { date: date(profile.created_at, lang) })}</p>
        {children}
      </div>
    </section>
  );
}

export function ProfilePage() {
  return <RequireAuth>{(me) => <Own me={me} />}</RequireAuth>;
}

const rowClass = "flex w-full items-center gap-3.5 px-1 py-3.5 text-left";
const RowIcon = ({ name }: { name: string }) => <Icon name={name} className="shrink-0 text-xl text-muted" />;
function Row({ icon, label, href, hint }: { icon: string; label: string; href: string; hint?: string }) {
  return (
    <Link href={href} className={`${rowClass} hover:bg-surface-alt`}>
      <RowIcon name={icon} />
      <span className="flex-1"><span className="block font-semibold">{label}</span>{hint && <span className="block text-xs text-muted">{hint}</span>}</span>
      <Icon name="chevron_right" className="text-muted" />
    </Link>
  );
}
const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2 className="section mb-2 text-base font-bold">{title}</h2>
    <div className="rows">{children}</div>
  </section>
);

const roleLabel = (role: Enum<"user_role">): Key => (role === "both" ? "roleBothTitle" : role === "helper" ? "roleHelperShort" : "roleSeekerShort");

function Own({ me }: { me: Me }) {
  const { t, lang } = useT();
  const { theme, setTheme, setLang } = usePrefs();
  const toast = useToast();
  const showError = useShowError();
  const reset = useSessionReset();
  const router = useRouter();
  const [dialog, setDialog] = useState<"all" | "delete" | null>(null);
  const [word, setWord] = useState("");
  const { profile, details } = me;
  const done = [profile.photo_path, details.email, details.address].filter(Boolean).length;
  const incomplete = done < 3;
  const phone = usePhone();
  const identity = useQuery({ queryKey: ["other", "identity", me.id], queryFn: () => api.identity() }).data;
  const verification = profile.verified || identity?.status === "approved" ? t("verifiedBadge")
    : identity?.status === "pending" ? t("statusPending")
    : identity?.status === "rejected" ? t("statusRejected", { reason: identity.reject_reason ?? "" })
    : identity === undefined ? undefined : t("statusNotSubmitted");

  const role = useMutation({
    mutationFn: (value: Enum<"user_role">) => api.updateProfile({ role: value }),
    onSuccess: (_, value) => toast(t("accountTypeChanged", { role: t(value === "both" ? "roleBothTitle" : value === "helper" ? "roleHelperShort" : "roleSeekerShort") })),
    onError: showError,
  });
  const leave = useMutation({
    mutationFn: (everywhere: boolean) => api.signOut(everywhere),
    onSuccess: async () => {
      await reset();
      router.push("/");
    },
    onError: showError,
  });
  const remove = useMutation({
    mutationFn: () => api.deleteAccount(),
    onSuccess: async () => {
      toast(t("accountDeleted"));
      await reset();
      router.push("/");
    },
    onError: showError,
  });

  return (
    <Screen
      title={t("navProfile")}
      actions={
        <>
          <HeaderAction icon="user" label={t("viewProfile")} href={`/people/${me.id}`} />
          <HeaderAction icon="edit" label={t("editProfile")} href="/profile/edit" />
        </>
      }
      wideActions={<LinkButton href={`/people/${me.id}`} small variant="secondary">{t("viewProfile")}</LinkButton>}
    >
      <div className="grid items-start gap-6 max-md:pt-2 lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-12">
        <div className="space-y-5 lg:sticky lg:top-24">
          {phone ? (
            <section className="rise flex items-center gap-4">
              <Link href="/profile/edit" aria-label={t("editProfile")} className="press relative shrink-0">
                <Avatar name={profile.full_name} src={api.photoUrl("avatars", profile.photo_path)} className="h-18 w-18 text-2xl" />
                <span className="absolute -right-0.5 -bottom-0.5 grid h-6 w-6 place-items-center rounded-full border border-ink bg-surface text-xs"><Icon name="camera" /></span>
              </Link>
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-xl font-bold">{profile.full_name}</h2>
                <p className="truncate text-xs text-muted">{profile.username ? `@${profile.username} · ` : ""}{toLocalPhone(details.phone)}</p>
                <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                  <Badge tone="brand">{t(roleLabel(profile.role))}</Badge>
                  <Badge><Icon name="lock" />{t("passwordSignIn")}</Badge>
                  {profile.verified && <Badge tone="info"><Icon name="badge_check" />{t("verifiedBadge")}</Badge>}
                </p>
              </div>
            </section>
          ) : (
            <Identity profile={profile}><p className="text-sm text-muted">{toLocalPhone(details.phone)}</p></Identity>
          )}
          <div>
            <p className="mb-2 text-base font-bold md:text-xs md:font-semibold md:text-muted">{t("accountType")}</p>
            <Tabs segmented value={profile.role} onChange={(v) => v !== profile.role && role.mutate(v)} tabs={phone ? [["helper", t("roleHelperShort")], ["seeker", t("roleSeekerShort")], ["both", t("roleBothTitle")]] : [["seeker", t("roleSeekerShort")], ["helper", t("roleHelperShort")], ["both", t("roleBothTitle")]]} />
          </div>
          <ModeCard me={me} />
          <Stats profile={profile} />
          {incomplete && (
            <Link href="/profile/edit" className="press flex items-center gap-3 rounded border-2 border-brand p-4">
              {!phone && <Icon name="sparkles" className="text-2xl text-brand-ink" />}
              <span className="flex-1">
                <span className="block font-semibold">{t("completeProfileTitle")}</span>
                <span className="block text-xs text-muted">{t("completeProfileBody")}</span>
                {phone && (
                  <span className="mt-2 flex items-center gap-2">
                    <span className="flex gap-1" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className={`h-2.5 w-8 -skew-x-9 ${i < done ? "bg-brand" : "bg-line"}`} />)}</span>
                    <span className="text-xs text-muted">{Math.round((done / 3) * 100)}%</span>
                  </span>
                )}
              </span>
              <Icon name="chevron_right" className="text-muted" />
            </Link>
          )}
        </div>

        <div className="space-y-5 max-md:space-y-6">
          <Section title={t("sectionAccount")}>
            <Row icon="edit" label={t("editProfile")} href="/profile/edit" />
            <Row icon="key" label={t("changePassword")} href="/profile/password" />
            <Row icon={phone ? "smartphone" : "phone"} label={t("changePhone")} hint={phone ? toLocalPhone(details.phone) : undefined} href="/profile/phone" />
            {phone ? (
              <button type="button" className={rowClass} onClick={() => setDialog("all")}>
                <RowIcon name="logout" />
                <span className="flex-1 font-semibold">{t("signOutAll")}</span>
                <Icon name="chevron_right" className="text-muted" />
              </button>
            ) : (
              <Row icon="id_card" label={t("identityVerification")} hint={verification} href="/verify" />
            )}
            {(details.is_admin || details.is_staff) && <Row icon="shield_check" label={t("adminPanel")} href="/admin" />}
          </Section>
          <LocationSettings />
          <Section title={t("sectionPayments")}>
            <Row icon="card" label={t("walletAndPayments")} hint={t("walletAndPaymentsHint")} href="/payment-methods" />
            <Row icon="hand_coins" label={t("earningsAndWithdrawals")} href="/wallet" />
          </Section>
          <Section title={t("settingsTitle")}>
            {phone ? (
              <>
                <div className={rowClass}><RowIcon name="translate" /><span className="flex-1 font-semibold">{t("language")}</span><LanguageSwitch /></div>
                <div className={rowClass}><RowIcon name={theme === "dark" ? "moon" : "sun"} /><span className="flex-1"><Toggle checked={theme === "dark"} onChange={(v) => setTheme(v ? "dark" : "light")} label={t("darkMode")} /></span></div>
                <Row icon="chat" label={t("chatTitle")} href="/messages" />
                <Row icon="bell" label={t("notificationsTitle")} href="/notifications" />
                <Row icon="scan_face" label={t("identityVerification")} hint={verification} href="/verify" />
              </>
            ) : (
              <>
                <div className={rowClass}><Toggle checked={theme === "dark"} onChange={(v) => setTheme(v ? "dark" : "light")} label={t("darkMode")} /></div>
                <div className={`${rowClass} justify-between`}>
                  <span className="font-semibold">{t("language")}</span>
                  <div className="flex gap-2">
                    {(["bn", "en"] as const).map((l) => (
                      <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={`chip ${lang === l ? "chip-on" : ""}`}>{t(l === "bn" ? "languageBangla" : "languageEnglish")}</button>
                    ))}
                  </div>
                </div>
              </>
            )}
            <Row icon="support" label={t("helpSupport")} href="/support" />
          </Section>
          <Section title={t("sectionLegal")}>
            <Row icon="file_text" label={t("termsOfService")} href="/terms" />
            <Row icon="lock" label={t("privacyPolicy")} href="/privacy" />
            <Row icon={phone ? "receipt" : "refresh"} label={t("refundPolicy")} href="/refund" />
          </Section>
          {phone ? (
            <Button variant="danger" className="w-full" busy={leave.isPending} onClick={() => leave.mutate(false)}><Icon name="logout" />{t("signOut")}</Button>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <Button variant="secondary" busy={leave.isPending} onClick={() => leave.mutate(false)}><Icon name="logout" />{t("signOut")}</Button>
              <Button variant="secondary" onClick={() => setDialog("all")}>{t("signOutAll")}</Button>
            </div>
          )}
          <button type="button" className="w-full py-2 text-center text-sm font-semibold text-error underline-offset-4 hover:underline" onClick={() => setDialog("delete")}>{t("deleteAccount")}</button>
        </div>
      </div>
      <Confirm open={dialog === "all"} onClose={() => setDialog(null)} title={t("signOutAllTitle")} body={t("signOutAllBody")} busy={leave.isPending} onConfirm={() => leave.mutate(true)} />
      <Confirm open={dialog === "delete"} onClose={() => setDialog(null)} title={t("deleteAccountTitle")} body={t("deleteAccountBody")} danger action={t("deleteAccount")} busy={remove.isPending} disabled={word !== "DELETE"} onConfirm={() => remove.mutate()}>
        <Field label={t("deleteAccountType", { word: "DELETE" })}><Input value={word} onChange={(e) => setWord(e.target.value)} /></Field>
      </Confirm>
    </Screen>
  );
}

function Sub({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <Screen title={title} subtitle={subtitle} back="/profile" wideBack="/profile" className="max-w-lg">
      <div className="border-ink pt-4 md:border-t-2 md:pt-6">{children}</div>
    </Screen>
  );
}

export function EditProfilePage() {
  return <RequireAuth>{(me) => <Edit me={me} />}</RequireAuth>;
}
function Edit({ me }: { me: Me }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const client = useQueryClient();
  const [name, setName] = useState(me.profile.full_name);
  const [email, setEmail] = useState(me.details.email ?? "");
  const [address, setAddress] = useState(me.details.address ?? "");
  const [serviceArea, setServiceArea] = useState(me.details.service_area ?? "");
  const [about, setAbout] = useState(me.profile.about_me ?? "");
  const [skills, setSkills] = useState((me.profile.skills ?? []).join(", "));
  const [experience, setExperience] = useState(me.profile.work_experience ?? "");
  const [categories, setCategories] = useState<string[]>(me.profile.service_categories ?? []);
  const allCategories = useCategories().data ?? [];
  const [camera, setCamera] = useState(false);
  const { lang } = useT();
  const [photo, setPhoto] = useState<File[]>([]);
  const phone = usePhone();
  const preview = useMemo(() => (photo[0] ? URL.createObjectURL(photo[0]) : null), [photo]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);
  const nameOk = name.trim().length >= 2 && name.trim().length <= 60;
  const emailOk = !email.trim() || isValidEmail(email);
  const save = useMutation({
    mutationFn: () => api.updateProfile({
      full_name: name.trim(), email: email.trim() || null, address: address.trim() || null,
      service_area: serviceArea.trim() || null, about_me: about.trim() || null,
      skills: skills.split(",").map((x) => x.trim()).filter(Boolean),
      work_experience: experience.trim() || null,
      service_categories: categories, photo: photo[0],
    }),
    onSuccess: async () => {
      setPhoto([]);
      await client.invalidateQueries({ queryKey: ["me"] });
      toast(t("profileSaved"));
    },
    onError: showError,
  });
  return (
    <Sub title={t("editProfile")}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (nameOk && emailOk) save.mutate(); }}>
        {phone ? (
          <label className="press flex cursor-pointer flex-col items-center gap-2 rounded focus-within:outline-2 focus-within:outline-brand">
            <span className="relative">
              <Avatar name={name} src={preview ?? api.photoUrl("avatars", me.profile.photo_path)} className="h-24 w-24 text-2xl" />
              <span className="absolute right-0 bottom-0 grid h-7 w-7 place-items-center rounded-full border border-ink bg-surface text-sm"><Icon name="camera" /></span>
            </span>
            <span className="text-sm font-semibold text-brand-ink">{t("changePhoto")}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setPhoto(Array.from(e.target.files ?? []).slice(0, 1))} />
          </label>
        ) : (
          <div className="flex items-center gap-4">
            <Avatar name={name} src={api.photoUrl("avatars", me.profile.photo_path)} className="h-20 w-20 text-2xl" />
            <div>
              <p className="mb-1 text-xs font-semibold">{t("changePhoto")}</p>
              <PhotoPicker files={photo} onChange={setPhoto} max={1} />
            </div>
          </div>
        )}
        {camera ? (
          <CameraCapture facing="user" file={photo[0] ?? null} onChange={(file) => setPhoto(file ? [file] : [])} />
        ) : (
          <Button small variant="secondary" onClick={() => setCamera(true)}><Icon name="camera" />{t("useCamera")}</Button>
        )}
        <Field icon="user" label={t("nameLabel")} error={nameOk ? undefined : t("errorNameRequired")}><Input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></Field>
        <Field icon="mail" label={t("emailOptional")} error={emailOk ? undefined : t("errorEmailInvalid")}><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field icon="pin" label={t("profileAddressPostingLabel")} hint={t("profileAddressPostingHint")}><Input value={address} maxLength={200} onChange={(e) => setAddress(e.target.value)} /></Field>
        {(me.profile.role === "helper" || me.profile.role === "both") && <>
          <Field icon="pin" label={t("serviceAreaLabel")}><Input value={serviceArea} maxLength={200} onChange={(e) => setServiceArea(e.target.value)} /></Field>
          <Field label={t("aboutMeLabel")}><Textarea value={about} maxLength={1000} onChange={(e) => setAbout(e.target.value)} /></Field>
          <Field label={t("skillsLabel")} hint={t("commaSeparatedHint")}><Input value={skills} onChange={(e) => setSkills(e.target.value)} /></Field>
          <Field label={t("experienceLabel")}><Textarea value={experience} maxLength={2000} onChange={(e) => setExperience(e.target.value)} /></Field>
          <fieldset>
            <legend className="mb-2 text-xs font-semibold">{t("serviceCategoriesLabel")}</legend>
            <div className="flex flex-wrap gap-2">
              {allCategories.map((c) => {
                const on = categories.includes(c.id);
                return <button key={c.id} type="button" aria-pressed={on} onClick={() => setCategories(on ? categories.filter((x) => x !== c.id) : [...categories, c.id])} className={`chip ${on ? "chip-on" : ""}`}>{categoryName(c, lang)}</button>;
              })}
            </div>
          </fieldset>
        </>}
        <Button type="submit" className="w-full" busy={save.isPending} disabled={!nameOk || !emailOk}><Icon name="check" className="md:!hidden" />{t("save")}</Button>
      </form>
    </Sub>
  );
}

export function PasswordPage() {
  return <RequireAuth>{() => <Password />}</RequireAuth>;
}
function Password() {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const valid = current && next.length >= passwordMin && next === confirm;
  const save = useMutation({
    mutationFn: () => api.changePassword(current, next),
    onSuccess: () => {
      toast(t("passwordChanged"));
      router.push("/profile");
    },
    onError: showError,
  });
  return (
    <Sub title={t("changePassword")} subtitle={t("changePasswordBody")}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (valid) save.mutate(); }}>
        <Field icon="lock" label={t("currentPassword")}><PasswordInput autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} /></Field>
        <Field icon="lock" label={t("newPassword")} error={next && next.length < passwordMin ? t("errorPasswordShort", { min: passwordMin }) : undefined}><PasswordInput autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} /></Field>
        <Field icon="lock" label={t("confirmPassword")} error={confirm && confirm !== next ? t("errorPasswordMismatch") : undefined}><PasswordInput autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
        <Button type="submit" className="w-full" busy={save.isPending} disabled={!valid}>{t("save")}</Button>
      </form>
    </Sub>
  );
}

export function PhonePage() {
  return <RequireAuth>{(me) => <Phone me={me} />}</RequireAuth>;
}
function Phone({ me }: { me: Me }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const router = useRouter();
  const reset = useSessionReset();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const done = async () => {
    await reset();
    toast(t("phoneChanged"));
    router.push("/profile");
  };
  const start = useMutation({ mutationFn: () => api.startPhoneChange(password, phone), onSuccess: (changed) => (changed ? void done() : setSent(true)), onError: showError });
  const finish = useMutation({ mutationFn: (code: string) => api.finishPhoneChange(phone, code), onSuccess: done, onError: showError });
  return (
    <Sub title={t("changePhone")} subtitle={t("currentPhone", { phone: toLocalPhone(me.details.phone) })}>
      {sent ? (
        <OtpForm phone={phone} busy={finish.isPending} onSubmit={(code) => finish.mutate(code)} resend={async () => void (await api.startPhoneChange(password, phone))} />
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (isValidPhone(phone) && password) start.mutate(); }}>
          <Field icon="phone" label={t("phoneLabel")} error={phone.length >= 11 && !isValidPhone(phone) ? t("errorPhoneInvalid") : undefined}>
            <Input inputMode="numeric" maxLength={11} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder={t("phoneHint")} />
          </Field>
          <Field icon="lock" label={t("currentPassword")}><PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          <Button type="submit" className="w-full" busy={start.isPending} disabled={!isValidPhone(phone) || !password}>{t("sendCodeButton")}</Button>
        </form>
      )}
    </Sub>
  );
}

function Reviews({ profile, query }: { profile: Profile; query: UseQueryResult<Review[]> }) {
  const { t, lang } = useT();
  const [side, setSide] = useState<"helper" | "seeker">(profile.role === "seeker" ? "seeker" : "helper");
  return (
    <section>
      <h2 className="section mb-3 text-xl font-bold">{t("reviewsTitle")}</h2>
      <div className="mb-3">
        <Tabs value={side} onChange={setSide} tabs={[["helper", t("reviewsAsHelper", { count: profile.helper_reviews_count })], ["seeker", t("reviewsAsSeeker", { count: profile.seeker_reviews_count })]]} />
      </div>
      <Loaded query={query}>
        {(all) => {
          const rows = all.filter((r) => r.reviewee_role === side);
          return rows.length ? (
            <ul className="rows">
              {rows.map((r) => (
                <li key={r.id} className="py-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold">{r.reviewer?.full_name}</span>
                    <Stars value={r.rating} />
                  </div>
                  {r.comment && <p className="mt-1 break-words">{r.comment}</p>}
                  <p className="text-xs text-muted">{date(r.created_at, lang)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">{t("noReviews")}</p>
          );
        }}
      </Loaded>
    </section>
  );
}

export function PersonPage() {
  const { id } = useParams<{ id: string }>();
  const { t, lang } = useT();
  const categories = useCategories().data ?? [];
  const me = useMe().data;
  const profile = useQuery({ queryKey: ["tasks", "profile", id], queryFn: () => api.profile(id) });
  const reviews = useQuery({ queryKey: ["tasks", "reviews", id], queryFn: () => api.reviews(id) });
  return (
    <Screen title={t("navProfile")} back="/" plain className="max-w-3xl">
      <div className="space-y-6 max-md:pt-2">
      <Loaded query={profile}>
        {(data) =>
          !data ? (
            <Empty title={t("notFoundTitle")}><LinkButton href="/">{t("goHome")}</LinkButton></Empty>
          ) : (
            <>
              <Identity profile={data}>{me?.id === data.id && <Link href="/profile" className="link text-sm">{t("editProfile")}</Link>}</Identity>
              {(data.role === "helper" || data.role === "both") && (data.about_me || data.skills?.length || data.work_experience || data.service_categories?.length || data.service_area) && (
                <section className="space-y-3 text-base">
                  {data.about_me && <p className="whitespace-pre-line">{data.about_me}</p>}
                  {data.skills?.length ? <p><span className="font-semibold">{t("skillsLabel")}: </span>{data.skills.join(", ")}</p> : null}
                  {data.service_categories?.length ? <p><span className="font-semibold">{t("serviceCategoriesLabel")}: </span>{categories.filter((c) => data.service_categories.includes(c.id)).map((c) => categoryName(c, lang)).join(", ")}</p> : null}
                  {data.service_area && <p><span className="font-semibold">{t("serviceAreaLabel")}: </span>{data.service_area}</p>}
                  {data.work_experience && <p className="whitespace-pre-line"><span className="font-semibold">{t("experienceLabel")}: </span>{data.work_experience}</p>}
                </section>
              )}
              <Stats profile={data} />
              <Reviews profile={data} query={reviews} />
            </>
          )
        }
      </Loaded>
      </div>
    </Screen>
  );
}
