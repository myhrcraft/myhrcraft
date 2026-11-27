"use client";

import { useActionState } from "react";
import { updateProfileAction, type ProfileState } from "@/actions/learning";
import { TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import type { Locale } from "@/lib/i18n";

const COPY = {
  en: {
    name: "Full name",
    email: "Email address",
    certificateName: "Name on your certificates",
    certificateHint: "In English letters, exactly as it should be printed.",
    phone: "Phone number",
    company: "Company",
    handle: "Profile address",
    handleHint: "Lowercase letters, numbers and hyphens. Your public profile lives at /u/your-address.",
    optional: "optional",
    privacy: "Privacy",
    leaderboard: "Show my name on the public leaderboard",
    leaderboardHint: "When this is off, you still rank, but under an anonymous label.",
    publicProfile: "Make my profile public",
    publicHint: "Shows your badges, rank and certificates to anyone with the link, so you can share it on LinkedIn.",
    save: "Save changes",
    saved: "Saved.",
  },
  bn: {
    name: "পূর্ণ নাম",
    email: "ইমেইল ঠিকানা",
    certificateName: "সনদে আপনার নাম",
    certificateHint: "ইংরেজি অক্ষরে, ঠিক যেভাবে ছাপা হবে।",
    phone: "ফোন নম্বর",
    company: "প্রতিষ্ঠান",
    handle: "প্রোফাইল ঠিকানা",
    handleHint: "ইংরেজি ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন। আপনার পাবলিক প্রোফাইল থাকবে /u/আপনার-ঠিকানা-তে।",
    optional: "ঐচ্ছিক",
    privacy: "গোপনীয়তা",
    leaderboard: "পাবলিক লিডারবোর্ডে আমার নাম দেখান",
    leaderboardHint: "বন্ধ থাকলেও র‍্যাংক থাকবে, তবে নামহীন লেবেলে।",
    publicProfile: "আমার প্রোফাইল পাবলিক করুন",
    publicHint: "লিংক যাঁদের কাছে আছে তাঁরা আপনার ব্যাজ, র‍্যাংক ও সনদ দেখতে পাবেন, যাতে LinkedIn-এ শেয়ার করতে পারেন।",
    save: "পরিবর্তন সংরক্ষণ করুন",
    saved: "সংরক্ষিত হয়েছে।",
  },
};

interface ProfileUser {
  name: string;
  email: string;
  certificateName: string;
  phone: string;
  company: string;
  handle: string;
  leaderboardOptIn: boolean;
  isPublicProfile: boolean;
}

export function ProfileForm({ locale, user }: { locale: Locale; user: ProfileUser }) {
  const c = COPY[locale];
  const [state, action] = useActionState<ProfileState, FormData>(updateProfileAction, {});
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="locale" value={locale} />
      <TextField name="name" label={c.name} autoComplete="name" required defaultValue={user.name} maxLength={120} />
      <TextField name="email" label={c.email} defaultValue={user.email} disabled />
      <TextField name="certificateName" label={c.certificateName} hint={c.certificateHint} defaultValue={user.certificateName} maxLength={80} autoComplete="off" />
      <TextField name="phone" type="tel" label={c.phone} autoComplete="tel" optionalLabel={c.optional} defaultValue={user.phone} maxLength={20} />
      <TextField name="company" label={c.company} autoComplete="organization" optionalLabel={c.optional} defaultValue={user.company} maxLength={160} />
      <TextField name="handle" label={c.handle} hint={c.handleHint} optionalLabel={c.optional} defaultValue={user.handle} maxLength={30} autoCapitalize="off" spellCheck={false} autoComplete="off" />
      <fieldset className="card grid gap-3 p-4">
        <legend className="px-1 font-semibold">{c.privacy}</legend>
        <label className="flex cursor-pointer gap-3">
          <input type="checkbox" name="leaderboardOptIn" defaultChecked={user.leaderboardOptIn} className="mt-1" />
          <span><span className="font-medium">{c.leaderboard}</span><span className="hint block">{c.leaderboardHint}</span></span>
        </label>
        <label className="flex cursor-pointer gap-3">
          <input type="checkbox" name="isPublicProfile" defaultChecked={user.isPublicProfile} className="mt-1" />
          <span><span className="font-medium">{c.publicProfile}</span><span className="hint block">{c.publicHint}</span></span>
        </label>
      </fieldset>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      {state.ok && <p role="status" className="font-medium text-accent">{c.saved}</p>}
      <SubmitButton className="btn btn-primary justify-self-start">{c.save}</SubmitButton>
    </form>
  );
}
