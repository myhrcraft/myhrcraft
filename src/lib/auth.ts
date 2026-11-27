import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";

const googleId = process.env.GOOGLE_CLIENT_ID;
const googleSecret = process.env.GOOGLE_CLIENT_SECRET;

const baseURL = process.env.BETTER_AUTH_URL;
const onLocalhost = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(baseURL ?? "");
// Browser tests sign in dozens of times from one address; they may switch the limits off, but only on localhost.
const rateLimitOff = onLocalhost && process.env.AUTH_RATE_LIMIT === "off";

// The apex domain and www both reach the site, so both may send sign-in requests.
function trustedOrigins(): string[] {
  const origins = new Set<string>();
  for (const value of [baseURL, process.env.NEXT_PUBLIC_SITE_URL]) {
    if (!value) continue;
    try {
      const url = new URL(value);
      origins.add(url.origin);
      const host = url.hostname.startsWith("www.") ? url.hostname.slice(4) : `www.${url.hostname}`;
      if (!onLocalhost) origins.add(`${url.protocol}//${host}`);
    } catch {
      // A malformed value is reported by the start-up check in src/lib/env.ts.
    }
  }
  return [...origins];
}

export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: trustedOrigins(),
  // Counted in Postgres, so the limits hold across every Vercel instance. Per IP address.
  rateLimit: {
    enabled: process.env.NODE_ENV === "production" && !rateLimitOff,
    storage: "database",
    window: 60,
    max: 120,
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-in/social": { window: 60, max: 10 },
      "/sign-up/email": { window: 600, max: 5 },
      "/request-password-reset": { window: 600, max: 5 },
      "/reset-password": { window: 600, max: 10 },
      "/change-password": { window: 600, max: 10 },
      "/change-email": { window: 600, max: 5 },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  advanced: {
    // On Vercel the platform sets x-real-ip itself; a visitor cannot forge it.
    ipAddress: process.env.VERCEL ? { ipAddressHeaders: ["x-real-ip", "x-forwarded-for"] } : undefined,
    useSecureCookies: !onLocalhost && baseURL?.startsWith("https://"),
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    // A password reset signs the person out everywhere, in case someone else had their password.
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Reset your MYHRCRAFT password",
        text: `Hello ${user.name},\n\nUse this link to set a new password:\n${url}\n\nIf you did not ask for this, you can ignore this email.`,
      });
    },
  },
  socialProviders:
    googleId && googleSecret ? { google: { clientId: googleId, clientSecret: googleSecret } } : undefined,
  user: {
    // input: false stops anyone from choosing their own role at sign-up.
    additionalFields: { role: { type: "string", input: false, defaultValue: "LEARNER" } },
  },
  plugins: [nextCookies()],
});

export const googleEnabled = Boolean(googleId && googleSecret);
