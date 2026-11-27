/**
 * Start-up check for a production server. Errors stop the server, because running with them would be
 * unsafe (for example a guessable session secret). Warnings are logged and the site still starts.
 * Called from src/instrumentation.ts; the rules are unit tested in env.test.ts.
 */
export type EnvProblem = { level: "error" | "warning"; message: string };

type Env = Record<string, string | undefined>;

const LOCAL_URL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/;

function weakSecret(value: string | undefined): boolean {
  return !value || value.length < 32 || /change-me/i.test(value);
}

export function productionProblems(env: Env): EnvProblem[] {
  const problems: EnvProblem[] = [];
  const error = (message: string) => problems.push({ level: "error", message });
  const warning = (message: string) => problems.push({ level: "warning", message });

  const authUrl = env.BETTER_AUTH_URL ?? "";
  const siteUrl = env.NEXT_PUBLIC_SITE_URL ?? "";
  const local = LOCAL_URL.test(authUrl) && LOCAL_URL.test(siteUrl);
  // On this computer a weak value is only a warning, so a production build can still be tested locally.
  const serious = local ? warning : error;

  if (!env.DATABASE_URL) error("DATABASE_URL is not set.");
  else if (env.VERCEL && /@(localhost|127\.0\.0\.1)[:/]/.test(env.DATABASE_URL)) {
    error("DATABASE_URL points at localhost, which does not exist on Vercel. Use the Supabase transaction pooler.");
  }

  if (weakSecret(env.BETTER_AUTH_SECRET)) serious("BETTER_AUTH_SECRET must be a random value of at least 32 characters.");
  if (weakSecret(env.APP_SECRET)) serious("APP_SECRET must be a random value of at least 32 characters.");
  if (env.APP_SECRET && env.APP_SECRET === env.BETTER_AUTH_SECRET) serious("APP_SECRET must differ from BETTER_AUTH_SECRET.");
  if (!env.CRON_SECRET || env.CRON_SECRET.length < 16) warning("CRON_SECRET is missing or short, so the daily job will refuse every call.");

  for (const [name, value] of [["BETTER_AUTH_URL", authUrl], ["NEXT_PUBLIC_SITE_URL", siteUrl]] as const) {
    if (!value) error(`${name} is not set.`);
    else if (!LOCAL_URL.test(value) && !value.startsWith("https://")) error(`${name} must start with https://.`);
  }
  if (authUrl && siteUrl && authUrl.replace(/\/$/, "") !== siteUrl.replace(/\/$/, "")) {
    warning("BETTER_AUTH_URL and NEXT_PUBLIC_SITE_URL differ; sign-in cookies are set for BETTER_AUTH_URL only.");
  }

  if (!local && env.AUTH_RATE_LIMIT === "off") warning("AUTH_RATE_LIMIT=off is ignored outside localhost.");
  if (env.SEED_DEMO === "true" && !local) warning("SEED_DEMO is true. Never seed demo logins into the live database.");

  const supabaseStorage = Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
  if (env.VERCEL && !supabaseStorage && !env.S3_BUCKET) {
    warning("No file storage: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, or uploads will be refused.");
  }
  if (Object.keys(env).some((name) => name.startsWith("NEXT_PUBLIC_") && /SERVICE_ROLE|SECRET|PASSWORD/i.test(name))) {
    error("A secret is named NEXT_PUBLIC_…, which would publish it to every browser. Rename it.");
  }

  if (env.PAYMENT_PROVIDER !== "sslcommerz" && !local) {
    warning("PAYMENT_PROVIDER is not sslcommerz, so paid checkout shows an error. Free items still work.");
  }
  if (env.PAYMENT_PROVIDER === "sslcommerz" && (!env.SSLCOMMERZ_STORE_ID || !env.SSLCOMMERZ_STORE_PASSWORD)) {
    error("PAYMENT_PROVIDER is sslcommerz but the store ID or password is missing.");
  }
  if (!env.SMTP_HOST && !local) warning("SMTP_HOST is not set, so password-reset and receipt emails are only logged.");

  return problems;
}
