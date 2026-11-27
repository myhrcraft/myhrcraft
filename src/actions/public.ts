"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getDict } from "@/lib/dict";
import { notifyTeam, sendEmail } from "@/lib/email";
import { formatDate, isLocale, type Locale } from "@/lib/i18n";
import { isRateLimited } from "@/lib/rate-limit";
import { signValue } from "@/lib/signed";
import { HEALTH_CHECK, healthCheckResult } from "@/content/health-check";
import type { LeadKind } from "@/generated/prisma/client";

export interface LeadState {
  ok?: boolean;
  error?: string;
  errors?: Record<string, string>;
  link?: string;
  linkLabel?: string;
}

const PHONE = /^[+\d][\d\s-]{6,19}$/;

function localeOf(form: FormData): Locale {
  const value = String(form.get("locale") ?? "en");
  return isLocale(value) ? value : "en";
}

const leadKinds = ["HR_CHECK", "PROPOSAL", "CONTACT", "SME_PLAN", "IN_HOUSE", "TEMPLATE", "HEALTH_CHECK"] as const;

const leadSchema = z.object({
  kind: z.enum(leadKinds),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().optional().default(""),
  email: z.string().trim().optional().default(""),
  company: z.string().trim().max(160).optional().default(""),
  companySize: z.string().trim().max(60).optional().default(""),
  message: z.string().trim().max(2000).optional().default(""),
  source: z.string().trim().max(120).optional().default(""),
});

export async function submitLeadAction(_prev: LeadState, form: FormData): Promise<LeadState> {
  const locale = localeOf(form);
  const dict = getDict(locale).form;

  // Bots fill the hidden field. Pretend it worked so they do not adapt.
  if (form.get("website")) return { ok: true };
  if (await isRateLimited("lead")) return { error: dict.tooMany };

  const parsed = leadSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return { errors: { name: dict.required } };
  }
  const input = parsed.data;
  const errors: Record<string, string> = {};
  if (input.kind === "TEMPLATE") {
    if (!z.email().safeParse(input.email).success) errors.email = dict.invalidEmail;
  } else {
    if (!PHONE.test(input.phone)) errors.phone = dict.invalidPhone;
    if (input.email && !z.email().safeParse(input.email).success) errors.email = dict.invalidEmail;
  }
  if (Object.keys(errors).length) return { errors };

  const slotId = String(form.get("slotId") ?? "");
  const planSlug = String(form.get("plan") ?? "");
  const templateSlug = String(form.get("template") ?? "");
  const batchSlug = String(form.get("batch") ?? "");

  try {
    const lead = await db.lead.create({
      data: {
        kind: input.kind as LeadKind,
        status: slotId ? "CALL_BOOKED" : "NEW",
        name: input.name,
        phone: input.phone || null,
        email: input.email || null,
        company: input.company || null,
        companySize: input.companySize || null,
        message: input.message || null,
        source: input.source || null,
        locale,
        meta: { plan: planSlug || undefined, template: templateSlug || undefined, batch: batchSlug || undefined },
      },
    });

    let slotText = "";
    if (slotId) {
      // The conditional update means two people cannot take the same slot.
      const taken = await db.callSlot.updateMany({
        where: { id: slotId, leadId: null, startsAt: { gt: new Date() } },
        data: { leadId: lead.id },
      });
      if (taken.count === 0) {
        await db.lead.update({ where: { id: lead.id }, data: { status: "NEW" } });
        return {
          error:
            locale === "bn"
              ? "এই সময়টি এইমাত্র বুক হয়ে গেছে। অন্য একটি সময় বেছে নিন।"
              : "That time was just taken. Please choose another one.",
        };
      }
      // The page is cached, so take this time off it for the next visitor straight away.
      revalidatePath("/[locale]/(site)/book", "page");
      const slot = await db.callSlot.findUniqueOrThrow({ where: { id: slotId } });
      slotText = formatDate(locale, slot.startsAt, true);
    }

    await notifyTeam(
      `New lead: ${input.kind}${slotText ? ` (call ${slotText})` : ""}`,
      `${input.name}\n${input.phone}\n${input.email}\n${input.company} ${input.companySize}\n${input.message}\nSource: ${input.source}`,
    );

    if (input.email && slotText) {
      await sendEmail({
        to: input.email,
        subject: locale === "bn" ? "আপনার ফ্রি HR চেক নিশ্চিত হয়েছে" : "Your free HR check is booked",
        text:
          locale === "bn"
            ? `${input.name}, আপনার ৩০ মিনিটের HR চেক ${slotText} সময়ে নির্ধারিত হয়েছে। আমরা আপনাকে ফোন করব।`
            : `${input.name}, your 30-minute HR check is booked for ${slotText} (Bangladesh time). We will call you on ${input.phone}.`,
      });
    }

    if (input.kind === "TEMPLATE" && templateSlug) {
      return {
        ok: true,
        link: `/${locale}/templates/${templateSlug}/view?sig=${signValue(`template:${templateSlug}`)}`,
        linkLabel: locale === "bn" ? "টেমপ্লেট খুলুন" : "Open the template",
      };
    }
    return { ok: true };
  } catch (error) {
    console.error("[lead] failed", error);
    return { error: dict.failed };
  }
}

