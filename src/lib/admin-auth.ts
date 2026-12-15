import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
export function isAdminRequest(req: NextRequest) {
  const secret = process.env.ADMIN_SECRET || "";
  const value = req.cookies.get("kan_admin")?.value || "";
  return !!secret && value === createHash("sha256").update(secret).digest("hex");
}
