"use client";

import { LockKey } from "@phosphor-icons/react";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { checkCouponAction, createOrderAction, type CheckoutState } from "@/actions/commerce";
import { TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { formatBdt, type Locale } from "@/lib/i18n";
import type { ItemType } from "@/generated/prisma/client";

const COPY = {
  en: {
    yours: "Your details",
    name: "Full name",
    email: "Email address",
    phone: "Phone number",
    company: "Company name",
    bin: "Company BIN, for your invoice",
    optional: "optional",
    summary: "Order summary",
    subtotal: "Price",
    discount: "Discount",
    total: "Total",
    coupon: "Coupon code",
    apply: "Apply",
    couponBad: "That coupon code is not valid.",
    pay: (amount: string) => `Pay ${amount}`,
    free: "Confirm my free enrolment",
    redirecting: "Taking you to payment",
    secure: "Pay securely with bKash, Nagad, cards or net banking through SSLCommerz. We never see your card or wallet details.",
    agree: "By paying you agree to our",
    terms: "terms",
    refund: "refund policy",
    test: "Test mode: no real money moves. This notice never appears on the live site.",
  },
  bn: {
    yours: "আপনার তথ্য",
    name: "পূর্ণ নাম",
    email: "ইমেইল ঠিকানা",
    phone: "ফোন নম্বর",
    company: "প্রতিষ্ঠানের নাম",
    bin: "প্রতিষ্ঠানের BIN, ইনভয়েসের জন্য",
    optional: "ঐচ্ছিক",
    summary: "অর্ডারের সারসংক্ষেপ",
    subtotal: "মূল্য",
    discount: "ছাড়",
    total: "মোট",
    coupon: "কুপন কোড",
    apply: "প্রয়োগ করুন",
    couponBad: "এই কুপন কোডটি সঠিক নয়।",
    pay: (amount: string) => `${amount} পরিশোধ করুন`,
    free: "ফ্রি ভর্তি নিশ্চিত করুন",
    redirecting: "পেমেন্ট পেজে নেওয়া হচ্ছে",
    secure: "SSLCommerz-এর মাধ্যমে bKash, Nagad, কার্ড বা নেট ব্যাংকিংয়ে নিরাপদে পরিশোধ করুন। আপনার কার্ড বা ওয়ালেটের তথ্য আমরা দেখি না।",
    agree: "পরিশোধের মাধ্যমে আপনি আমাদের",
    terms: "শর্তাবলি",
    refund: "রিফান্ড পলিসিতে সম্মত হচ্ছেন",
    test: "টেস্ট মোড: কোনো আসল টাকা লেনদেন হবে না। লাইভ সাইটে এই নোটিশ দেখা যায় না।",
  },
};

export function CheckoutForm({ locale, item, defaults, testMode }: {
  locale: Locale;
  item: { type: ItemType; id: string; sessionId?: string; title: string; price: number };
  defaults: { name: string; email: string; phone: string; company: string };
  testMode: boolean;
}) {
  const c = COPY[locale];
  const [state, action] = useActionState<CheckoutState, FormData>(createOrderAction, {});
  const [coupon, setCoupon] = useState("");
  const [applied, setApplied] = useState<{ discount: number; amount: number } | null>(null);
  const [couponError, setCouponError] = useState(false);
  const [checking, start] = useTransition();
  const amount = applied?.amount ?? item.price;

  function applyCoupon() {
    if (!coupon.trim()) return;
    start(async () => {
      const result = await checkCouponAction(coupon, item.type, item.price);
      setApplied(result);
      setCouponError(!result);
    });
  }

  return (
    <form action={action} className="grid max-w-5xl gap-8 md:grid-cols-[1.3fr_1fr]">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="type" value={item.type} />
      <input type="hidden" name="id" value={item.id} />
      {item.sessionId && <input type="hidden" name="sessionId" value={item.sessionId} />}
      {applied && <input type="hidden" name="coupon" value={coupon} />}

      <fieldset className="grid content-start gap-4">
        <legend className="mb-3 text-xl">{c.yours}</legend>
        <TextField name="name" label={c.name} autoComplete="name" required defaultValue={defaults.name} maxLength={120} />
        <TextField name="email" type="email" label={c.email} autoComplete="email" spellCheck={false} required defaultValue={defaults.email} />
        <TextField name="phone" type="tel" label={c.phone} autoComplete="tel" required defaultValue={defaults.phone} maxLength={20} />
        <TextField name="company" label={c.company} autoComplete="organization" optionalLabel={c.optional} defaultValue={defaults.company} maxLength={160} />
        <TextField name="bin" label={c.bin} autoComplete="off" optionalLabel={c.optional} maxLength={40} />
      </fieldset>

      <div>
        <div className="tile h-auto md:sticky md:top-16">
          <h2 className="text-xl">{c.summary}</h2>
          <p className="mt-3 font-medium">{item.title}</p>
          <dl className="mt-4 space-y-1.5 text-[0.9375rem]">
            <div className="flex justify-between"><dt className="text-muted">{c.subtotal}</dt><dd>{formatBdt(locale, item.price)}</dd></div>
            {applied && applied.discount > 0 && (
              <div className="flex justify-between text-accent"><dt>{c.discount}</dt><dd>-{formatBdt(locale, applied.discount)}</dd></div>
            )}
            <div className="flex justify-between border-t border-line pt-2 text-xl"><dt>{c.total}</dt><dd>{formatBdt(locale, amount)}</dd></div>
          </dl>

          <div className="field mt-4">
            <label htmlFor="coupon-code" className="label">{c.coupon} <span className="font-normal text-muted">({c.optional})</span></label>
            <div className="flex gap-2">
              <input
                id="coupon-code"
                value={coupon}
                onChange={(event) => { setCoupon(event.target.value.toUpperCase()); setApplied(null); setCouponError(false); }}
                className="input min-w-0 flex-1 uppercase"
                autoComplete="off"
                spellCheck={false}
              />
              <button type="button" className="btn btn-secondary" onClick={applyCoupon} disabled={checking}>{c.apply}</button>
            </div>
            {couponError && <p className="error" role="alert">{c.couponBad}</p>}
          </div>

          {state.error && <p className="error mt-4" role="alert">{state.error}</p>}
          <SubmitButton pending={c.redirecting} className="btn btn-primary mt-5 w-full">
            <LockKey size={18} aria-hidden /> {amount === 0 ? c.free : c.pay(formatBdt(locale, amount))}
          </SubmitButton>
          <p className="mt-3 text-sm text-muted">{c.secure}</p>
          <p className="mt-2 text-sm text-muted">
            {c.agree} <Link className="link" href={`/${locale}/terms`}>{c.terms}</Link>, <Link className="link" href={`/${locale}/refund`}>{c.refund}</Link>.
          </p>
          {testMode && <p className="tag tag-warn mt-3 h-auto py-1.5">{c.test}</p>}
        </div>
      </div>
    </form>
  );
}