export async function subscribeAction(_prev: { ok: boolean; error?: string }, form: FormData) {
  const locale = localeOf(form);
  const dict = getDict(locale).form;
  if (form.get("website")) return { ok: true };
  if (await isRateLimited("subscribe")) return { ok: false, error: dict.tooMany };
  const email = z.email().safeParse(String(form.get("email") ?? "").trim());
  if (!email.success) return { ok: false, error: dict.invalidEmail };
  await db.subscriber.upsert({
    where: { email: email.data },
    create: { email: email.data, locale, source: String(form.get("source") ?? "") || null },
    update: { unsubscribedAt: null },
  });
  return { ok: true };
}

export interface HealthCheckState {
  ok?: boolean;
  error?: string;
  score?: number;
  band?: "strong" | "gaps" | "risk";
}

/** The 2-minute HR health check: scores on the server, saves a lead and emails the report. */
export async function submitHealthCheckAction(_prev: HealthCheckState, form: FormData): Promise<HealthCheckState> {
  const locale = localeOf(form);
  const dict = getDict(locale).form;
  if (form.get("website")) return { ok: true, score: 0, band: "risk" };
  if (await isRateLimited("health")) return { error: dict.tooMany };

  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  const company = String(form.get("company") ?? "").trim();
  if (name.length < 2) return { error: `${dict.name}: ${dict.required}` };
  if (!z.email().safeParse(email).success) return { error: dict.invalidEmail };

  const answers = HEALTH_CHECK.questions.map((_, index) => form.get(`q${index}`));
  if (answers.some((answer) => answer === null)) {
    return { error: locale === "bn" ? "সবগুলো প্রশ্নের উত্তর দিন।" : "Please answer all ten questions." };
  }
  const result = healthCheckResult(answers.map(String));

  await db.lead.create({
    data: {
      kind: "HEALTH_CHECK",
      name,
      email,
      phone: phone || null,
      company: company || null,
      locale,
      source: "health_check",
      meta: { score: result.score, band: result.band, weakAreas: result.weakAreas.map((area) => area.en) },
    },
  });

  const copy = HEALTH_CHECK.bands[result.band];
  const lines =
    locale === "bn"
      ? [`${name}, আপনার HR হেলথ স্কোর: ১০০-এর মধ্যে ${result.score}`, "", copy.bn, "", "যে জায়গায় নজর দেওয়া দরকার:", ...result.weakAreas.map((area) => `- ${area.bn}`)]
      : [`${name}, your HR health score is ${result.score} out of 100.`, "", copy.en, "", "Where to look first:", ...result.weakAreas.map((area) => `- ${area.en}`)];
  await sendEmail({
    to: email,
    subject: locale === "bn" ? "আপনার HR হেলথ রিপোর্ট" : "Your HR health check report",
    text: lines.join("\n"),
  });
  await notifyTeam(`Health check: ${result.score}/100`, `${name} (${email}, ${company}) scored ${result.score}.`);

  return { ok: true, score: result.score, band: result.band };
}
