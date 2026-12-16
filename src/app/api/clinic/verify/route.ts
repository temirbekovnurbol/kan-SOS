import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getClinicSession, hashClinicCode } from "@/lib/clinic-auth";
import { BLOOD_GROUPS } from "@/lib/constants";
import { sendTelegramMessage } from "@/lib/telegram";
const schema=z.object({code:z.string().regex(/^[a-f0-9]{16}$/i,"Код должен содержать 16 символов"),blood_group:z.enum(BLOOD_GROUPS),rh:z.enum(["+","-"])});
export async function POST(req:NextRequest){const session=await getClinicSession();if(!session)return NextResponse.json({error:"Требуется вход сотрудника клиники"},{status:401});const body=schema.safeParse(await req.json().catch(()=>null));if(!body.success)return NextResponse.json({error:body.error.issues[0]?.message||"Проверьте заполнение"},{status:400});try{const s=db(),key=`clinic_verify:${session.staffId}`;const {data:limit}=await s.from("rate_limits").select("count,window_start").eq("key",key).maybeSingle();const now=Date.now();if(limit&&now-Date.parse(limit.window_start)<10*60_000&&limit.count>=10)return NextResponse.json({error:"Слишком много попыток. Попробуйте через 10 минут."},{status:429});if(!limit||now-Date.parse(limit.window_start)>=10*60_000)await s.from("rate_limits").upsert({key,count:1,window_start:new Date().toISOString()});else await s.from("rate_limits").update({count:limit.count+1}).eq("key",key);
    const codeHash=hashClinicCode(body.data.code);
    const {data:code}=await s.from("clinic_verification_codes").select("donor_id").eq("code_hash",codeHash).is("used_at",null).gt("expires_at",new Date().toISOString()).maybeSingle();
    const {data:donor}=code?await s.from("donors").select("telegram_id").eq("id",code.donor_id).maybeSingle():{data:null};
    const {data,error}=await s.rpc("verify_donor_at_clinic",{p_code_hash:codeHash,p_staff_id:session.staffId,p_blood_group:body.data.blood_group,p_rh:body.data.rh});
    if(error)return NextResponse.json({error:"Код неверный, уже использован или истёк. Попросите донора получить новый код."},{status:400});
    let telegramNotified=false;
    if(donor?.telegram_id&&process.env.TELEGRAM_BOT_TOKEN){
      telegramNotified=await sendTelegramMessage(Number(donor.telegram_id),`Группа крови и резус подтверждены клиникой «${data?.clinic_name||""}». Теперь вы можете получать уведомления о подходящих запросах в вашем городе.\n\nСтатус профиля: подтверждён. Управление уведомлениями — /notifications.`).then(()=>true).catch(()=>false);
    }
    return NextResponse.json({verified:true,telegram_notified:telegramNotified,clinic_name:data?.clinic_name,verified_at:data?.verified_at});
  }catch{return NextResponse.json({error:"Не удалось подтвердить группу. Проверьте настройки базы."},{status:503})}}
