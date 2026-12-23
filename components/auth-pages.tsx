"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/app-provider";
import { Button, BrandMark, Icon } from "@/components/ui";
import { LottieIllustration } from "@/components/lottie-illustration";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { User } from "@/lib/domain";

function phoneForAuth(value: string) {
  const normalized = value.replace(/[\s()-]/g, "");
  if (normalized.startsWith("+")) return normalized;
  return `+88${normalized.startsWith("0") ? normalized : `0${normalized}`}`;
}

async function rememberSupabaseSession(setRemoteSession: ReturnType<typeof useApp>["setRemoteSession"], admin = false) {
  const supabase = createClient();
  if (!supabase) return;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  setRemoteSession(user, profile, admin);
}

export function AuthPage({ kind }: { kind: "login" | "signup" }) {
  const router = useRouter();
  const { store, signInDemo, signUpDemo, setRemoteSession } = useApp();
  const [phase, setPhase] = useState<"details" | "code">("details");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<User["role"]>("both");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const supabase = createClient();

  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!isSupabaseConfigured) {
      if (kind === "login") {
        const ok = signInDemo(phone || username, password);
        if (!ok) { setError("Try demo / demo1234 or helper / helper1234."); return; }
        router.push("/");
        return;
      }
      if (!name.trim() || !/^01[3-9]\d{8}$/.test(phone.replace(/\s/g, "")) || !username.trim()) {
        setError("Enter your name, a valid Bangladesh mobile number, and a username.");
        return;
      }
      setPhase("code");
      return;
    }
    if (!supabase) return;
    setBusy(true);
    try {
      const authPhone = phoneForAuth(phone);
      const { error: requestError } = await supabase.auth.signInWithOtp({
        phone: authPhone,
        options: kind === "signup" ? { data: { full_name: name.trim(), username: username.trim(), role } } : undefined,
      });
      if (requestError) throw requestError;
      setPhase("code");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send the verification code.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (supabase) {
        const { data, error: verifyError } = await supabase.auth.verifyOtp({ phone: phoneForAuth(phone), token: code, type: "sms" });
        if (verifyError) throw verifyError;
        if (data.user) {
          const { data: profile } = await supabase.from("profiles").select("*").eq("id", data.user.id).maybeSingle();
          setRemoteSession(data.user, profile);
        }
      } else {
        if (code !== "123456") { setError("Demo verification code is 123456."); setBusy(false); return; }
        if (kind === "signup") signUpDemo({ name, phone, username, role });
        else if (!signInDemo(phone, "demo1234")) { setError("No demo account matches this phone. Try 01700000000."); setBusy(false); return; }
      }
      router.push("/");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The code could not be verified.");
    } finally {
      setBusy(false);
    }
  }

  if (kind === "signup" && !store.settings.new_user_signup) return <div className="admin-login-wrap"><div className="admin-login-card"><BrandMark/><span className="admin-login-lock"><Icon name="info" size={23}/></span><div className="eyebrow">New accounts paused</div><h1>We’ll be back soon</h1><p>New account registration is temporarily unavailable. You can still sign in to your account.</p><Link className="button button--primary full-width" href="/login">Sign in <Icon name="arrow_right" size={16}/></Link></div></div>;

  return (
    <div className="auth-screen">
      <div className="auth-card rise-in">
        <div className="auth-card__brand"><BrandMark /></div>
        <div className="auth-card__copy">
          <div className="eyebrow">{kind === "login" ? "Welcome back" : "A little help goes a long way"}</div>
          <h1>{phase === "code" ? "Verify your number" : kind === "login" ? "Sign in to HelperBhai" : "Create your account"}</h1>
          <p>{phase === "code" ? `We sent a 6-digit code to ${phone}.` : kind === "login" ? "One account for posting a task or finding work nearby." : "Choose how you want to use HelperBhai. You can change it later."}</p>
        </div>
        {phase === "details" ? (
          <form onSubmit={sendCode} className="form-stack">
            {kind === "signup" && <label className="field"><span>Full name</span><input autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></label>}
            <label className="field"><span>Bangladesh mobile number</span><div className="phone-field"><span>+88</span><input autoComplete="tel-national" inputMode="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="017XXXXXXXX" /></div></label>
            {!isSupabaseConfigured && kind === "login" && <label className="field"><span>Password</span><input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Demo password" /></label>}
            {kind === "signup" && <>
              <label className="field"><span>Username</span><input required value={username} onChange={(event) => setUsername(event.target.value)} placeholder="e.g. farhana.r" /></label>
              <div className="field"><span>How will you use HelperBhai?</span><div className="role-options">
                {(["seeker", "helper", "both"] as const).map((item) => <button key={item} type="button" className={role === item ? "role-option selected" : "role-option"} onClick={() => setRole(item)}><Icon name={item === "seeker" ? "home" : item === "helper" ? "helper" : "hand_coins"} size={18} /><b>{item === "seeker" ? "I need help" : item === "helper" ? "I want to work" : "Both"}</b></button>)}
              </div></div>
            </>}
            {error && <div className="form-error" role="alert"><Icon name="alert_octagon" size={17} />{error}</div>}
            <Button type="submit" disabled={busy}>{busy ? "Please wait…" : isSupabaseConfigured ? "Send verification code" : kind === "login" ? "Sign in" : "Continue to verification"}<Icon name="arrow_right" size={17} /></Button>
            {!isSupabaseConfigured && kind === "login" && <button type="button" className="demo-fill" onClick={() => { setPhone("01700000000"); setPassword("demo1234"); }}>Use demo account <span>demo / demo1234</span></button>}
          </form>
        ) : (
          <form onSubmit={verifyCode} className="form-stack">
            <label className="field"><span>6-digit verification code</span><input className="otp-input" inputMode="numeric" maxLength={6} autoComplete="one-time-code" autoFocus required value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} placeholder="······" /></label>
            {!isSupabaseConfigured && <p className="demo-hint">Demo code: <b>123456</b></p>}
            {error && <div className="form-error" role="alert"><Icon name="alert_octagon" size={17} />{error}</div>}
            <Button type="submit" disabled={busy || code.length < 6}>{busy ? "Checking…" : "Verify and continue"}<Icon name="arrow_right" size={17} /></Button>
            <button type="button" className="text-button" onClick={() => setPhase("details")}>← Change number</button>
          </form>
        )}
        {phase === "details" && <div className="auth-switch">{kind === "login" ? <>New to HelperBhai? <Link href="/signup">Create an account</Link></> : <>Already have an account? <Link href="/login">Sign in</Link></>}</div>}
        <div className="auth-note"><Icon name="lock" size={14} />Your phone number stays private and protected.</div>
      </div>
      <div className="auth-art"><div className="auth-art__glow" /><div className="auth-art__lottie"><LottieIllustration name={kind === "login" ? "escrow" : "nearby"} loop /></div><div className="auth-art__caption"><span>Everyday help, closer to home</span><b>Good people. Helpful work. Safer payments.</b></div><div className="floating-note"><span className="floating-note__icon"><Icon name="check_circle" size={20} /></span><span><b>Escrow protected</b><small>Your money stays safe until the work is done.</small></span></div></div>
    </div>
  );
}

