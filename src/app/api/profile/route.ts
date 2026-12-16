import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { CITIES, BLOOD_GROUPS } from "@/lib/constants";
import { authenticatedUser } from "@/lib/user-auth";

const schema=z.object({display_name:z.string().trim().max(100).optional().default(""),phone:z.string().trim().max(32).optional().default(""),city:z.enum(CITIES).optional().nullable(),blood_group:z.enum(BLOOD_GROUPS).optional().nullable(),rh:z.enum(["+","-"]).optional().nullable(),consent:z.literal(true)});
export async function GET(req:NextRequest){
  const user=await authenticatedUser(req);
  if(!user)return NextResponse.json({error:"Войдите в аккаунт"},{status:401});
  try{
    const client=db();
    const columns="user_id,role,display_name,phone,phone_verified_at,city,blood_group,rh,donor_blood_verified_at,consent_at";
    let {data,error}=await client.from("user_profiles").select(columns).eq("user_id",user.id).maybeSingle();
    if(error)throw error;
    if(!data){
      const {error:createError}=await client.from("user_profiles").upsert({user_id:user.id,role:"donor"},{onConflict:"user_id",ignoreDuplicates:true});
      if(createError)throw createError;
      const result=await client.from("user_profiles").select(columns).eq("user_id",user.id).single();
      data=result.data;
      if(result.error)throw result.error;
    }
    return NextResponse.json({profile:data,email:user.email});
  }catch{return NextResponse.json({error:"Профиль временно недоступен"},{status:503})}
}
export async function PUT(req:NextRequest){const user=await authenticatedUser(req);if(!user)return NextResponse.json({error:"Войдите в аккаунт"},{status:401});const parsed=schema.safeParse(await req.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:parsed.error.issues[0]?.message||"Проверьте поля профиля"},{status:400});const value=parsed.data;try{const client=db();const {data:existing}=await client.from("user_profiles").select("donor_blood_verified_at,blood_group,rh").eq("user_id",user.id).maybeSingle();const changed=existing&&(existing.blood_group!==value.blood_group||existing.rh!==value.rh);const {data,error}=await client.from("user_profiles").upsert({user_id:user.id,role:"donor",display_name:value.display_name||null,phone:value.phone||null,phone_verified_at:null,city:value.city||null,blood_group:value.blood_group||null,rh:value.rh||null,donor_blood_verified_at:changed?null:existing?.donor_blood_verified_at||null,consent_at:new Date().toISOString(),updated_at:new Date().toISOString()},{onConflict:"user_id"}).select("user_id,role,display_name,phone,phone_verified_at,city,blood_group,rh,donor_blood_verified_at,consent_at").single();if(error)throw error;return NextResponse.json({profile:data})}catch{return NextResponse.json({error:"Не удалось сохранить профиль"},{status:503})}}
