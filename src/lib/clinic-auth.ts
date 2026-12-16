import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/db";

const COOKIE = "clinic_session";
const MAX_LOGIN_AGE_SECONDS = 300;
interface TelegramLoginPayload {
  id: number;
  auth_date: number;
  hash: string;
  [key: string]: unknown;
}
export interface ClinicSession { staffId: string; clinicId: string; telegramId: number; expiresAt: number }

export function verifyTelegramLogin(data: TelegramLoginPayload): boolean {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !data.hash || !Number.isSafeInteger(data.id) || !Number.isSafeInteger(data.auth_date)) return false;
  const age = Math.floor(Date.now() / 1000) - data.auth_date;
  if (age < -30 || age > MAX_LOGIN_AGE_SECONDS) return false;
  const entries = Object.entries(data).filter(([key]) => key !== "hash");
  if(entries.some(([,value])=>typeof value!=="string"&&typeof value!=="number"))return false;
  const check = entries.sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${value}`).join("\n");
  const secret = createHash("sha256").update(token).digest();
  const expected = createHmac("sha256", secret).update(check).digest();
  let supplied: Buffer;
  try { supplied = Buffer.from(data.hash, "hex"); } catch { return false; }
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function sessionSecret() { return process.env.CLINIC_SESSION_SECRET || ""; }
export function signClinicSession(session: ClinicSession): string {
  const secret = sessionSecret();
  if (secret.length < 32) throw new Error("CLINIC_SESSION_SECRET must be at least 32 characters");
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function parseClinicSession(value: string | undefined): ClinicSession | null {
  if (!value || !sessionSecret()) return null;
  const [payload, signature, extra] = value.split(".");
  if (!payload || !signature || extra) return null;
  const expected = createHmac("sha256", sessionSecret()).update(payload).digest();
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as ClinicSession;
    if (!parsed.staffId || !parsed.clinicId || !Number.isSafeInteger(parsed.telegramId) || parsed.expiresAt < Date.now()) return null;
    return parsed;
  } catch { return null; }
}

export async function getClinicSession(): Promise<ClinicSession | null> {
  const jar = await cookies();
  const session = parseClinicSession(jar.get(COOKIE)?.value);
  if (!session) return null;
  try {
    const { data, error } = await db().from("clinic_staff").select("id,clinic_id,is_active,clinics!inner(is_active,is_demo)").eq("id", session.staffId).eq("clinic_id", session.clinicId).eq("telegram_id", session.telegramId).eq("is_active", true).eq("clinics.is_active", true).eq("clinics.is_demo", false).maybeSingle();
    return error || !data ? null : session;
  } catch { return null; }
}

export function clinicCookieName() { return COOKIE; }
export function hashClinicCode(code: string) {
  const secret = process.env.PHONE_HASH_SALT;
  if (!secret || secret.length < 24) throw new Error("PHONE_HASH_SALT must be configured");
  return createHmac("sha256", secret).update(code.toUpperCase()).digest("hex");
}
