import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CheckoutForm } from "@/components/forms/checkout-form";
import { resolveCheckoutItem } from "@/lib/checkout";
import { resolveLocale, tr } from "@/lib/i18n";
import { paymentProvider } from "@/lib/payments";
import { getSessionUser } from "@/lib/session";
import type { ItemType } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

const TYPES: ItemType[] = ["COURSE", "BATCH", "EXAM", "CHALLENGE"];

export default async function CheckoutPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ type?: string; id?: string; session?: string }>;
}) {
  const locale = await resolveLocale(params);
  const { type, id, session } = await searchParams;
  const itemType = TYPES.find((value) => value === type);
  if (!itemType || !id) notFound();

  const user = await getSessionUser();
  // Guests can only buy classroom seats. Online products need an account to be delivered to.
  if (!user && itemType !== "BATCH") {
    const next = `/${locale}/checkout?type=${itemType}&id=${id}${session ? `&session=${session}` : ""}`;
    redirect(`/${locale}/sign-up?next=${encodeURIComponent(next)}`);
  }

  const item = await resolveCheckoutItem(itemType, id, session);
  if (!item) notFound();

  return (
    <div className="wrap section">
      <h1 className="section-title">{locale === "bn" ? "পেমেন্ট সম্পন্ন করুন" : "Complete your payment"}</h1>
      <div className="mt-8">
        <CheckoutForm
          locale={locale}
          item={{ type: itemType, id, sessionId: session, title: tr(locale, item.title, item.titleBn), price: item.price }}
          defaults={{ name: user?.name ?? "", email: user?.email ?? "", phone: user?.phone ?? "", company: user?.company ?? "" }}
          testMode={paymentProvider() === "mock"}
        />
      </div>
    </div>
  );
}
