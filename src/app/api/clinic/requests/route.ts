import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { getClinicSession } from "@/lib/clinic-auth";
import { requestSchema } from "@/lib/schemas";
import { sendTelegramMessage } from "@/lib/telegram";

const actionSchema = z.object({ id: z.string().uuid(), action: z.enum(["confirm", "reject"]) });

export async function GET() {
  const session = await getClinicSession();
  if (!session) return NextResponse.json({ error: "Требуется вход сотрудника клиники" }, { status: 401 });
  try {
    const { data, error } = await db().from("requests")
      .select("id,city,hospital,blood_group,rh,doses,comment,needed_until,status,created_at,verified_at")
      .eq("clinic_id", session.clinicId).eq("status", "pending_clinic_confirmation")
      .order("created_at", { ascending: true }).limit(100);
    if (error) throw error;
    const { data: staff, error: staffError } = await db().from("clinic_staff").select("can_confirm_requests").eq("id", session.staffId).single();
    if (staffError) throw staffError;
    return NextResponse.json({ requests: data ?? [], canConfirmRequests: staff.can_confirm_requests });
  } catch { return NextResponse.json({ error: "Не удалось загрузить запросы клиники" }, { status: 503 }); }
}

export async function POST(req: NextRequest) {
  const session = await getClinicSession();
  if (!session) return NextResponse.json({ error: "Требуется вход сотрудника клиники" }, { status: 401 });
  const input = await req.json().catch(() => null);
  if (input?.action === "confirm" || input?.action === "reject") {
    const parsed = actionSchema.safeParse(input);
    if (!parsed.success) return NextResponse.json({ error: "Проверьте запрос" }, { status: 400 });
    try {
      const s = db();
      const { data: staff, error: staffError } = await s.from("clinic_staff").select("can_confirm_requests").eq("id", session.staffId).single();
      if (staffError || !staff?.can_confirm_requests) return NextResponse.json({ error: "У вашей учётной записи нет права подтверждать запросы. Обратитесь к администратору проекта." }, { status: 403 });
      const now = new Date().toISOString();
      const { data: current, error } = await s.from("requests").select("id,requester_telegram_id,status").eq("id", parsed.data.id).eq("clinic_id", session.clinicId).eq("status", "pending_clinic_confirmation").gt("needed_until", now).maybeSingle();
      if (error) throw error;
      if (!current) return NextResponse.json({ error: "Запрос уже обработан или относится к другой клинике" }, { status: 409 });
      const confirmed = parsed.data.action === "confirm";
      const patch = confirmed
        ? { status: "pending_moderation", clinic_confirmed_at: now, clinic_confirmed_by: session.staffId }
        : { status: "rejected", clinic_rejected_at: now };
      const { data: updated, error: updateError } = await s.from("requests").update(patch).eq("id", current.id).eq("clinic_id", session.clinicId).eq("status", "pending_clinic_confirmation").gt("needed_until", now).select("id").maybeSingle();
      if (updateError) throw updateError;
      if (!updated) return NextResponse.json({ error: "Запрос уже изменился. Обновите список." }, { status: 409 });
      if (current.requester_telegram_id && process.env.TELEGRAM_BOT_TOKEN) {
        const text = confirmed
          ? "Клиника подтвердила ваш запрос. Он передан модератору проекта; публикация и уведомление доноров произойдут после его проверки."
          : "Клиника не смогла подтвердить запрос. Свяжитесь с клиникой напрямую и уточните необходимые сведения. Запрос не опубликован.";
        await sendTelegramMessage(current.requester_telegram_id, text).catch(() => undefined);
      }
      return NextResponse.json({ ok: true, status: confirmed ? "pending_moderation" : "rejected" });
    } catch { return NextResponse.json({ error: "Не удалось обработать запрос" }, { status: 503 }); }
  }

  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Проверьте заполнение формы" }, { status: 400 });
  try {
    const s = db();
    const { data: clinic, error: clinicError } = await s.from("clinics").select("id,city").eq("id", session.clinicId).eq("is_active", true).eq("is_demo", false).maybeSingle();
    if (clinicError) throw clinicError;
    if (!clinic || parsed.data.clinic_id !== clinic.id) return NextResponse.json({ error: "Клиника недоступна" }, { status: 403 });
    const now = new Date().toISOString();
    const { data, error } = await s.from("requests").insert({
      ...parsed.data, city: clinic.city, requester_type: "clinic", requester_telegram_id: session.telegramId,
      verified_at: now, clinic_confirmed_at: now, clinic_confirmed_by: session.staffId,
      status: "pending_moderation", manage_token: randomBytes(32).toString("base64url"),
    }).select("id").single();
    if (error) throw error;
    return NextResponse.json({ ok: true, id: data.id, status: "pending_moderation" }, { status: 201 });
  } catch { return NextResponse.json({ error: "Не удалось создать запрос. Проверьте подключение к базе." }, { status: 503 }); }
}
