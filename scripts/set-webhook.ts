export {};
const token=process.env.TELEGRAM_BOT_TOKEN,secret=process.env.TELEGRAM_WEBHOOK_SECRET,url=process.env.NEXT_PUBLIC_SITE_URL;
if(!token||!secret||!url)throw new Error("Set TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET and NEXT_PUBLIC_SITE_URL.");
const res=await fetch(`https://api.telegram.org/bot${token}/setWebhook`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({url:`${url.replace(/\/$/,"")}/api/telegram`,secret_token:secret})});
const body=await res.json();if(!res.ok||!body.ok)throw new Error("Telegram webhook registration failed.");console.log("Telegram webhook registered.");
