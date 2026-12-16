import { createHash, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export function isAdminCookie(value?: string) {
  const secret = process.env.ADMIN_SECRET || "";
  if (!secret || !value) return false;
  const expected = createHash("sha256").update(secret).digest();
  const actual = Buffer.from(value, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function isAdminRequest(req: NextRequest) {
  return isAdminCookie(req.cookies.get("kan_admin")?.value);
}