export function AdminLoginPage() {
  const router = useRouter();
  const { signInAdminDemo, setRemoteSession } = useApp();
  const supabase = createClient();
  const [email, setEmail] = useState("admin@helperbhai.com");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("admin1234");
  const [code, setCode] = useState("");
  const [phase, setPhase] = useState<"details" | "code">("details");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!isSupabaseConfigured) {
      if (!signInAdminDemo(email, password)) { setError("Use admin@helperbhai.com / admin1234 for the local preview."); return; }
      router.push("/admin");
      return;
    }
    if (!supabase) return;
    setBusy(true);
    const { error: requestError } = await supabase.auth.signInWithOtp({ phone: phoneForAuth(phone) });
    setBusy(false);
    if (requestError) setError(requestError.message);
    else setPhase("code");
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { data, error: verifyError } = await supabase.auth.verifyOtp({ phone: phoneForAuth(phone), token: code, type: "sms" });
    if (verifyError || !data.user) {
      setError(verifyError?.message ?? "Could not verify this account.");
      setBusy(false);
      return;
    }
    if (data.user.app_metadata?.role !== "admin") {
      await supabase.auth.signOut();
      setError("This account does not have admin access.");
      setBusy(false);
      return;
    }
    await rememberSupabaseSession(setRemoteSession, true);
    router.push("/admin");
    setBusy(false);
  }

  return <div className="admin-login-wrap"><div className="admin-login-card rise-in"><BrandMark /><span className="admin-login-lock"><Icon name="lock" size={23} /></span><div className="eyebrow">HelperBhai operations</div><h1>Admin sign in</h1><p>Manage the marketplace, review activity, and keep things running smoothly.</p>
    {phase === "details" ? <form className="form-stack" onSubmit={send}>{isSupabaseConfigured ? <label className="field"><span>Admin phone number</span><div className="phone-field"><span>+88</span><input required value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="017XXXXXXXX" /></div></label> : <><label className="field"><span>Email</span><input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label><label className="field"><span>Password</span><input type="password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label></>}{error && <div className="form-error">{error}</div>}<Button type="submit" disabled={busy}>{busy ? "Please wait…" : isSupabaseConfigured ? "Send admin code" : "Open admin console"}<Icon name="arrow_right" size={17} /></Button></form> : <form className="form-stack" onSubmit={verify}><label className="field"><span>Verification code</span><input className="otp-input" inputMode="numeric" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} placeholder="······" /></label>{error && <div className="form-error">{error}</div>}<Button disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Verify admin access"}</Button></form>}
    <Link href="/" className="admin-login-back">← Back to HelperBhai</Link></div><div className="admin-login-foot">Admin access is assigned through Supabase app metadata. The local credentials are for the demo preview only.</div></div>;
}

