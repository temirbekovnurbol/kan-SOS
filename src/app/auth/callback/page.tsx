"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase-browser";
export default function AuthCallback() {
  const router = useRouter();
  const started = useRef(false);
  const [message, setMessage] = useState("Проверяем вход…");
  const [failure, setFailure] = useState("");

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
        setFailure(error instanceof Error ? error.message : "Не удалось завершить вход.");
      }
    }

    void completeSignIn();
  }, [router]);

  return <div className="wrap page page-narrow">
    <section className="card grid" role={failure ? "alert" : "status"}>
      <h1>{failure ? "Не удалось завершить вход" : "Вход в Кан-SOS"}</h1>
      {failure ? <>
        <p>Сервис вернул ошибку при завершении авторизации:</p>
        <p className="error" style={{overflowWrap:"anywhere"}}>{failure}</p>
        <p className="muted">Откройте вход заново и повторите попытку. Не пересылайте ссылку, в которой есть параметр code.</p>
        <Link className="btn" href="/login">Вернуться ко входу</Link>
      </> : <p className="muted">{message}</p>}
    </section>
  </div>;
}
