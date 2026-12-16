"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-browser";

export function AuthScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("auth") === "error") {
      setError("Не удалось завершить вход. Проверьте настройки Google-провайдера и URL возврата в Supabase.");
    }
  }, []);

  function messageFor(reason: unknown) {
    const message = reason instanceof Error ? reason.message : "Не удалось выполнить вход.";
    if (/invalid login credentials/i.test(message)) return "Неверная почта или пароль.";
    if (/email not confirmed/i.test(message)) return "Сначала подтвердите email по ссылке из письма.";
    if (/user already registered/i.test(message)) return "Этот email уже зарегистрирован. Переключитесь на вход.";
    if (/password.*(at least|minimum|short)/i.test(message)) return "Пароль слишком короткий. Используйте не менее 8 символов.";
    if (/provider is not enabled|unsupported provider/i.test(message)) return "Вход через Google ещё не включён в настройках Supabase.";
    if (/redirect.*(allow|url)|not allowed/i.test(message)) return "Supabase не разрешает этот адрес возврата. Добавьте /auth/callback в URL Configuration.";
    return message;
  }

  async function google() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { error } = await supabaseBrowser().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${location.origin}/auth/callback` },
      });
      if (error) throw error;
    } catch (reason) {
      setError(messageFor(reason));
      setBusy(false);
    }
  }

  async function submitEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const auth = supabaseBrowser().auth;
      if (mode === "signup") {
        if (password !== passwordConfirm) throw new Error("Пароли не совпадают.");
        const { data, error } = await auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${location.origin}/auth/callback` },
        });
        if (error) throw error;
        if (data.session) {
          router.replace("/profile?welcome=1");
          return;
        }
        setNotice("Аккаунт создан. Откройте письмо и подтвердите email, чтобы войти.");
      } else {
        const { error } = await auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        router.replace("/profile");
        return;
      }
    } catch (reason) {
      setError(messageFor(reason));
    } finally {
      setBusy(false);
    }
  }

  return <section className="card grid" style={{maxWidth:520,margin:"0 auto"}}>
    <span className="eyebrow">Кан-SOS</span>
    <h1>{mode === "signup" ? "Создать аккаунт" : "Вход в аккаунт"}</h1>
    <p className="muted">Войдите по email и паролю или используйте Google.</p>
    <button className="btn btn-secondary" type="button" onClick={()=>void google()} disabled={busy}>
      {busy ? "Подождите…" : "Продолжить с Google"}
    </button>
    <div className="muted" style={{textAlign:"center"}}>или через email</div>
    <div role="group" aria-label="Режим авторизации" style={{display:"flex",gap:12}}>
      <button className={`btn ${mode === "login" ? "" : "btn-secondary"}`} style={{flex:1}} type="button" onClick={()=>{setMode("login");setError("");setNotice("");}} disabled={busy}>Войти</button>
      <button className={`btn ${mode === "signup" ? "" : "btn-secondary"}`} style={{flex:1}} type="button" onClick={()=>{setMode("signup");setError("");setNotice("");}} disabled={busy}>Регистрация</button>
    </div>
    <form className="grid" onSubmit={submitEmail}>
      <label className="field">Электронная почта<input type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)} required/></label>
      <label className="field">Пароль<input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={event=>setPassword(event.target.value)} minLength={8} required/></label>
      {mode === "signup" && <label className="field">Повторите пароль<input type="password" autoComplete="new-password" value={passwordConfirm} onChange={event=>setPasswordConfirm(event.target.value)} minLength={8} required/></label>}
      <button className="btn" disabled={busy}>{busy ? "Подождите…" : mode === "signup" ? "Создать аккаунт" : "Войти по email"}</button>
    </form>
    {notice&&<p className="success" role="status">{notice}</p>}{error&&<p className="error" role="alert">{error}</p>}
    <p className="muted">После входа заполните профиль. Номер телефона указывается без SMS-проверки.</p>
  </section>;
}
