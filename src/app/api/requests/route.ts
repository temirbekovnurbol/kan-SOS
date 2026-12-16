import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { requestSchema } from "@/lib/schemas";
import { db } from "@/lib/db";
import { expireStaleRequests } from "@/lib/queries";
import { authenticatedUser } from "@/lib/user-auth";

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  try {
    await expireStaleRequests();
    const s = db();
    const requestedLimit = Number(p.get("limit") ?? 50);
    const limit = Number.isFinite(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 100) : 50;
    let q = s.from("requests")
      .select("id,blood_group,rh,city,hospital,doses,comment,needed_until,status,created_at,responses_count,is_demo")
      .eq("status", "active").eq("is_demo", false)
      .gt("needed_until", new Date().toISOString())
      .order(p.get("order") === "urgent" ? "needed_until" : "created_at", { ascending: p.get("order") === "urgent" })
      .limit(limit);
    for (const k of ["city", "blood_group", "rh"] as const) {
      const v = p.get(k);
      if (v) q = q.eq(k, v);
    }
    const { data, error } = await q;
    if (error) throw error;
    return NextResponse.json({ requests: data });
  } catch {
    return NextResponse.json({ error: "Сервис запросов временно недоступен" }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const user = await authenticatedUser(req);
  if (!user || !user.email_confirmed_at) return NextResponse.json({ error: "Войдите и подтвердите email перед созданием запроса" }, { status: 401 });
  const parsed = requestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Проверьте заполнение формы" }, { status: 400 });
  try {
    const s = db();
    const { data: clinic, error: clinicError } = await s.from("clinics")
      .select("id,city").eq("id", parsed.data.clinic_id).eq("city", parsed.data.city)
      .eq("is_active", true).eq("is_demo", false).maybeSingle();
    if (clinicError) throw clinicError;
    if (!clinic) return NextResponse.json({ error: "Выберите участвующую клинику в указанном городе" }, { status: 400 });

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const key = createHash("sha256").update(`${process.env.PHONE_HASH_SALT || "local"}:${ip}`).digest("hex");
    const now = Date.now();
    const { data: lim } = await s.from("rate_limits").select("count,window_start").eq("key", key).maybeSingle();
    if (lim && now - Date.parse(lim.window_start) < 86400000 && lim.count >= 3) {
      return NextResponse.json({ error: "Лимит запросов исчерпан. Попробуйте позже." }, { status: 429 });
    }
    if (lim && now - Date.parse(lim.window_start) < 86400000) {
      await s.from("rate_limits").update({ count: lim.count + 1 }).eq("key", key);
    } else {
      await s.from("rate_limits").upsert({ key, count: 1, window_start: new Date().toISOString() });
    }

    const token = randomBytes(32).toString("base64url");
    const { data:profile, error:profileError } = await s.from("user_profiles").select("role,phone").eq("user_id",user.id).maybeSingle();
    if(profileError)throw profileError;
    if(!profile)return NextResponse.json({error:"Сначала завершите профиль"},{status:409});
    const { error } = await s.from("requests").insert({
      ...parsed.data, requester_type: "representative", requester_user_id:user.id,
      requester_phone:profile.phone, verified_at:user.email_confirmed_at,
      status: "pending_clinic_confirmation", manage_token: randomBytes(32).toString("base64url"), is_demo: false,
    });
    if (error) throw error;
    return NextResponse.json({ ok:true, status:"pending_clinic_confirmation" }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Не удалось сохранить запрос. Проверьте подключение к базе." }, { status: 503 });
  }
}
