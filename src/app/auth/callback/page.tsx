"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-browser";
export default function AuthCallback() {
  const router = useRouter();
  const started = useRef(false);
  const [message, setMessage] = useState("Проверяем вход…");

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function completeSignIn() {
      try {
        const supabase = supabaseBrowser();
        const params = new URLSearchParams(window.location.search);
        const providerError = params.get("error_description") || params.get("error");
        if (providerError) throw new Error(providerError.replaceAll("+", " "));

        const code = params.get("code");
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        }

        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (!data.session) throw new Error("Сессия не получена. Попробуйте войти ещё раз.");
        router.replace("/profile?welcome=1");
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Не удалось завершить вход.");
        router.replace("/login?auth=error");
      }
    }

    void completeSignIn();
  }, [router]);

  return <div className="card" role="status">{message}</div>;
}
