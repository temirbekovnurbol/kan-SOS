import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { isAdminRequest } from "@/lib/admin-auth";
import { bloodLabel, botUrl } from "@/lib/constants";
import { sendTelegramMessage } from "@/lib/telegram";
import { expireStaleRequests } from "@/lib/queries";

export const maxDuration = 60;

const actionSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(["publish", "hide", "close", "restore"]),
});

async function notifyDonors(request: {
  id: string; city: string; blood_group: string; rh: string; hospital: string; doses: number; needed_until: string; requester_telegram_id: number | null;
}) {
  if (!process.env.TELEGRAM_BOT_TOKEN || !botUrl()) return { sent: 0, failed: 0, skipped: true };
  const client = db();
  let offset = 0, sent = 0, failed = 0;
  const pageSize = 100;
  while (true) {
    let query = client.from("donors").select("id,telegram_id").eq("city", request.city)
      .eq("blood_group", request.blood_group).eq("rh", request.rh)
      .eq("verification_status", "verified").eq("notify", true).eq("is_demo", false)
      .gt("telegram_id", 0)
      .range(offset, offset + pageSize - 1);
    if (request.requester_telegram_id) query = query.neq("telegram_id", request.requester_telegram_id);
    const { data: recipients, error } = await query;
    if (error) { failed++; break; }
    if (!recipients?.length) break;
    for (let start = 0; start < recipients.length; start += 15) {
      const batch = recipients.slice(start, start + 15);
      const outcomes = await Promise.allSettled(batch.map(donor => sendTelegramMessage(donor.telegram_id,
        `Новый запрос: ${bloodLabel(request.blood_group, request.rh)}\n${request.city}, ${request.hospital}\nНужно ${request.doses} доз до ${new Date(request.needed_until).toLocaleString("ru-RU")}\n\nЕсли готовы помочь, откройте запрос и подтвердите отклик.`,
        { inline_keyboard: [[{ text: "Посмотреть и откликнуться", url: botUrl(`help_${request.id}`) }]] },
      )));
      const succeeded = batch.filter((_, index) => outcomes[index].status === "fulfilled");
      sent += succeeded.length;
      failed += batch.length - succeeded.length;
      if (succeeded.length) {
        const { error: updateError } = await client.from("donors").update({ last_notified_at: new Date().toISOString() }).in("id", succeeded.map(x => x.id));
        if (updateError) failed++;
      }
    }
    offset += recipients.length;
    if (recipients.length < pageSize) break;
  }
  return { sent, failed, skipped: false };
}

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    await expireStaleRequests();
    const { data, error } = await db().from("requests")
      .select("id,city,blood_group,rh,hospital,doses,needed_until,status,verified_at,clinic_confirmed_at,clinic_id,requester_type,report_count,created_at,is_demo,clinics(name)")
      .in("status", ["pending_verification", "pending_clinic_confirmation", "pending_moderation", "active", "hidden", "rejected", "expired"]).order("created_at", { ascending: false }).limit(100);
    if (error) throw error;
    return NextResponse.json({ requests: data });
  } catch { return NextResponse.json({ error: "Не удалось загрузить запросы" }, { status: 503 }); }
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = actionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Проверьте действие и запрос" }, { status: 400 });
  const { id, action } = parsed.data;
  try {
    await expireStaleRequests();
    const client = db();
    const { data: current, error: findError } = await client.from("requests")
      .select("id,status,verified_at,clinic_confirmed_at,clinic_id,requester_type,verify_token,manage_token,requester_telegram_id,city,blood_group,rh,hospital,doses,needed_until,is_demo")
      .eq("id", id).maybeSingle();
    if (findError) throw findError;
    if (!current) return NextResponse.json({ error: "Запрос не найден" }, { status: 404 });

    let nextStatus: string, patch: Record<string, unknown> = {};
    if (action === "publish") {
      if (current.is_demo) return NextResponse.json({ error: "Демо-запрос нельзя публиковать" }, { status: 409 });
      if (current.status !== "pending_moderation" || !current.verified_at || (current.clinic_id && !current.clinic_confirmed_at)) {
        return NextResponse.json({ error: "Запрос должен пройти проверку контакта и модерацию" }, { status: 409 });
      }
      if (Date.parse(current.needed_until) <= Date.now()) return NextResponse.json({ error: "Срок этого запроса уже истёк" }, { status: 409 });
      if (current.clinic_id) {
        const { data: clinic, error: clinicError } = await client.from("clinics").select("id").eq("id", current.clinic_id).eq("is_active", true).eq("is_demo", false).maybeSingle();
        if (clinicError) throw clinicError;
        if (!clinic) return NextResponse.json({ error: "Подтверждающая клиника отключена или помечена как демо" }, { status: 409 });
      }
      nextStatus = "active";
    } else if (action === "hide") {
      if (Date.parse(current.needed_until) <= Date.now()) return NextResponse.json({ error: "Срок запроса истёк, скрытие недоступно" }, { status: 409 });
      if (!["active", "pending_verification", "pending_clinic_confirmation", "pending_moderation"].includes(current.status)) return NextResponse.json({ error: "Скрыть можно только активный или ожидающий запрос" }, { status: 409 });
      nextStatus = "hidden";
    } else if (action === "close") {
      if (current.status !== "active") return NextResponse.json({ error: "Закрыть можно только активный запрос" }, { status: 409 });
      nextStatus = "closed"; patch = { closed_at: new Date().toISOString(), closed_reason: "other" };
    } else {
      if (current.status !== "hidden") return NextResponse.json({ error: "Восстановить можно только скрытый запрос" }, { status: 409 });
      if (Date.parse(current.needed_until) <= Date.now()) return NextResponse.json({ error: "Срок запроса истёк, восстановление недоступно" }, { status: 409 });
      nextStatus = current.clinic_id && current.clinic_confirmed_at ? "pending_moderation" : current.clinic_id && current.verified_at ? "pending_clinic_confirmation" : current.verified_at ? "pending_moderation" : "pending_verification";
      if (nextStatus === "pending_moderation" && current.clinic_id) {
        const { data: clinic, error: clinicError } = await client.from("clinics").select("id").eq("id", current.clinic_id).eq("is_active", true).eq("is_demo", false).maybeSingle();
        if (clinicError) throw clinicError;
        if (!clinic) return NextResponse.json({ error: "Подтверждающая клиника отключена или помечена как демо" }, { status: 409 });
      }
    }

    const { data: updated, error: updateError } = await client.from("requests").update({ status: nextStatus, ...patch })
      .eq("id", id).eq("status", current.status).select("id").maybeSingle();
    if (updateError) throw updateError;
    if (!updated) return NextResponse.json({ error: "Запрос уже изменился. Обновите список." }, { status: 409 });

    let delivery: { sent: number; failed: number; skipped: boolean } | undefined;
    if (action === "publish") {
      if (current.requester_telegram_id && current.manage_token && process.env.TELEGRAM_BOT_TOKEN) {
        await sendTelegramMessage(current.requester_telegram_id,
          `Ваш запрос опубликован: ${bloodLabel(current.blood_group, current.rh)}, ${current.city}.\nКогда донор откликнется, вы получите сообщение здесь. Вы можете закрыть запрос, когда помощь больше не нужна.`,
          { inline_keyboard: [[
            { text: "Кровь найдена", callback_data: `close:found:${current.manage_token}` },
            { text: "Запрос больше не нужен", callback_data: `close:other:${current.manage_token}` },
          ]] },
        ).catch(() => undefined);
      }
      delivery = await notifyDonors(current);
    }
    return NextResponse.json({ ok: true, status: nextStatus, notifications: delivery });
  } catch { return NextResponse.json({ error: "Не удалось изменить запрос" }, { status: 503 }); }
}
