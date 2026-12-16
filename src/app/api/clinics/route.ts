import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  const city = request.nextUrl.searchParams.get("city");
  if (!city) return NextResponse.json({ clinics: [] });
  try {
    const { data, error } = await db().from("clinics").select("id,name,city").eq("city", city).eq("is_active", true).eq("is_demo", false).order("name");
    if (error) throw error;
    return NextResponse.json({ clinics: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
  } catch { return NextResponse.json({ error: "Не удалось загрузить клиники" }, { status: 503 }); }
}
