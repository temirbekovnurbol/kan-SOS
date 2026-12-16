import { NextRequest, NextResponse } from "next/server";
import { createHmac, randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { BLOOD_GROUPS, CITIES } from "@/lib/constants";
import { hashClinicCode } from "@/lib/clinic-auth";
import { sendTelegramMessage, telegramCall } from "@/lib/telegram";

const telegramUser = z.object({ id: z.number().int().positive(), first_name: z.string().optional(), username: z.string().optional() });
const updateSchema = z.object({
  message: z.object({
    message_id: z.number().int().positive(), from: telegramUser.optional(), chat: z.object({ id: z.number(), type: z.string() }),
    text: z.string().optional(), contact: z.object({ phone_number: z.string(), user_id: z.number().optional() }).optional(),
  }).optional(),
  callback_query: z.object({
    id: z.string(), from: telegramUser, data: z.string().optional(),
    message: z.object({ message_id: z.number().int().positive(), chat: z.object({ id: z.number() }) }).optional(),
  }).optional(),
}).passthrough();

type Session = { stage: "phone" | "city" | "consent"; data: Record<string, unknown>; updated_at: string };
type RequestRow = { id: string; status: string; city: string; blood_group: string; rh: string; hospital: string; doses: number; needed_until: string; requester_telegram_id: number | null };
const callbackKeyboard = (rows: Array<Array<{ text: string; callback_data: string }>>) => ({ inline_keyboard: rows });
async function deleteTelegramMessage(chatId: number, messageId: number | undefined) {
  if (!messageId || !Number.isSafeInteger(messageId) || messageId <= 0) return;
  // Cleanup is best-effort: a missing/old message must never abort the flow.
  await telegramCall("deleteMessage", { chat_id: chatId, message_id: messageId }).catch(() => undefined);
}

function trackedMessageId(data: Record<string, unknown>, key: string): number | undefined {
  const value = data[key];
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : undefined;
}

async function clearRegistrationMessages(chatId: number, data: Record<string, unknown>) {
  await deleteTelegramMessage(chatId, trackedMessageId(data, "prompt_message_id"));
  await deleteTelegramMessage(chatId, trackedMessageId(data, "consent_message_id"));
}

async function clearSession(id: number) {
  const { error } = await db().from("telegram_sessions").delete().eq("telegram_id", id);
  if (error) throw error;
}

async function getSession(id: number): Promise<Session | null> {
  const { data, error } = await db().from("telegram_sessions").select("stage,data,updated_at").eq("telegram_id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  if (Date.now() - Date.parse(data.updated_at) > 15 * 60_000) { await clearSession(id); return null; }
  return data as Session;
}

async function setSession(id: number, stage: Session["stage"], data: Record<string, unknown>) {
  const { error } = await db().from("telegram_sessions").upsert({ telegram_id: id, stage, data, updated_at: new Date().toISOString() });
  if (error) throw error;
}

function cityButtons() {
  return CITIES.map(city => [{ text: city, callback_data: `city:${city}` }]);
}

async function startRegistration(chatId: number, userId: number) {
  const previousSession = await getSession(userId);
  if (previousSession) await clearRegistrationMessages(chatId, previousSession.data);
  await setSession(userId, "phone", {});
  const prompt = await sendTelegramMessage(chatId, "Для регистрации поделитесь своим номером кнопкой ниже. Номер используется для проверки аккаунта; в базе хранится только его криптографический отпечаток.", {
    keyboard: [[{ text: "Поделиться моим номером", request_contact: true }]], resize_keyboard: true, one_time_keyboard: true,
  }) as { message_id?: number };
  if (prompt.message_id) await setSession(userId, "phone", { prompt_message_id: prompt.message_id });
}

async function finishRegistration(chatId: number, userId: number, data: Record<string, unknown>) {
  const salt = process.env.PHONE_HASH_SALT;
  if (!salt || salt.length < 24) { await sendTelegramMessage(chatId, "Регистрация временно недоступна. Администратор ещё не настроил сервер."); return; }
  const phoneHash = String(data.phone_hash || ""), city = String(data.city || "");
  if (!phoneHash || !CITIES.includes(city as typeof CITIES[number])) { await sendTelegramMessage(chatId, "Шаг регистрации устарел. Начните заново командой /start donor."); await clearSession(userId); return; }
  const s = db();
  const { data: existing, error: findError } = await s.from("donors").select("id").eq("telegram_id", userId).maybeSingle();
  if (findError) throw findError;
  const donor = { phone_hash: phoneHash, city, notify: true, consent_at: new Date().toISOString() };
  const result = existing
    ? await s.from("donors").update(donor).eq("telegram_id", userId)
    : await s.from("donors").insert({ ...donor, telegram_id: userId, verification_status: "pending" });
  if (result.error) throw result.error;
  await clearSession(userId);
  await sendTelegramMessage(chatId, "Регистрация завершена. Вы согласились получать уведомления о совпадающих запросах. Группа крови пока не подтверждена, поэтому уведомления начнут приходить только после проверки сотрудником участвующей клиники.", { remove_keyboard: true });
  await sendTelegramMessage(chatId, "Когда будете в участвующей клинике, запросите одноразовый код и покажите его сотруднику после проверки группы крови и резуса.", callbackKeyboard([[{ text: "Получить код для клиники", callback_data: "donor:code" }], [{ text: "Проверить статус профиля", callback_data: "donor:status" }], [{ text: "Настройки уведомлений", callback_data: "donor:notifications" }]]));
}

async function issueClinicCode(chatId: number, userId: number) {
  const s = db();
  const { data: donor, error } = await s.from("donors").select("id,verification_status").eq("telegram_id", userId).eq("is_demo", false).maybeSingle();
  if (error) throw error;
  if (!donor) { await sendTelegramMessage(chatId, "Сначала зарегистрируйтесь: /start donor"); return; }
  if (donor.verification_status === "verified") { await sendTelegramMessage(chatId, "Ваш профиль уже подтверждён сотрудником клиники."); return; }
  const token = randomBytes(8).toString("hex").toUpperCase();
  const { error: deleteError } = await s.from("clinic_verification_codes").delete().eq("donor_id", donor.id).is("used_at", null);
  if (deleteError) throw deleteError;
  const { error: insertError } = await s.from("clinic_verification_codes").insert({ donor_id: donor.id, code_hash: hashClinicCode(token), expires_at: new Date(Date.now() + 30 * 60_000).toISOString() });
  if (insertError) throw insertError;
  await sendTelegramMessage(chatId, `Одноразовый код для сотрудника клиники: ${token}\nДействует 30 минут. Покажите его лично сотруднику после проверки группы крови и резуса. Не пересылайте код другим людям.`);
}

async function showDonorStatus(chatId: number, userId: number) {
  const {data:donor,error}=await db().from("donors").select("city,blood_group,rh,verification_status,notify").eq("telegram_id",userId).eq("is_demo",false).maybeSingle();
  if(error)throw error;
  if(!donor){await sendTelegramMessage(chatId,"Профиль донора ещё не создан. Нажмите «Стать донором», чтобы пройти регистрацию.",callbackKeyboard([[{text:"Стать донором",callback_data:"donor:register"}]]));return;}
  if(donor.verification_status==="verified"){
    await sendTelegramMessage(chatId,`Профиль подтверждён сотрудником клиники.\nГруппа: ${donor.blood_group} Rh${donor.rh}\nГород: ${donor.city}\nУведомления: ${donor.notify?"включены":"выключены"}.`,callbackKeyboard([[{text:donor.notify?"Выключить уведомления":"Включить уведомления",callback_data:donor.notify?"donor:notify_off":"donor:notify_on"}]]));return;
  }
  const status=donor.verification_status==="rejected"?"нужно повторно обратиться в клинику":"ожидает проверки в клинике";
  await sendTelegramMessage(chatId,`Регистрация завершена. Город: ${donor.city}.\nСтатус группы крови: ${status}. Пока группа и резус не подтверждены, уведомления о запросах не отправляются.`,callbackKeyboard([[{text:"Получить код для клиники",callback_data:"donor:code"}]]));
}

async function setDonorNotifications(chatId:number,userId:number,enabled:boolean){
  const {data,error}=await db().from("donors").update({notify:enabled}).eq("telegram_id",userId).eq("is_demo",false).select("id").maybeSingle();
  if(error)throw error;
  if(!data){await sendTelegramMessage(chatId,"Сначала зарегистрируйтесь как донор.",callbackKeyboard([[{text:"Стать донором",callback_data:"donor:register"}]]));return;}
  await sendTelegramMessage(chatId,enabled?"Уведомления включены. Вы будете получать только актуальные запросы с совпадающими городом, группой крови и резусом.":"Уведомления выключены. Вы сможете включить их снова командой /notifications.");
}

async function showNotificationSettings(chatId:number,userId:number){
  const {data:donor,error}=await db().from("donors").select("notify,verification_status").eq("telegram_id",userId).eq("is_demo",false).maybeSingle();
  if(error)throw error;
  if(!donor){await sendTelegramMessage(chatId,"Сначала зарегистрируйтесь как донор.",callbackKeyboard([[{text:"Стать донором",callback_data:"donor:register"}]]));return;}
  if(donor.verification_status!=="verified"){await sendTelegramMessage(chatId,"Настроить получение запросов можно после проверки группы крови и резуса в участвующей клинике.");return;}
  await sendTelegramMessage(chatId,`Уведомления сейчас ${donor.notify?"включены":"выключены"}.`,callbackKeyboard([[{text:donor.notify?"Выключить":"Включить",callback_data:donor.notify?"donor:notify_off":"donor:notify_on"}]]));
}

async function confirmRequest(chatId: number, userId: number, token: string) {
  if (!/^[A-Za-z0-9_-]{32,48}$/.test(token)) { await sendTelegramMessage(chatId, "Ссылка подтверждения недействительна."); return; }
  const now = new Date().toISOString();
  const { data, error } = await db().from("requests").update({ requester_telegram_id: userId, verified_at: now, verify_token: null, status: "pending_clinic_confirmation" })
    .eq("verify_token", token).eq("status", "pending_verification").is("verified_at", null).not("clinic_id", "is", null).gt("needed_until", now)
    .select("id").maybeSingle();
  if (error) throw error;
  if (!data) { await sendTelegramMessage(chatId, "Эта ссылка уже использована или срок запроса истёк. Создайте новый запрос на сайте, если помощь всё ещё нужна."); return; }
  await sendTelegramMessage(chatId, "Контакт подтверждён. Запрос отправлен выбранной клинике на проверку. После подтверждения клиникой он поступит модератору и появится на сайте только после публикации.");
}

async function beginResponse(chatId: number, userId: number, requestId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(requestId)) { await sendTelegramMessage(chatId, "Запрос не найден."); return; }
  const s = db();
  const { data: donor, error: donorError } = await s.from("donors").select("id,city,blood_group,rh,verification_status,is_demo").eq("telegram_id", userId).maybeSingle();
  if (donorError) throw donorError;
  if (!donor || donor.is_demo || donor.verification_status !== "verified") { await sendTelegramMessage(chatId, "Отклик доступен только зарегистрированным донорам с подтверждённой группой крови и резусом."); return; }
  const { data: request, error: requestError } = await s.from("requests").select("id,status,city,blood_group,rh,hospital,doses,needed_until,requester_telegram_id")
    .eq("id", requestId).eq("status", "active").gt("needed_until", new Date().toISOString()).maybeSingle();
  if (requestError) throw requestError;
  if (!request) { await sendTelegramMessage(chatId, "Этот запрос уже закрыт или больше неактуален."); return; }
  if (donor.city !== request.city || donor.blood_group !== request.blood_group || donor.rh !== request.rh) { await sendTelegramMessage(chatId, "Этот запрос предназначен донорам с совпадающей группой крови и резусом в том же городе."); return; }
  await sendTelegramMessage(chatId, `Запрос: ${request.blood_group} Rh${request.rh}, ${request.city}, ${request.hospital}. Нужно ${request.doses} доз до ${new Date(request.needed_until).toLocaleString("ru-RU")}.\n\nЕсли вы готовы связаться с автором, подтвердите отклик. Автор получит кнопку, чтобы открыть чат с вами.`, callbackKeyboard([[{ text: "Подтвердить отклик", callback_data: `respond:${request.id}` }]]));
}

async function recordResponse(chatId: number, userId: number, requestId: string, firstName?: string, username?: string) {
  const s = db();
  const { data: donor, error: donorError } = await s.from("donors").select("id,city,blood_group,rh,verification_status,is_demo").eq("telegram_id", userId).maybeSingle();
  if (donorError) throw donorError;
  const { data: request, error: requestError } = await s.from("requests").select("id,status,city,blood_group,rh,requester_telegram_id,needed_until")
    .eq("id", requestId).eq("status", "active").gt("needed_until", new Date().toISOString()).maybeSingle();
  if (requestError) throw requestError;
  if (!donor || donor.is_demo || donor.verification_status !== "verified" || !request || donor.city !== request.city || donor.blood_group !== request.blood_group || donor.rh !== request.rh) {
    await sendTelegramMessage(chatId, "Отклик не отправлен: проверьте подтверждение профиля и актуальность запроса."); return;
  }
  const { error } = await s.from("responses").insert({ request_id: request.id, donor_id: donor.id });
  if (error?.code === "23505") { await sendTelegramMessage(chatId, "Вы уже откликались на этот запрос."); return; }
  if (error) throw error;
  await sendTelegramMessage(chatId, "Отклик отправлен. Автор запроса получил сообщение и сможет открыть с вами чат.");
  if (request.requester_telegram_id && request.requester_telegram_id !== userId) {
    const displayName = (firstName || "Донор").slice(0, 60);
    const contactUrl = username ? `https://t.me/${username}` : `tg://user?id=${userId}`;
    await sendTelegramMessage(request.requester_telegram_id, `${displayName} готов(а) помочь с вашим запросом.`, { inline_keyboard: [[{ text: "Написать донору", url: contactUrl }]] });
  }
}

async function closeRequest(userId: number, chatId: number, reason: "found" | "not_needed", token: string) {
  const { data, error } = await db().from("requests").update({ status: "closed", closed_at: new Date().toISOString(), closed_reason: reason, manage_token: null })
    .eq("manage_token", token).eq("requester_telegram_id", userId).eq("status", "active").select("id").maybeSingle();
  if (error) throw error;
  await sendTelegramMessage(chatId, data ? "Запрос закрыт. Спасибо, что обновили его статус." : "Не удалось закрыть запрос: возможно, он уже закрыт или ссылка управления устарела.");
}

async function handleMessage(message: z.infer<typeof updateSchema>["message"] & {}) {
  if (!message || !message.from || message.chat.type !== "private") return;
  const { id: userId } = message.from, chatId = message.chat.id, text = (message.text || "").trim();
  if (text === "/myid" || text.startsWith("/myid@")) { await sendTelegramMessage(chatId, `Ваш Telegram ID: ${userId}. Передайте его администратору проекта для доступа к кабинету клиники.`); return; }
  if (text === "/status" || text.startsWith("/status@")) { await showDonorStatus(chatId,userId); return; }
  if (text === "/notifications" || text.startsWith("/notifications@")) { await showNotificationSettings(chatId,userId); return; }
  if (text === "/help" || text.startsWith("/help@")) { await sendTelegramMessage(chatId,"Команды бота:\n/start — открыть меню и зарегистрироваться\n/status — проверить профиль донора\n/notifications — включить или выключить уведомления\n/myid — показать Telegram ID для доступа сотрудника клиники\n/delete — удалить профиль донора"); return; }
  if (text === "/delete" || text.startsWith("/delete@")) {
    const { data } = await db().from("donors").select("id").eq("telegram_id", userId).maybeSingle();
    if (!data) { await sendTelegramMessage(chatId, "Профиль донора не найден."); return; }
    await sendTelegramMessage(chatId, "Удалить профиль донора и историю подтверждений безвозвратно?", callbackKeyboard([[{ text: "Да, удалить мои данные", callback_data: "donor:delete" }, { text: "Отмена", callback_data: "donor:cancel_delete" }]])); return;
  }
  if (text.startsWith("/start")) {
    const arg = text.split(/\s+/)[1] || "";
    if (arg === "donor") { await startRegistration(chatId, userId); return; }
    if (arg.startsWith("req_")) { await confirmRequest(chatId, userId, arg.slice(4)); return; }
    if (arg.startsWith("help_")) { await beginResponse(chatId, userId, arg.slice(5)); return; }
    if (arg.startsWith("close_found_")) { await closeRequest(userId, chatId, "found", arg.slice(12)); return; }
    if (arg.startsWith("close_other_")) { await closeRequest(userId, chatId, "not_needed", arg.slice(12)); return; }
    await sendTelegramMessage(chatId, "Кан-SOS помогает опубликовать запросы на донорскую помощь и связать их с подходящими донорами.", callbackKeyboard([[{ text: "Стать донором", callback_data: "donor:register" }], [{ text: "Проверить статус профиля", callback_data: "donor:status" }], [{ text: "Настройки уведомлений", callback_data: "donor:notifications" }], [{ text: "Мой Telegram ID для клиники", callback_data: "donor:myid" }]])); return;
  }
  if (message.contact) {
    const active = await getSession(userId);
    if (!active || active.stage !== "phone") { await sendTelegramMessage(chatId, "Сначала начните регистрацию командой /start donor."); return; }
    if (message.contact.user_id !== userId) { await sendTelegramMessage(chatId, "Поделитесь контактом именно своего Telegram-аккаунта."); return; }
    const salt = process.env.PHONE_HASH_SALT;
    if (!salt || salt.length < 24) { await sendTelegramMessage(chatId, "Регистрация временно недоступна. Администратор ещё не настроил сервер."); return; }
    const normalized = message.contact.phone_number.replace(/[\s()-]/g, "");
    if (!/^\+?\d{8,15}$/.test(normalized)) { await sendTelegramMessage(chatId, "Не получилось проверить номер. Попробуйте поделиться контактом ещё раз."); return; }
    const phoneHash = createHmac("sha256", salt).update(normalized).digest("hex");
    await setSession(userId, "city", { phone_hash: phoneHash });
    const keyboardRemoval = await sendTelegramMessage(chatId, "Выберите город:", { remove_keyboard: true }) as { message_id?: number };
    await sendTelegramMessage(chatId, "Город нужен, чтобы находить совпадающие запросы в вашем городе.", callbackKeyboard(cityButtons()));
    await deleteTelegramMessage(chatId, keyboardRemoval.message_id);
    await deleteTelegramMessage(chatId, trackedMessageId(active.data, "prompt_message_id"));
    await deleteTelegramMessage(chatId, message.message_id);
    return;
  }
  if (text) {
    const active = await getSession(userId);
    if (active) { await sendTelegramMessage(chatId, "Продолжите регистрацию кнопками. Если процесс устарел, начните заново: /start donor"); return; }
    await sendTelegramMessage(chatId, "Выберите действие в меню или начните регистрацию: /start donor", callbackKeyboard([[{ text: "Стать донором", callback_data: "donor:register" }], [{ text: "Мой Telegram ID", callback_data: "donor:myid" }]]));
  }
}

async function handleCallback(query: z.infer<typeof updateSchema>["callback_query"] & {}) {
  if (!query) return;
  const chatId = query.message?.chat.id;
  await telegramCall("answerCallbackQuery", { callback_query_id: query.id }).catch(() => undefined);
  if (!chatId) return;
  const { id: userId, first_name: firstName, username } = query.from, data = query.data || "";
  try {
  if (data === "donor:register") { await startRegistration(chatId, userId); return; }
  if (data === "donor:code") { await issueClinicCode(chatId, userId); return; }
  if (data === "donor:status") { await showDonorStatus(chatId,userId); return; }
  if (data === "donor:notifications") { await showNotificationSettings(chatId,userId); return; }
  if (data === "donor:notify_on") { await setDonorNotifications(chatId,userId,true); return; }
  if (data === "donor:notify_off") { await setDonorNotifications(chatId,userId,false); return; }
  if (data === "donor:myid") { await sendTelegramMessage(chatId, `Ваш Telegram ID: ${userId}.`); return; }
  if (data === "donor:cancel_delete") { await sendTelegramMessage(chatId, "Удаление отменено."); return; }
  if (data === "donor:delete") {
    const { error } = await db().from("donors").delete().eq("telegram_id", userId);
    if (error) throw error;
    await clearSession(userId); await sendTelegramMessage(chatId, "Данные донора и связанные подтверждения удалены."); return;
  }
  if (data.startsWith("city:")) {
    const city = data.slice(5);
    if (!CITIES.includes(city as typeof CITIES[number])) { await sendTelegramMessage(chatId, "Неизвестный город. Начните регистрацию заново."); return; }
    const active = await getSession(userId);
    if (!active || active.stage !== "city") { await sendTelegramMessage(chatId, "Шаг регистрации истёк. Начните заново: /start donor"); return; }
    await setSession(userId, "consent", { ...active.data, city });
    const consentPrompt = await sendTelegramMessage(chatId, "Согласие на регистрацию и уведомления:\n\nЯ согласен(на) хранить мой Telegram ID, город и криптографический отпечаток номера, а также получать через бота уведомления о запросах с совпадающими группой крови, резусом и городом. Я понимаю, что группа крови будет записана в профиль только после подтверждения сотрудником участвующей клиники. Платформа не даёт медицинских советов.", callbackKeyboard([[{ text: "Согласен(на)", callback_data: "reg:agree" }, { text: "Отмена", callback_data: "reg:cancel" }]])) as { message_id?: number };
    if (consentPrompt.message_id) await setSession(userId, "consent", { ...active.data, city, consent_message_id: consentPrompt.message_id });
    return;
  }
  if (data === "reg:cancel") {
    const active = await getSession(userId);
    if (active) await deleteTelegramMessage(chatId, trackedMessageId(active.data, "consent_message_id"));
    await clearSession(userId);
    await sendTelegramMessage(chatId, "Регистрация отменена."); return;
  }
  if (data === "reg:agree") {
    const active = await getSession(userId);
    if (!active || active.stage !== "consent") { await sendTelegramMessage(chatId, "Шаг регистрации истёк. Начните заново: /start donor"); return; }
    await deleteTelegramMessage(chatId, trackedMessageId(active.data, "consent_message_id"));
    await finishRegistration(chatId, userId, active.data); return;
  }
  if (data.startsWith("respond:")) { await recordResponse(chatId, userId, data.slice(8), firstName, username); return; }
  const closeMatch = data.match(/^close:(found|other):([A-Za-z0-9_-]{32,48})$/);
  if (closeMatch) { await closeRequest(userId, chatId, closeMatch[1] === "found" ? "found" : "not_needed", closeMatch[2]); return; }
  } finally {
    await deleteTelegramMessage(chatId, query.message?.message_id);
  }
}

export async function POST(req: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = updateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: true });
  try {
    if (parsed.data.message) await handleMessage(parsed.data.message);
    else if (parsed.data.callback_query) await handleCallback(parsed.data.callback_query);
    return NextResponse.json({ ok: true });
  } catch {
    console.error("telegram_webhook_processing_failed");
    return NextResponse.json({ error: "temporary_processing_failure" }, { status: 500 });
  }
}
