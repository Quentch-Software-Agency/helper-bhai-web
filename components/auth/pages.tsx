"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { Fresh, usePhone, useSessionReset, useShowError, useT, useToast } from "@/components/providers";
import { HeaderAction, LanguageSwitch, Logo, PrefButtons } from "@/components/shell/shell";
import { Button, Field, Icon, Input, PasswordInput } from "@/components/ui";
import { LocationStep } from "@/components/location";
import { PolicyCheckbox } from "@/components/policy";
import { api } from "@/lib/api";
import { demoAccounts } from "@/lib/api/demo/seed";
import type { Enum, SignUp } from "@/lib/api/types";
import type { Key } from "@/lib/i18n";
import { isValidPhone, isValidUsername, passwordMin } from "@/lib/rules";
import { OtpForm } from "./otp";

function AuthFrame({ title, subtitle, onBack, children }: { title: string; subtitle?: string; onBack?: () => void; children: ReactNode }) {
  const { t } = useT();
  const phone = usePhone();
  return (
    <div className="grid min-h-dvh max-md:relative max-md:isolate max-md:overflow-hidden lg:grid-cols-2">
      {/* The app's soft colour glows behind the form. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 md:hidden">
        <span className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand/15 blur-3xl" />
        <span className="absolute top-1/3 -left-32 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
        <span className="absolute -right-24 -bottom-24 h-64 w-64 rounded-full bg-info/10 blur-3xl" />
      </div>
      <aside className="hero hidden flex-col justify-between p-12 text-white lg:flex">
        <Logo light />
        <div>
          <h2 className="max-w-md text-4xl font-extrabold">{t("welcomeTitle")}</h2>
          <p className="mt-3 max-w-md text-white/70">{t("welcomeSubtitle")}</p>
          <ul className="mt-8 space-y-4">
            {([["bid", "welcomeFeatureBids"], ["shield_check", "welcomeFeatureEscrow"], ["map", "welcomeFeatureNearby"]] as const).map(([icon, key]) => (
              <li key={key} className="flex items-center gap-3 font-semibold">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-lg text-accent"><Icon name={icon} /></span>
                {t(key)}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-white/60">{t("footerLicence")}</p>
      </aside>
      <main className="flex flex-col px-4 py-5 max-md:px-6 max-md:pt-[calc(12px+env(safe-area-inset-top))] sm:px-8">
        <div className="flex min-h-12 items-center justify-between">
          {phone ? (
            <>
              {onBack ? <HeaderAction icon="chevron_left" label={t("back")} onClick={onBack} /> : <Logo />}
              <LanguageSwitch />
            </>
          ) : (
            <>
              <span className="lg:invisible"><Logo /></span>
              <PrefButtons />
            </>
          )}
        </div>
        <div className="m-auto w-full max-w-sm py-10 max-md:pt-6 max-md:pb-4">
          {phone && (
            <span className="rise mx-auto mb-5 grid h-20 w-20 place-items-center rounded-3xl bg-surface shadow-[0_10px_30px_rgb(243_107_22/0.35)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand-logo.svg" alt="" className="h-12 w-12" />
            </span>
          )}
          <h1 className="text-[28px] font-extrabold max-md:text-center max-md:text-2xl">{title}</h1>
          {subtitle && <p className="mt-1 mb-6 text-muted max-md:text-center">{subtitle}</p>}
          <div className="rise max-md:rounded-3xl max-md:border max-md:border-line max-md:bg-surface max-md:p-5 max-md:shadow-card">{children}</div>
          <p className="mt-6 text-center"><Link href="/" className="text-[13px] font-semibold text-muted hover:text-ink">{t("browseAsGuest")}</Link></p>
          {phone && <p className="mt-4 flex items-center justify-center gap-1.5 text-[12px] text-muted"><Icon name="shield_check" className="shrink-0 text-success" />{t("secureNote")}</p>}
        </div>
      </main>
    </div>
  );
}

/** Only same-site paths, so a link cannot send people elsewhere after sign in. */
const safeNext = (next: string | null) => (next && /^\/(?![/\\])/.test(next) ? next : "/");

function useEnter() {
  const reset = useSessionReset();
  const router = useRouter();
  const params = useSearchParams();
  return async () => {
    await reset();
    router.replace(safeNext(params.get("next")));
  };
}

export const LoginPage = () => <Suspense><Fresh><Login /></Fresh></Suspense>;
function Login() {
  const { t } = useT();
  const showError = useShowError();
  const enter = useEnter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [device, setDevice] = useState<string | null>(null);
  const signIn = useMutation({
    mutationFn: (who: { identifier: string; password: string }) => api.signIn(who.identifier, who.password),
    onSuccess: (result) => (result.device ? setDevice(result.device.phone) : void enter()),
    onError: showError,
  });
  const verify = useMutation({ mutationFn: (code: string) => api.verifyDevice(device!, code), onSuccess: enter, onError: showError });

  if (device) {
    return (
      <AuthFrame title={t("verifyDeviceTitle")} subtitle={t("verifyDeviceSubtitle", { phone: device })} onBack={() => setDevice(null)}>
        <OtpForm phone={device} busy={verify.isPending} onSubmit={(code) => verify.mutate(code)} resend={() => api.resendCode(device)} />
      </AuthFrame>
    );
  }
  return (
    <AuthFrame title={t("signInTitle")} subtitle={t("signInSubtitle")}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (identifier && password) signIn.mutate({ identifier, password }); }}>
        <Field icon="user_circle" label={t("identifierLabel")}>
          <Input className="text-ellipsis" autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder={t("identifierHint")} required />
        </Field>
        <Field icon="lock" label={t("passwordLabel")}>
          <PasswordInput autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        <p className="text-right"><Link href="/forgot-password" className="link text-[13px]">{t("forgotPassword")}</Link></p>
        <Button type="submit" className="w-full" busy={signIn.isPending}>{t("signInButton")}<Icon name="arrow_right" className="md:!hidden" /></Button>
        <p className="text-center text-muted">{t("noAccount")} <Link href="/signup" className="link">{t("createOne")}</Link></p>
      </form>
      {api.demo && (
        <div className="mt-6 rounded-2xl border border-dashed border-hint p-4 max-md:p-3">
          <p className="font-semibold">{t("demoAccountTitle")}</p>
          <p className="mb-3 text-[12.5px] text-muted">{t("demoNotice")}</p>
          <div className="grid grid-cols-3 gap-2">
            {demoAccounts.map((a) => (
              <button key={a.phone} type="button" className="chip justify-center" onClick={() => signIn.mutate({ identifier: a.phone, password: a.password })}>
                {t(a.role === "poster" ? "demoPoster" : a.role === "helper" ? "demoHelper" : "demoAdmin")}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[12px] text-muted">{t("demoStaff", { phone: "01600000000", password: "staff1234" })}</p>
        </div>
      )}
    </AuthFrame>
  );
}

const roles: [Enum<"user_role">, string, Key, Key, string][] = [
  ["seeker", "seeker", "roleSeekerTitle", "roleSeekerBody", "max-md:bg-brand/12 max-md:text-brand-ink"],
  ["helper", "helper", "roleHelperTitle", "roleHelperBody", "max-md:bg-success/12 max-md:text-success"],
  ["both", "users", "roleBothTitle", "roleBothBody", "max-md:bg-info/12 max-md:text-info"],
];

export const SignUpPage = () => <Fresh><SignUpFlow /></Fresh>;
function SignUpFlow() {
  const { t, lang } = useT();
  const showError = useShowError();
  const reset = useSessionReset();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [data, setData] = useState<SignUp>({ name: "", phone: "", username: "", password: "", role: "both" });
  const [confirm, setConfirm] = useState("");
  const [tried, setTried] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const set = (key: keyof SignUp, value: string) => setData({ ...data, [key]: value });

  const errors = {
    name: data.name.trim().length >= 2 && data.name.trim().length <= 60 ? undefined : t("errorNameRequired"),
    phone: isValidPhone(data.phone) ? undefined : t("errorPhoneInvalid"),
    username: !data.username || isValidUsername(data.username) ? undefined : t("errorUsernameInvalid"),
    password: data.password.length >= passwordMin ? undefined : t("errorPasswordShort", { min: passwordMin }),
    confirm: confirm === data.password ? undefined : t("errorPasswordMismatch"),
  };
  const start = useMutation({ mutationFn: () => api.startSignUp(data), onSuccess: () => setStep(3), onError: showError });
  const finish = useMutation({
    mutationFn: async (code: string) => {
      await api.finishSignUp(data, code);
      // If this fails the account exists; the policy screen asks again.
      const state = await api.policyState();
      await api.acceptPolicies(state.latest, lang, "signup").catch(showError);
    },
    onSuccess: async () => {
      await reset();
      setStep(4);
    },
    onError: showError,
  });
  const steps: Key[] = ["signUpStepDetails", "signUpStepRole", "signUpStepVerify", "locationStep"];

  return (
    <AuthFrame title={t(step === 2 ? "roleTitle" : step === 3 ? "otpTitle" : step === 4 ? "locationStep" : "signUpTitle")} subtitle={t(step === 2 ? "roleSubtitle" : "signUpSubtitle")} onBack={() => (step === 4 ? router.replace("/") : step > 1 ? setStep(step === 3 ? 2 : 1) : router.push("/login"))}>
      <ol className="mb-6 flex gap-2">
        {steps.map((key, i) => (
          <li key={key} aria-current={step === i + 1 ? "step" : undefined} className="flex-1">
            <span className={`block h-1.5 rounded-full ${i < step ? "bg-brand" : "bg-line"}`} />
            <span className={`mt-1 block text-[11px] font-semibold ${i < step ? "" : "text-muted"}`}>{t(key)}</span>
          </li>
        ))}
      </ol>

      {step === 1 && (
        <form
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (!Object.values(errors).some(Boolean)) setStep(2);
          }}
        >
          <Field icon="user" label={t("nameLabel")} error={tried ? errors.name : undefined}>
            <Input autoComplete="name" value={data.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field icon="phone" label={t("phoneLabel")} error={tried ? errors.phone : undefined}>
            <Input inputMode="numeric" autoComplete="tel-national" maxLength={11} value={data.phone} onChange={(e) => set("phone", e.target.value.replace(/\D/g, ""))} placeholder={t("phoneHint")} />
          </Field>
          <Field icon="badge_check" label={t("usernameLabel")} hint={t("usernameHelper")} error={tried ? errors.username : undefined}>
            <Input autoComplete="username" maxLength={30} value={data.username} onChange={(e) => set("username", e.target.value.trim())} />
          </Field>
          <Field icon="lock" label={t("passwordLabel")} error={tried ? errors.password : undefined}>
            <PasswordInput autoComplete="new-password" value={data.password} onChange={(e) => set("password", e.target.value)} />
          </Field>
          <Field icon="lock" label={t("confirmPasswordLabel")} error={tried ? errors.confirm : undefined}>
            <PasswordInput autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </Field>
          <Button type="submit" className="w-full">{t("continueButton")}</Button>
          <p className="text-center text-muted">{t("haveAccount")} <Link href="/login" className="link">{t("signInInstead")}</Link></p>
        </form>
      )}

      {step === 2 && (
        <div className="space-y-3">
          {roles.map(([role, icon, title, body, tint]) => (
            <button key={role} type="button" aria-pressed={data.role === role} onClick={() => set("role", role)} className={`press flex w-full items-center gap-4 rounded-2xl border p-4 text-left max-md:gap-3 max-md:p-3 ${data.role === role ? "border-brand bg-brand-soft" : "border-line bg-surface"}`}>
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-surface text-2xl text-brand-ink ${tint}`}><Icon name={icon} /></span>
              <span className="flex-1"><span className="block font-semibold">{t(title)}</span><span className="block text-[13px] text-muted">{t(body)}</span></span>
              {data.role === role && <Icon name="check_circle" className="shrink-0 text-lg text-brand md:!hidden" />}
            </button>
          ))}
          <PolicyCheckbox checked={agreed} onChange={setAgreed} />
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setStep(1)}>{t("back")}</Button>
            <Button className="flex-1" busy={start.isPending} disabled={!agreed} onClick={() => start.mutate()}>{t("sendCodeButton")}</Button>
          </div>
        </div>
      )}

      {step === 4 && <LocationStep onDone={() => router.replace("/")} />}

      {step === 3 && (
        <>
          <OtpForm phone={data.phone} busy={finish.isPending} onSubmit={(code) => finish.mutate(code)} resend={() => api.resendCode(data.phone)} />
          <button type="button" className="link mt-4 w-full text-center" onClick={() => setStep(1)}>{t("back")}</button>
        </>
      )}
    </AuthFrame>
  );
}

export const ForgotPasswordPage = () => <Fresh><Forgot /></Fresh>;
function Forgot() {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const reset = useSessionReset();
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const start = useMutation({ mutationFn: () => api.startReset(phone), onSuccess: () => setSent(true), onError: showError });
  const finish = useMutation({
    mutationFn: (code: string) => api.finishReset(phone, code, password),
    onSuccess: async () => {
      await reset();
      toast(t("resetDone"));
      router.replace("/login");
    },
    onError: showError,
  });
  if (sent) {
    return (
      <AuthFrame title={t("resetTitle")} subtitle={t("resetSubtitle", { phone })} onBack={() => setSent(false)}>
        <OtpForm phone={phone} busy={finish.isPending} ready={password.length >= passwordMin} onSubmit={(code) => finish.mutate(code)} resend={() => api.startReset(phone)}>
          <Field icon="lock" label={t("newPasswordLabel")} hint={t("errorPasswordShort", { min: passwordMin })}>
            <PasswordInput autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
        </OtpForm>
      </AuthFrame>
    );
  }
  return (
    <AuthFrame title={t("forgotTitle")} subtitle={t("forgotSubtitle")} onBack={() => router.push("/login")}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (isValidPhone(phone)) start.mutate(); }}>
        <Field icon="phone" label={t("phoneLabel")} error={phone.length >= 11 && !isValidPhone(phone) ? t("errorPhoneInvalid") : undefined}>
          <Input inputMode="numeric" maxLength={11} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder={t("phoneHint")} />
        </Field>
        <Button type="submit" className="w-full" busy={start.isPending} disabled={!isValidPhone(phone)}>{t("sendCodeButton")}</Button>
        <p className="text-center"><Link href="/login" className="link">{t("signInInstead")}</Link></p>
      </form>
    </AuthFrame>
  );
}
