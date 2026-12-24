"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { OtpForm } from "@/components/auth/otp";
import { useMe, usePrefs, useSessionReset, useShowError, useT, useToast } from "@/components/providers";
import { RequireAuth } from "@/components/shell/shell";
import { Avatar, Badge, Button, Confirm, Empty, Field, Icon, Input, LinkButton, Loaded, PageHeader, PasswordInput, PhotoPicker, Stars, Tabs, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import type { Enum, Me, Profile } from "@/lib/api/types";
import { date } from "@/lib/format";
import type { Key } from "@/lib/i18n";
import { isValidEmail, isValidPhone, passwordMin, toLocalPhone } from "@/lib/rules";

function Stats({ id }: { id: string }) {
  const { t } = useT();
  const stats = useQuery({ queryKey: ["tasks", "stats", id], queryFn: () => api.stats(id) }).data;
  const items: [Key, ReactNode][] = [["statTasksDone", stats?.tasks_done ?? "–"], ["statRating", stats?.rating ?? t("noRating")], ["statReviews", stats?.reviews ?? "–"]];
  return (
    <dl className="grid grid-cols-3 gap-3">
      {items.map(([label, value]) => (
        <div key={label} className="card flex flex-col-reverse p-4 text-center">
          <dt className="text-[12.5px] text-muted">{t(label)}</dt>
          <dd className="text-2xl font-extrabold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Identity({ profile, children }: { profile: Profile; children?: ReactNode }) {
  const { t, lang } = useT();
  return (
    <section className="card flex items-center gap-4 p-5">
      <Avatar name={profile.full_name} src={api.photoUrl("avatars", profile.photo_path)} className="h-20 w-20 text-2xl" />
      <div className="min-w-0 flex-1">
        <h2 className="flex flex-wrap items-center gap-2 text-xl font-bold">
          {profile.full_name}
          {profile.verified && <Badge tone="info"><Icon name="badge_check" />{t("verifiedBadge")}</Badge>}
        </h2>
        {profile.username && <p className="text-muted">@{profile.username}</p>}
        <p className="text-[12.5px] text-muted">{t("memberSince", { date: date(profile.created_at, lang) })}</p>
        {children}
      </div>
    </section>
  );
}

export function ProfilePage() {
  return <RequireAuth>{(me) => <Own me={me} />}</RequireAuth>;
}

function Row({ icon, label, href, hint }: { icon: string; label: string; href: string; hint?: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 p-4 hover:bg-surface-alt">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-surface-alt text-lg"><Icon name={icon} /></span>
      <span className="flex-1"><span className="block font-semibold">{label}</span>{hint && <span className="block text-[12.5px] text-muted">{hint}</span>}</span>
      <Icon name="chevron_right" className="text-muted" />
    </Link>
  );
}
const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2 className="mb-2 text-[13px] font-semibold text-muted">{title}</h2>
    <div className="card divide-y divide-line overflow-hidden">{children}</div>
  </section>
);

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
  const incomplete = !profile.photo_path || !details.email || !details.address;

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
    <div className="shell py-8">
      <PageHeader title={t("navProfile")}>
        <LinkButton href={`/people/${me.id}`} small variant="secondary">{t("viewProfile")}</LinkButton>
      </PageHeader>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-4">
          <Identity profile={profile}><p className="text-[13px] text-muted">{toLocalPhone(details.phone)}</p></Identity>
          <div>
            <p className="mb-2 text-[13px] font-semibold text-muted">{t("accountType")}</p>
            <Tabs value={profile.role} onChange={(v) => v !== profile.role && role.mutate(v)} tabs={[["seeker", t("roleSeekerShort")], ["helper", t("roleHelperShort")], ["both", t("roleBothTitle")]]} />
          </div>
          <Stats id={me.id} />
          {incomplete && (
            <Link href="/profile/edit" className="flex items-center gap-3 rounded-2xl bg-accent-soft p-4 text-accent-ink">
              <Icon name="sparkles" className="text-2xl" />
              <span className="flex-1"><span className="block font-semibold">{t("completeProfileTitle")}</span><span className="block text-[13px]">{t("completeProfileBody")}</span></span>
              <Icon name="chevron_right" />
            </Link>
          )}
        </div>

        <div className="space-y-5">
          <Section title={t("sectionAccount")}>
            <Row icon="edit" label={t("editProfile")} href="/profile/edit" />
            <Row icon="key" label={t("changePassword")} href="/profile/password" />
            <Row icon="phone" label={t("changePhone")} href="/profile/phone" />
            <Row icon="id_card" label={t("identityVerification")} href="/verify" />
            {(details.is_admin || details.is_staff) && <Row icon="shield_check" label={t("adminPanel")} href="/admin" />}
          </Section>
          <Section title={t("sectionPayments")}>
            <Row icon="card" label={t("walletAndPayments")} hint={t("walletAndPaymentsHint")} href="/payment-methods" />
            <Row icon="hand_coins" label={t("earningsAndWithdrawals")} href="/wallet" />
          </Section>
          <Section title={t("settingsTitle")}>
            <div className="p-4"><Toggle checked={theme === "dark"} onChange={(v) => setTheme(v ? "dark" : "light")} label={t("darkMode")} /></div>
            <div className="flex items-center justify-between gap-4 p-4">
              <span className="font-semibold">{t("language")}</span>
              <div className="flex gap-2">
                {(["bn", "en"] as const).map((l) => (
                  <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={`chip ${lang === l ? "chip-on" : ""}`}>{t(l === "bn" ? "languageBangla" : "languageEnglish")}</button>
                ))}
              </div>
            </div>
            <Row icon="support" label={t("helpSupport")} href="/support" />
          </Section>
          <Section title={t("sectionLegal")}>
            <Row icon="file_text" label={t("termsOfService")} href="/terms" />
            <Row icon="lock" label={t("privacyPolicy")} href="/privacy" />
            <Row icon="refresh" label={t("refundPolicy")} href="/refund" />
          </Section>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button variant="secondary" busy={leave.isPending} onClick={() => leave.mutate(false)}><Icon name="logout" />{t("signOut")}</Button>
            <Button variant="secondary" onClick={() => setDialog("all")}>{t("signOutAll")}</Button>
          </div>
          <button type="button" className="w-full text-center text-[13px] font-semibold text-error" onClick={() => setDialog("delete")}>{t("deleteAccount")}</button>
        </div>
      </div>
      <Confirm open={dialog === "all"} onClose={() => setDialog(null)} title={t("signOutAllTitle")} body={t("signOutAllBody")} busy={leave.isPending} onConfirm={() => leave.mutate(true)} />
      <Confirm open={dialog === "delete"} onClose={() => setDialog(null)} title={t("deleteAccountTitle")} body={t("deleteAccountBody")} danger action={t("deleteAccount")} busy={remove.isPending} disabled={word !== "DELETE"} onConfirm={() => remove.mutate()}>
        <Field label={t("deleteAccountType", { word: "DELETE" })}><Input value={word} onChange={(e) => setWord(e.target.value)} /></Field>
      </Confirm>
    </div>
  );
}

function Sub({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="shell max-w-lg py-8">
      <PageHeader title={title} subtitle={subtitle} back="/profile" />
      <div className="card p-5 sm:p-6">{children}</div>
    </div>
  );
}

export function EditProfilePage() {
  return <RequireAuth>{(me) => <Edit me={me} />}</RequireAuth>;
}
function Edit({ me }: { me: Me }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const [name, setName] = useState(me.profile.full_name);
  const [email, setEmail] = useState(me.details.email ?? "");
  const [address, setAddress] = useState(me.details.address ?? "");
  const [photo, setPhoto] = useState<File[]>([]);
  const nameOk = name.trim().length >= 2 && name.trim().length <= 60;
  const emailOk = !email.trim() || isValidEmail(email);
  const save = useMutation({
    mutationFn: () => api.updateProfile({ full_name: name.trim(), email: email.trim() || null, address: address.trim() || null, photo: photo[0] }),
    onSuccess: () => {
      setPhoto([]);
      toast(t("profileSaved"));
    },
    onError: showError,
  });
  return (
    <Sub title={t("editProfile")}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (nameOk && emailOk) save.mutate(); }}>
        <div className="flex items-center gap-4">
          <Avatar name={name} src={api.photoUrl("avatars", me.profile.photo_path)} className="h-20 w-20 text-2xl" />
          <div>
            <p className="mb-1 text-[13px] font-semibold">{t("changePhoto")}</p>
            <PhotoPicker files={photo} onChange={setPhoto} max={1} />
          </div>
        </div>
        <Field label={t("nameLabel")} error={nameOk ? undefined : t("errorNameRequired")}><Input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label={t("emailOptional")} error={emailOk ? undefined : t("errorEmailInvalid")}><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label={t("addressOptional")}><Input value={address} maxLength={200} onChange={(e) => setAddress(e.target.value)} /></Field>
        <Button type="submit" className="w-full" busy={save.isPending} disabled={!nameOk || !emailOk}>{t("save")}</Button>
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
        <Field label={t("currentPassword")}><PasswordInput autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} /></Field>
        <Field label={t("newPassword")} error={next && next.length < passwordMin ? t("errorPasswordShort", { min: passwordMin }) : undefined}><PasswordInput autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} /></Field>
        <Field label={t("confirmPassword")} error={confirm && confirm !== next ? t("errorPasswordMismatch") : undefined}><PasswordInput autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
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
          <Field label={t("phoneLabel")} error={phone.length >= 11 && !isValidPhone(phone) ? t("errorPhoneInvalid") : undefined}>
            <Input inputMode="numeric" maxLength={11} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder={t("phoneHint")} />
          </Field>
          <Field label={t("currentPassword")}><PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          <Button type="submit" className="w-full" busy={start.isPending} disabled={!isValidPhone(phone) || !password}>{t("sendCodeButton")}</Button>
        </form>
      )}
    </Sub>
  );
}

