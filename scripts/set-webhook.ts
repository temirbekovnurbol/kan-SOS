import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
const configuredUsername = process.env.TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, "");

if (!token || !secret || !siteUrl || !configuredUsername) {
  throw new Error("Set TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME, TELEGRAM_WEBHOOK_SECRET and NEXT_PUBLIC_SITE_URL.");
}
if (!/^https:\/\//i.test(siteUrl)) throw new Error("NEXT_PUBLIC_SITE_URL must use HTTPS for a production Telegram webhook.");
if (!/^[A-Za-z0-9_-]{1,256}$/.test(secret)) throw new Error("TELEGRAM_WEBHOOK_SECRET may contain only letters, numbers, underscores and hyphens.");

async function callTelegram(method: string, payload: Record<string, unknown>) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload), cache: "no-store",
  });
  const body = await response.json() as { ok: boolean; result?: { username?: string; url?: string }; description?: string };
  if (!response.ok || !body.ok) throw new Error(`Telegram ${method} failed: ${body.description || response.status}`);
  return body.result;
}

async function main() {
  const username = configuredUsername;
  if (!username) throw new Error("TELEGRAM_BOT_USERNAME is required.");
  const bot = await callTelegram("getMe", {});
  if (bot?.username?.toLowerCase() !== username.toLowerCase()) {
    throw new Error("TELEGRAM_BOT_USERNAME does not match the bot identified by TELEGRAM_BOT_TOKEN.");
  }
  const webhookUrl = `${siteUrl}/api/telegram`;
  await callTelegram("setWebhook", {
    url: webhookUrl,
    secret_token: secret,
    allowed_updates: ["message", "callback_query"],
    drop_pending_updates: false,
  });
  await callTelegram("setMyCommands", { commands: [
    { command: "start", description: "Начать работу или регистрацию" },
    { command: "help", description: "Как пользоваться ботом" },
    { command: "status", description: "Проверить статус профиля донора" },
    { command: "notifications", description: "Настроить уведомления о запросах" },
    { command: "delete", description: "Удалить профиль донора" },
    { command: "myid", description: "Показать Telegram ID для клиники" },
  ] });
  const info = await callTelegram("getWebhookInfo", {});
  if (info?.url !== webhookUrl) throw new Error("Telegram did not confirm the expected webhook URL.");
  console.log(`Webhook configured for @${bot.username}.`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
