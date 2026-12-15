import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { isAdminRequest } from "@/lib/admin-auth";
import { CITIES } from "@/lib/constants";
const actionSchema=z.discriminatedUnion("action",[
  z.object({action:z.literal("create_clinic"),name:z.string().trim().min(2).max(120),city:z.enum(CITIES)}),
  z.object({action:z.literal("add_staff"),clinic_id:z.string().uuid(),telegram_id:z.coerce.number().int().positive()}),
  z.object({action:z.literal("disable_staff"),staff_id:z.string().uuid()})
]);
export async function GET(req:NextRequest){if(!isAdminRequest(req))return NextResponse.json({error:"unauthorized"},{status:401});try{const {data,error}=await db().from("clinics").select("id,name,city,is_active,clinic_staff(id,telegram_id,is_active,created_at)").order("name");if(error)throw error;return NextResponse.json({clinics:data})}catch{return NextResponse.json({error:"Не удалось загрузить список клиник"},{status:503})}}
export async function POST(req:NextRequest){if(!isAdminRequest(req))return NextResponse.json({error:"unauthorized"},{status:401});const input=actionSchema.safeParse(await req.json().catch(()=>null));if(!input.success)return NextResponse.json({error:input.error.issues[0]?.message||"Проверьте заполнение"},{status:400});try{const s=db();if(input.data.action==="create_clinic"){const {data,error}=await s.from("clinics").insert({name:input.data.name,city:input.data.city}).select("id,name,city,is_active").single();if(error)throw error;return NextResponse.json({clinic:data},{status:201})}if(input.data.action==="add_staff"){const {data,error}=await s.from("clinic_staff").insert({clinic_id:input.data.clinic_id,telegram_id:input.data.telegram_id}).select("id,clinic_id,telegram_id,is_active").single();if(error)throw error;return NextResponse.json({staff:data},{status:201})}const {error}=await s.from("clinic_staff").update({is_active:false}).eq("id",input.data.staff_id);if(error)throw error;return NextResponse.json({ok:true})}catch{return NextResponse.json({error:"Не удалось сохранить. Проверьте, что Telegram ID ещё не добавлен."},{status:409})}}
