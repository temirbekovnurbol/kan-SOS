import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authenticatedUser } from "@/lib/user-auth";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await authenticatedUser(req);
  if (!user || !user.email_confirmed_at) {
    return NextResponse.json({ error: "Войдите в аккаунт и подтвердите email, чтобы откликнуться." }, { status: 401 });
  }

  const { id } = await params;
  try {
    const client = db();
    const { data: request, error: requestError } = await client.from("requests")
      .select("id,status,needed_until,is_demo,requester_user_id,requester_phone")
      .eq("id", id).maybeSingle();
    if (requestError) throw requestError;
    if (!request || request.is_demo || request.status !== "active" || Date.parse(request.needed_until) <= Date.now()) {
      return NextResponse.json({ error: "Этот запрос уже недоступен." }, { status: 404 });
    }
    if (request.requester_user_id === user.id) {
      return NextResponse.json({ error: "Нельзя откликнуться на собственный запрос." }, { status: 409 });
    }
    if (!request.requester_phone) {
      return NextResponse.json({ error: "Заказчик не оставил номер для связи." }, { status: 409 });
    }

    const { error: profileError } = await client.from("user_profiles")
      .upsert({ user_id: user.id, role: "donor" }, { onConflict: "user_id" });
    if (profileError) throw profileError;

    const { data: existing, error: existingError } = await client.from("responses")
      .select("id").eq("request_id", id).eq("donor_user_id", user.id).maybeSingle();
    if (existingError) throw existingError;

    if (!existing) {
      const { error: insertError } = await client.from("responses")
        .insert({ request_id: id, donor_user_id: user.id });
      if (insertError && insertError.code !== "23505") throw insertError;
    }

    const { data: updatedRequest, error: countError } = await client.from("requests")
      .select("responses_count").eq("id", id).single();
    if (countError) throw countError;

    return NextResponse.json({
      ok: true,
      alreadyResponded: Boolean(existing),
      contactPhone: request.requester_phone,
      responseCount: updatedRequest.responses_count,
    });
  } catch {
    return NextResponse.json({ error: "Не удалось сохранить отклик. Попробуйте ещё раз." }, { status: 503 });
  }
}