export function PersonPage() {
  const { id } = useParams<{ id: string }>();
  const { t, lang } = useT();
  const me = useMe().data;
  const profile = useQuery({ queryKey: ["tasks", "profile", id], queryFn: () => api.profile(id) });
  const reviews = useQuery({ queryKey: ["tasks", "reviews", id], queryFn: () => api.reviews(id) });
  return (
    <div className="shell max-w-3xl space-y-5 py-8">
      <Loaded query={profile}>
        {(data) =>
          !data ? (
            <Empty title={t("notFoundTitle")}><LinkButton href="/">{t("goHome")}</LinkButton></Empty>
          ) : (
            <>
              <Identity profile={data}>{me?.id === data.id && <Link href="/profile" className="link text-[13px]">{t("editProfile")}</Link>}</Identity>
              <Stats id={data.id} />
              <section>
                <h2 className="mb-3 text-xl font-bold">{t("reviewsTitle")}</h2>
                <Loaded query={reviews}>
                  {(rows) =>
                    rows.length ? (
                      <ul className="card divide-y divide-line">
                        {rows.map((r) => (
                          <li key={r.id} className="p-4">
                            <div className="flex items-center justify-between gap-3">
                              <span className="font-semibold">{r.reviewer?.full_name}</span>
                              <Stars value={r.rating} />
                            </div>
                            {r.comment && <p className="mt-1 break-words">{r.comment}</p>}
                            <p className="text-[12px] text-muted">{date(r.created_at, lang)}</p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-muted">{t("noReviews")}</p>
                    )
                  }
                </Loaded>
              </section>
            </>
          )
        }
      </Loaded>
    </div>
  );
}
