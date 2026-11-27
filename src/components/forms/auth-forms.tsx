"use client";

import { Eye, EyeSlash, GoogleLogo } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import type { Locale } from "@/lib/i18n";
import { isStaffRole } from "@/lib/rbac";

const COPY = {
  en: {
    signInTitle: "Sign in",
    signUpTitle: "Create your free account",
    name: "Full name",
    email: "Email address",
    password: "Password",
    passwordHint: "At least 8 characters.",
    show: "Show password",
    hide: "Hide password",
    signIn: "Sign in",
    signUp: "Create my account",
    working: "Please wait",
    forgot: "Forgot your password?",
    noAccount: "New to MYHRCRAFT?",
    createOne: "Create a free account",
    haveAccount: "Already have an account?",
    signInLink: "Sign in",
    google: "Continue with Google",
    or: "or",
    badLogin: "That email and password do not match.",
    exists: "An account already exists with this email. Try signing in.",
    generic: "Something went wrong. Please try again.",
    tooMany: "Too many attempts. Please wait a minute and try again.",
    resetTitle: "Reset your password",
    resetBody: "Enter your email and we will send you a link to set a new password.",
    resetSend: "Send reset link",
    resetSent: "If that email has an account, the reset link is on its way.",
    newPassword: "New password",
    setPassword: "Set new password",
    resetDone: "Your password has been changed. You can sign in now.",
    badToken: "This reset link has expired. Please ask for a new one.",
    terms: "By creating an account you agree to our",
    termsLink: "terms of service",
    and: "and",
    privacyLink: "privacy policy",
  },
  bn: {
    signInTitle: "সাইন ইন",
    signUpTitle: "ফ্রি অ্যাকাউন্ট খুলুন",
    name: "পূর্ণ নাম",
    email: "ইমেইল ঠিকানা",
    password: "পাসওয়ার্ড",
    passwordHint: "কমপক্ষে ৮ অক্ষর।",
    show: "পাসওয়ার্ড দেখান",
    hide: "পাসওয়ার্ড লুকান",
    signIn: "সাইন ইন করুন",
    signUp: "অ্যাকাউন্ট খুলুন",
    working: "অপেক্ষা করুন",
    forgot: "পাসওয়ার্ড ভুলে গেছেন?",
    noAccount: "MYHRCRAFT-এ নতুন?",
    createOne: "ফ্রি অ্যাকাউন্ট খুলুন",
    haveAccount: "আগে থেকেই অ্যাকাউন্ট আছে?",
    signInLink: "সাইন ইন করুন",
    google: "Google দিয়ে চালিয়ে যান",
    or: "অথবা",
    badLogin: "ইমেইল ও পাসওয়ার্ড মিলছে না।",
    exists: "এই ইমেইলে আগে থেকেই অ্যাকাউন্ট আছে। সাইন ইন করে দেখুন।",
    generic: "একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।",
    tooMany: "অনেকবার চেষ্টা করা হয়েছে। এক মিনিট পর আবার চেষ্টা করুন।",
    resetTitle: "পাসওয়ার্ড রিসেট করুন",
    resetBody: "আপনার ইমেইল দিন, নতুন পাসওয়ার্ড দেওয়ার লিংক পাঠানো হবে।",
    resetSend: "রিসেট লিংক পাঠান",
    resetSent: "এই ইমেইলে অ্যাকাউন্ট থাকলে রিসেট লিংক পাঠানো হচ্ছে।",
    newPassword: "নতুন পাসওয়ার্ড",
    setPassword: "নতুন পাসওয়ার্ড দিন",
    resetDone: "পাসওয়ার্ড বদলানো হয়েছে। এখন সাইন ইন করতে পারেন।",
    badToken: "এই রিসেট লিংকের মেয়াদ শেষ। নতুন লিংকের অনুরোধ করুন।",
    terms: "অ্যাকাউন্ট খোলার মাধ্যমে আপনি আমাদের",
    termsLink: "ব্যবহারের শর্তাবলি",
    and: "ও",
    privacyLink: "প্রাইভেসি পলিসিতে সম্মত হচ্ছেন",
  },
};

function PasswordField({ locale, id, label, autoComplete, hint }: { locale: Locale; id: string; label: string; autoComplete: string; hint?: string }) {
  const c = COPY[locale];
  const [visible, setVisible] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        <input id={id} name="password" type={visible ? "text" : "password"} className="input pe-12" autoComplete={autoComplete} required minLength={8} aria-describedby={hint ? `${id}-hint` : undefined} />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-pressed={visible}
          aria-label={visible ? c.hide : c.show}
          className="absolute inset-y-0 end-0 flex w-12 cursor-pointer items-center justify-center text-muted hover:text-ink"
        >
          {visible ? <EyeSlash size={20} /> : <Eye size={20} />}
        </button>
      </div>
      {hint && <p id={`${id}-hint`} className="hint">{hint}</p>}
    </div>
  );
}

function GoogleButton({ locale, next }: { locale: Locale; next: string }) {
  const c = COPY[locale];
  return (
    <>
      <button type="button" className="btn btn-secondary w-full" onClick={() => authClient.signIn.social({ provider: "google", callbackURL: next })}>
        <GoogleLogo size={20} aria-hidden /> {c.google}
      </button>
      <p className="my-4 text-center text-sm text-muted">{c.or}</p>
    </>
  );
}

