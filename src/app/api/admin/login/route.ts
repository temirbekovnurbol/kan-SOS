import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

const WINDOW_MS = 10 * 60_000;
const MAX_ATTEMPTS = 5;

function failure(message: string, status: number, retryAfterSeconds?: number) {
  const response = NextResponse.json({ error: message }, { status });
  if (retryAfterSeconds) response.headers.set("Retry-After", String(retryAfterSeconds));
  return response;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const suppliedSecret = typeof body?.secret === "string" ? body.secret : "";
    const expectedSecret = process.env.ADMIN_SECRET || "";

    if (!expectedSecret) {
      return failure("На сервере не настроен ADMIN_SECRET для Production.", 503);
    }
    if (!suppliedSecret) {
      return failure("Введите секрет модератора.", 400);
    }

    const address = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const key = `admin:${createHash("sha256").update(address).digest("hex")}`;

    let store: ReturnType<typeof db>;
    try {
      store = db();
    } catch {
      return failure("Серверная база данных не настроена. Проверьте SUPABASE_URL и серверный ключ в Vercel.", 503);
    }

    const { data: limit, error: readError } = await store
      .from("rate_limits")
      .select("count,window_start")
      .eq("key", key)
      .maybeSingle();

    if (readError) {
      return failure("Не удалось проверить ограничение входа. Проверьте таблицу rate_limits в Supabase.", 503);
    }

    const now = Date.now();
    const windowStart = limit?.window_start ? Date.parse(limit.window_start) : 0;
    const windowActive = Boolean(limit && Number.isFinite(windowStart) && now - windowStart < WINDOW_MS);
    if (limit && windowActive && limit.count >= MAX_ATTEMPTS) {
      const retryAfter = Math.max(1, Math.ceil((WINDOW_MS - (now - windowStart)) / 1000));
      return failure("Слишком много попыток входа. Подождите 10 минут и попробуйте снова.", 429, retryAfter);
    }

    const suppliedHash = createHash("sha256").update(suppliedSecret).digest();
    const expectedHash = createHash("sha256").update(expectedSecret).digest();
    if (!timingSafeEqual(suppliedHash, expectedHash)) {
      const nextCount = limit && windowActive ? limit.count + 1 : 1;
      const { error: writeError } = await store.from("rate_limits").upsert({
        key,
        count: nextCount,
        window_start: limit && windowActive ? limit.window_start : new Date(now).toISOString(),
      });
      if (writeError) {
        return failure("Не удалось сохранить попытку входа. Проверьте права сервисного ключа Supabase.", 503);
      }
      return failure("Секрет не подошёл. Проверьте значение ADMIN_SECRET в Production-переменных Vercel.", 401);
    }

    if (limit) {
      await store.from("rate_limits").update({ count: 0, window_start: new Date(now).toISOString() }).eq("key", key);
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set("kan_admin", expectedHash.toString("hex"), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 3600,
    });
    return response;
  } catch {
    return failure("Не удалось выполнить вход. Проверьте серверные настройки Supabase и Vercel.", 503);
  }
}
