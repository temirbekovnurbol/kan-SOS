"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";

export function RequestResponse({ requestId, lang = "ru" }: { requestId: string; lang?: string }) {
  const ky = lang === "ky";
  const [signedIn, setSignedIn] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    try {
      void supabaseBrowser().auth.getSession().then(({ data }) => {
        if (live) setSignedIn(Boolean(data.session?.user.email_confirmed_at));
      }).catch(() => {
        if (live) setError(ky ? "Кирүү убактылуу жеткиликсиз." : "Вход временно недоступен.");
      }).finally(() => {
        if (live) setChecking(false);
      });
    } catch {
      setError(ky ? "Кирүү убактылуу жеткиликсиз." : "Вход временно недоступен.");
      setChecking(false);
    }
    return () => { live = false; };
  }, [ky]);

  async function respond() {
    setBusy(true);
    setError("");
    try {
      const { data } = await supabaseBrowser().auth.getSession();
      if (!data.session) {
        setSignedIn(false);
        return;
      }
      const response = await fetch(`/api/requests/${requestId}/response`, {
        method: "POST",
        headers: { authorization: `Bearer ${data.session.access_token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || (ky ? "Жооп жөнөтүлгөн жок." : "Не удалось отправить отклик."));
      setPhone(String(result.contactPhone || ""));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (ky ? "Жооп жөнөтүлгөн жок." : "Не удалось отправить отклик."));
    } finally {
      setBusy(false);
    }
  }

  const dialablePhone = phone.replace(/[^\d+]/g, "");
  if (checking) return <div className="card grid"><h2>{ky ? "Жардам бергиңиз келеби?" : "Готовы помочь?"}</h2><p className="muted">{ky ? "Кирүү текшерилүүдө…" : "Проверяем вход…"}</p></div>;

  return <section className="card grid">
    <h2>{ky ? "Жардам бергиңиз келеби?" : "Готовы помочь?"}</h2>
    {phone ? <>
      <p className="success" role="status">{ky ? "Жообуңуз сакталды. Заказчы менен телефон аркылуу байланышыңыз." : "Отклик сохранён. Свяжитесь с заказчиком по телефону."}</p>
      {dialablePhone && <a className="btn" href={`tel:${dialablePhone}`}>{ky ? `Чалуу: ${phone}` : `Позвонить: ${phone}`}</a>}
    </> : signedIn ? <>
      <p className="muted">{ky ? "Номер заказчы сиз жооп бергенден кийин гана ачылат." : "Номер заказчика откроется после вашего отклика."}</p>
      <button className="btn" type="button" onClick={() => void respond()} disabled={busy}>
        {busy ? (ky ? "Жөнөтүлүүдө…" : "Отправляем…") : (ky ? "Жардам бере алам · отклик жөнөтүү" : "Откликнуться и увидеть номер")}
      </button>
    </> : <>
      <p className="muted">{ky ? "Отклик жөнөтүү үчүн email аркылуу кирүү керек." : "Чтобы откликнуться, войдите по email."}</p>
      <Link className="btn" href="/login">{ky ? "Кирүү же катталуу" : "Войти или зарегистрироваться"}</Link>
    </>}
    {error && <p className="error" role="alert">{error}</p>}
  </section>;
}
