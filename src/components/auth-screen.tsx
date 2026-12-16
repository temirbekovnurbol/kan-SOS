"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";

export function AuthScreen() {
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function google() {
    setBusy(true); setError("");
    try { const { error } = await supabaseBrowser().auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/auth/callback` } }); if (error) throw error; }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Не удалось начать вход через Google."); setBusy(false); }
  }
  async function emailLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try { const { error } = await supabaseBrowser().auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: `${location.origin}/auth/callback` } }); if (error) throw error; setNotice("Проверьте почту: мы отправили ссылку для входа."); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Не удалось отправить письмо."); }
    finally { setBusy(false); }
  }
  return <section className="card grid" style={{maxWidth:520,margin:"0 auto"}}>
    <span className="eyebrow">Кан-SOS</span><h1>Вход или регистрация</h1><p className="muted">Войдите через Google или получите одноразовую ссылку на email. Пароль не нужен.</p>
    <button className="btn btn-secondary" type="button" onClick={()=>void google()} disabled={busy}>Продолжить с Google</button>
    <form className="grid" onSubmit={emailLogin}><label className="field">Электронная почта<input type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)} required/></label><button className="btn" disabled={busy}>{busy?"Отправляем…":"Получить ссылку для входа"}</button></form>
    {notice&&<p className="success" role="status">{notice}</p>}{error&&<p className="error" role="alert">{error}</p>}
    <p className="muted">Телефон и роль можно будет указать после входа. Номер без SMS-проверки не считается подтверждённым контактом.</p>
  </section>;
}
