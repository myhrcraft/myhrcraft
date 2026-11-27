// Static checks that fail the build when a page, action or route forgets its access check.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "..");
const read = (file: string) => readFileSync(file, "utf8");

function walk(dir: string, match: (file: string) => boolean): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full, match) : match(full) ? [full] : [];
  });
}

/** Each exported server action with the text of its body. */
function actions(file: string) {
  const source = read(file);
  const starts = [...source.matchAll(/^export async function (\w+)\(/gm)];
  return starts.map((match, index) => ({
    name: match[1],
    body: source.slice(match.index, starts[index + 1]?.index ?? source.length),
  }));
}

describe("server actions", () => {
  it("every staff action starts with requirePermission", () => {
    const missing = actions(path.join(root, "actions/admin.ts")).filter(
      ({ body }) => !/^\s*(const \w+ = )?await requirePermission\(/m.test(body.split("\n").slice(1, 3).join("\n")),
    );
    expect(missing.map((action) => action.name)).toEqual([]);
  });

  it("every learner action checks who is signed in", () => {
    // Guest checkout needs this one without an account, so it is rate limited instead.
    const PUBLIC_ACTIONS: Record<string, RegExp> = { checkCouponAction: /isRateLimited\(/ };
    const files = ["actions/learning.ts", "actions/commerce.ts"].map((file) => path.join(root, file));
    const missing = files
      .flatMap(actions)
      .filter(({ name, body }) => (name in PUBLIC_ACTIONS ? !PUBLIC_ACTIONS[name].test(body) : !/getSessionUser\(|requireUser\(/.test(body)));
    expect(missing.map((action) => action.name)).toEqual([]);
  });

  it("every public form action is rate limited", () => {
    const missing = actions(path.join(root, "actions/public.ts")).filter(({ body }) => !/isRateLimited\(/.test(body));
    expect(missing.map((action) => action.name)).toEqual([]);
  });

  it("every action that takes arguments directly checks their types first", () => {
    // Form actions get strings. Direct arguments arrive as JSON, where an object would become a database filter.
    const files = ["actions/learning.ts", "actions/commerce.ts", "actions/public.ts", "actions/admin.ts"].map((file) => path.join(root, file));
    const unchecked = files
      .flatMap(actions)
      .filter(({ body }) => {
        const params = (body.match(/^export async function \w+\(([^)]*)\)/)?.[1] ?? "").trim();
        const direct = params !== "" && !/^(_prev: [^,]+, )?form: FormData$/.test(params);
        return direct && !/typeof \w+ !== "string"|Number\.isInteger\(/.test(body.split("\n").slice(1, 5).join("\n"));
      });
    expect(unchecked.map((action) => action.name)).toEqual([]);
  });

  it("no action file is left unchecked", () => {
    const known = ["admin.ts", "learning.ts", "commerce.ts", "public.ts"];
    expect(readdirSync(path.join(root, "actions")).filter((file) => file.endsWith(".ts")).sort()).toEqual(known.sort());
  });
});

describe("admin pages", () => {
  it("every admin page and layout calls requirePermission itself", () => {
    // Layout checks alone are not enough: pages render in parallel with layouts.
    const files = walk(path.join(root, "app/admin"), (file) => /(page|layout)\.tsx$/.test(file));
    const missing = files.filter((file) => !/await requirePermission\(/.test(read(file)));
    expect(missing.map((file) => path.relative(root, file))).toEqual([]);
  });
});

describe("learner pages", () => {
  it("every signed-in page and layout checks the session itself", () => {
    const files = walk(path.join(root, "app/[locale]/(app)"), (file) => /(page|layout)\.tsx$/.test(file));
    const missing = files.filter((file) => !/await (requireUser|requirePermission)\(/.test(read(file)));
    expect(missing.map((file) => path.relative(root, file))).toEqual([]);
  });

  it("the proxy keeps signed-out visitors away from every private area", () => {
    const proxy = read(path.join(root, "proxy.ts"));
    expect(proxy).toMatch(/getSessionCookie\(/);
    expect(proxy).toMatch(/dashboard\|learn\|exam/);
    expect(proxy).toMatch(/isAdmin\(pathname\)/);
    // Every folder under (app) must be one of the guarded areas.
    const areas = readdirSync(path.join(root, "app/[locale]/(app)")).filter((name) => statSync(path.join(root, "app/[locale]/(app)", name)).isDirectory());
    expect(areas.filter((area) => !["dashboard", "learn", "exam"].includes(area))).toEqual([]);
  });
});

describe("API routes", () => {
  // Routes that are public on purpose, and what protects them instead.
  const PUBLIC: Record<string, RegExp> = {
    "app/api/auth/[...all]/route.ts": /toNextJsHandler|auth\.handler/, // Better Auth's own endpoints
    "app/api/health/route.ts": /./, // returns only "ok"
    "app/api/track/route.ts": /isRateLimited\(/, // anonymous click counts, rate limited
    "app/api/payments/mock/route.ts": /mockAllowed\(/, // refuses to run outside localhost
    "app/api/payments/sslcommerz/[status]/route.ts": /validat/i, // checked with the gateway's validation API
    "app/api/cron/daily/route.ts": /CRON_SECRET/, // shared secret
    // Guests download invoices by transaction ID. Known weakness, fixed in Block 9: the ID has only 32 random bits.
    "app/api/invoices/[tran]/route.ts": /tranId: tran/,
  };

  it("every route either checks the signed-in user or is a listed public route", () => {
    const files = walk(path.join(root, "app/api"), (file) => file.endsWith("route.ts"));
    const problems = files
      .map((file) => path.relative(root, file).split(path.sep).join("/"))
      .filter((rel) => {
        const source = read(path.join(root, rel));
        if (rel in PUBLIC) return !PUBLIC[rel].test(source);
        return !/getSessionUser\(|requireUser\(|requirePermission\(/.test(source);
      });
    expect(problems).toEqual([]);
  });
});

describe("role checks", () => {
  it("compares roles only inside src/lib/rbac.ts", () => {
    // Access decisions go through the permission table. Lists of people for a dropdown are fine.
    const files = walk(root, (file) => /\.(ts|tsx)$/.test(file) && !file.includes(`${path.sep}generated${path.sep}`));
    const offenders = files
      .filter((file) => !file.endsWith(`${path.sep}rbac.ts`) && !file.endsWith(".test.ts"))
      .filter((file) => /\brole\s*(===|!==)\s*["'](ADMIN|MANAGER|TRAINER|CLIENT|LEARNER)["']/.test(read(file)));
    expect(offenders.map((file) => path.relative(root, file))).toEqual([]);
  });
});
