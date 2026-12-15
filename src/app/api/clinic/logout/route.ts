import { NextResponse } from "next/server";
import { clinicCookieName } from "@/lib/clinic-auth";
export async function POST(){const response=NextResponse.json({ok:true});response.cookies.set(clinicCookieName(),"",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/",maxAge:0});return response}
