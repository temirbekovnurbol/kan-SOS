import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getClinicSession } from "@/lib/clinic-auth";
export async function GET(){const session=await getClinicSession();if(!session)return NextResponse.json({error:"Требуется вход сотрудника клиники"},{status:401});try{const {data,error}=await db().from("clinic_staff").select("id,clinics!inner(name,city)").eq("id",session.staffId).single();if(error||!data)return NextResponse.json({error:"Доступ больше не активен"},{status:403});return NextResponse.json({clinic:data.clinics})}catch{return NextResponse.json({error:"Кабинет временно недоступен"},{status:503})}}
