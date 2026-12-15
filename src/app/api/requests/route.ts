import {NextRequest,NextResponse} from "next/server";import {randomBytes,createHash} from "node:crypto";import {requestSchema} from "@/lib/schemas";import {db} from "@/lib/db";import {botUrl} from "@/lib/constants";
export async function GET(req:NextRequest){const p=req.nextUrl.searchParams;try{const s=db();let q=s.from("requests").select("id,blood_group,rh,city,hospital,doses,comment,needed_until,status,created_at,responses_count,is_demo").eq("status","active").gt("needed_until",new Date().toISOString()).order(p.get("order")==="urgent"?"needed_until":"created_at",{ascending:p.get("order")==="urgent"}).limit(Math.min(Number(p.get("limit")||50),100));for(const k of ["city","blood_group","rh"] as const){const v=p.get(k);if(v)q=q.eq(k,v)}const {data,error}=await q;if(error)throw error;return NextResponse.json({requests:data})}catch{return NextResponse.json({error:"Сервис запросов временно недоступен"},{status:503})}}
export async function POST(req:NextRequest){
  const parsed=requestSchema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:parsed.error.issues[0]?.message||"Проверьте заполнение формы"},{status:400});
  const telegramUrl=botUrl();
  if(!telegramUrl||!process.env.TELEGRAM_BOT_TOKEN)return NextResponse.json({error:"Telegram-бот ещё не настроен. Попробуйте позже."},{status:503});
  try{
    const ip=req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";
    const s=db(),key=createHash("sha256").update(ip).digest("hex"),now=Date.now();
    const {data:lim}=await s.from("rate_limits").select("count,window_start").eq("key",key).maybeSingle();
    if(lim&&now-Date.parse(lim.window_start)<86400000&&lim.count>=3)return NextResponse.json({error:"Лимит запросов исчерпан. Попробуйте позже."},{status:429});
    if(lim&&now-Date.parse(lim.window_start)<86400000)await s.from("rate_limits").update({count:lim.count+1}).eq("key",key);
    else await s.from("rate_limits").upsert({key,count:1,window_start:new Date().toISOString()});
    const token=randomBytes(32).toString("base64url");
    const {error}=await s.from("requests").insert({...parsed.data,status:"pending_verification",verify_token:token,manage_token:randomBytes(32).toString("base64url")});
    if(error)throw error;
    return NextResponse.json({telegram_url:botUrl(`req_${token}`)},{status:201});
  }catch{return NextResponse.json({error:"Не удалось сохранить запрос. Проверьте подключение к базе."},{status:503})}
}
