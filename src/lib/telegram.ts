interface TelegramResult<T> {
  ok: boolean;
  result?: T;
  description?: string;
}

export async function telegramCall<T = unknown>(method: string, payload: Record<string, unknown>): Promise<T> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("telegram_not_configured");
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  const body = await response.json() as TelegramResult<T>;
  if (!response.ok || !body.ok) throw new Error(`telegram_${method}_failed`);
  return body.result as T;
}

export async function sendTelegramMessage(chatId: number, text: string, replyMarkup?: Record<string, unknown>) {
  return telegramCall("sendMessage", {
    chat_id: chatId,
    text,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}
