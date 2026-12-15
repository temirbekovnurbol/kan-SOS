import {createClient} from "@supabase/supabase-js";
const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!url||!key)throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");
const db=createClient(url,key,{auth:{persistSession:false}});
// Donor rows intentionally use distinct synthetic Telegram IDs, are marked is_demo and are excluded from all notifications.
const cities=["Бишкек","Ош","Джалал-Абад","Каракол","Нарын","Талас","Баткен","Токмок","Балыкчы","Другой"];
const demoDonors=Array.from({length:24},(_,i)=>({telegram_id:-910000000-i,blood_group:(['O','A','B','AB'] as const)[i%4],rh:i%2?'+':'-',city:cities[i%cities.length],consent_at:new Date().toISOString(),is_demo:true,notify:false}));
const {error}=await db.from("donors").upsert(demoDonors,{onConflict:"telegram_id"});if(error)throw error;
console.log("Created 24 demo donors. Notifications are disabled for demo rows.");
