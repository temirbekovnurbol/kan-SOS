import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { clinicCookieName, signClinicSession, verifyTelegramLogin } from "@/lib/clinic-auth";

const loginSchema = z.object({id:z.coerce.number().int().positive(),auth_date:z.coerce.number().int().positive(),hash:z.string().regex(/^[a-f0-9]{64}$/i)}).passthrough();
export async function POST(req:NextRequest) {
  try {
    const parsed=loginSchema.safeParse(await req.json());
    if(!parsed.success||!verifyTelegramLogin(parsed.data)) return NextResponse.json({error:"Не удалось подтвердить аккаунт Telegram"},{status:401});
    const {data:staff,error}=await db().from("clinic_staff").select("id,clinic_id,telegram_id,clinics!inner(is_active,is_demo)").eq("telegram_id",parsed.data.id).eq("is_active",true).eq("clinics.is_active",true).eq("clinics.is_demo",false).maybeSingle();
    if(error||!staff) return NextResponse.json({error:"Доступ в кабинет клиники не выдан. Обратитесь к администратору проекта."},{status:403});
    const expiresAt=Date.now()+8*60*60*1000;
    const value=signClinicSession({staffId:staff.id,clinicId:staff.clinic_id,telegramId:Number(staff.telegram_id),expiresAt});
    const response=NextResponse.json({ok:true});
    response.cookies.set(clinicCookieName(),value,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/",maxAge:8*60*60});
    return response;
  } catch { return NextResponse.json({error:"Вход в кабинет временно недоступен"},{status:503}); }
}
