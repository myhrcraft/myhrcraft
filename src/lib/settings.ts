import { db } from "@/lib/db";

export const SETTING_KEYS = {
  whatsapp: "WhatsApp number with country code, digits only (for example 8801XXXXXXXXX)",
  phone: "Public phone number",
  email: "Public email address",
  addressEn: "Office address (English)",
  addressBn: "Office address (Bangla)",
  sellerBin: "MYHRCRAFT BIN for invoices",
  challengePriceBdt: "30-Day HR Certification price in BDT",
  linkedin: "LinkedIn page URL",
  facebook: "Facebook page URL",
} as const;

export type SettingKey = keyof typeof SETTING_KEYS;
export type Settings = Partial<Record<SettingKey, string>>;

export async function getSettings(): Promise<Settings> {
  const rows = await db.siteSetting.findMany();
  return Object.fromEntries(rows.map((row) => [row.key, row.value])) as Settings;
}

export function challengePrice(settings: Settings): number {
  return Number(settings.challengePriceBdt ?? 0);
}
