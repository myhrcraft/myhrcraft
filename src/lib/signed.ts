import { createHmac, timingSafeEqual } from "node:crypto";

function sign(value: string): string {
  return createHmac("sha256", process.env.APP_SECRET ?? "").update(value).digest("base64url");
}

export function signValue(value: string): string {
  return sign(value);
}

export function verifySignature(value: string, signature: string | null | undefined): boolean {
  if (!signature) return false;
  const expected = Buffer.from(sign(value));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
