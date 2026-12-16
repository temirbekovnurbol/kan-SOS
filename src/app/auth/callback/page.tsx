"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-browser";
export default function AuthCallback() {
  const router = useRouter();
  useEffect(() => { let active=true; void supabaseBrowser().auth.getSession().then(({data,error})=>{if(!active)return;router.replace(data.session?"/profile?welcome=1":"/login?auth=error")}).catch(()=>{if(active)router.replace("/login?auth=error")}); return()=>{active=false}; },[router]);
  return <div className="card" role="status">Проверяем вход…</div>;
}