/** `staffHome` applies when nobody asked for a particular page: staff then start in the admin portal. */
export function SignInForm({ locale, next, staffHome, google }: { locale: Locale; next: string; staffHome?: string; google: boolean }) {
  const c = COPY[locale];
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const { data, error: failure } = await authClient.signIn.email({ email: String(form.get("email")), password: String(form.get("password")) });
    if (failure) {
      setError(failure.status === 429 ? c.tooMany : failure.status === 401 ? c.badLogin : c.generic);
      setPending(false);
      return;
    }
    const role = (data?.user as { role?: string } | undefined)?.role;
    router.replace(staffHome && isStaffRole(role) ? staffHome : next);
    router.refresh();
  }

  return (
    <div>
      {google && <GoogleButton locale={locale} next={next} />}
      <form onSubmit={submit} className="grid gap-4">
        <div className="field">
          <label htmlFor="email" className="label">{c.email}</label>
          <input id="email" name="email" type="email" className="input" autoComplete="username" spellCheck={false} required />
        </div>
        <PasswordField locale={locale} id="password" label={c.password} autoComplete="current-password" />
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? c.working : c.signIn}</button>
      </form>
      <p className="mt-4 text-sm"><Link className="link" href={`/${locale}/forgot-password`}>{c.forgot}</Link></p>
      <p className="mt-2 text-sm text-muted">
        {c.noAccount} <Link className="link" href={`/${locale}/sign-up?next=${encodeURIComponent(next)}`}>{c.createOne}</Link>
      </p>
    </div>
  );
}

export function SignUpForm({ locale, next, google }: { locale: Locale; next: string; google: boolean }) {
  const c = COPY[locale];
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const { error: failure } = await authClient.signUp.email({
      name: String(form.get("name")),
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    if (failure) {
      setError(failure.status === 429 ? c.tooMany : failure.status === 422 || failure.code === "USER_ALREADY_EXISTS" ? c.exists : c.generic);
      setPending(false);
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <div>
      {google && <GoogleButton locale={locale} next={next} />}
      <form onSubmit={submit} className="grid gap-4">
        <div className="field">
          <label htmlFor="name" className="label">{c.name}</label>
          <input id="name" name="name" className="input" autoComplete="name" required maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="email" className="label">{c.email}</label>
          <input id="email" name="email" type="email" className="input" autoComplete="username" spellCheck={false} required />
        </div>
        <PasswordField locale={locale} id="password" label={c.password} autoComplete="new-password" hint={c.passwordHint} />
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={pending} data-cta="signup_submit">{pending ? c.working : c.signUp}</button>
        <p className="text-sm text-muted">
          {c.terms} <Link className="link" href={`/${locale}/terms`}>{c.termsLink}</Link> {c.and} <Link className="link" href={`/${locale}/privacy`}>{c.privacyLink}</Link>.
        </p>
      </form>
      <p className="mt-4 text-sm text-muted">
        {c.haveAccount} <Link className="link" href={`/${locale}/sign-in?next=${encodeURIComponent(next)}`}>{c.signInLink}</Link>
      </p>
    </div>
  );
}

export function ForgotPasswordForm({ locale }: { locale: Locale }) {
  const c = COPY[locale];
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const form = new FormData(event.currentTarget);
    await authClient.requestPasswordReset({ email: String(form.get("email")), redirectTo: `/${locale}/reset-password` });
    setSent(true);
    setPending(false);
  }

  if (sent) return <p role="status" className="card p-5">{c.resetSent}</p>;
  return (
    <form onSubmit={submit} className="card grid gap-4 p-5 md:p-7">
      <p className="text-muted">{c.resetBody}</p>
      <div className="field">
        <label htmlFor="email" className="label">{c.email}</label>
        <input id="email" name="email" type="email" className="input" autoComplete="username" spellCheck={false} required />
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? c.working : c.resetSend}</button>
    </form>
  );
}

export function ResetPasswordForm({ locale, token }: { locale: Locale; token: string }) {
  const c = COPY[locale];
  const [state, setState] = useState<"idle" | "done" | "bad">(token ? "idle" : "bad");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const form = new FormData(event.currentTarget);
    const { error } = await authClient.resetPassword({ newPassword: String(form.get("password")), token });
    setState(error ? "bad" : "done");
    setPending(false);
  }

  if (state === "done") {
    return <p role="status" className="card p-5">{c.resetDone} <Link className="link" href={`/${locale}/sign-in`}>{c.signInLink}</Link></p>;
  }
  if (state === "bad") {
    return <p role="alert" className="card p-5">{c.badToken} <Link className="link" href={`/${locale}/forgot-password`}>{c.resetSend}</Link></p>;
  }
  return (
    <form onSubmit={submit} className="card grid gap-4 p-5 md:p-7">
      <PasswordField locale={locale} id="password" label={c.newPassword} autoComplete="new-password" hint={c.passwordHint} />
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? c.working : c.setPassword}</button>
    </form>
  );
}
