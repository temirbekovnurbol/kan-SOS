"use client";

import { useCallback, useEffect, useState } from "react";

interface ModerationRequest {
  id: string; city: string; blood_group: string; rh: string; hospital: string; doses: number;
  needed_until: string; status: "pending_verification" | "pending_clinic_confirmation" | "pending_moderation" | "active" | "hidden" | "rejected" | "expired"; verified_at: string | null;
  clinic_confirmed_at: string | null; clinic_id: string | null; requester_type: "representative" | "clinic"; clinics: {name:string}|null;
  report_count: number; created_at: string; is_demo: boolean;
}

export function AdminLogin() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const secret = String(new FormData(event.currentTarget).get("secret"));
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ secret }) });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof result?.error === "string" ? result.error : "Не удалось войти. Проверьте настройки модератора.");
      location.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Не удалось выполнить вход."); }
    finally { setBusy(false); }
  }
  return <form className="grid" onSubmit={submit}>
    <label className="field">Секрет модератора<input type="password" name="secret" required autoComplete="current-password"/></label>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="btn" disabled={busy}>{busy ? "Проверяем…" : "Войти"}</button>
  </form>;
}

export function AdminPanel() {
  const [rows, setRows] = useState<ModerationRequest[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    setReady(false);
    try {
      const response = await fetch("/api/admin/requests", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Не удалось загрузить запросы");
      setRows(data.requests); setError("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Не удалось загрузить запросы"); }
    finally { setReady(true); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function act(item: ModerationRequest, action: "publish" | "hide" | "close" | "restore") {
    setBusyId(item.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/requests", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: item.id, action }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Действие не выполнено");
      if (action === "publish") {
        const delivery = data.notifications;
        setNotice(delivery?.skipped ? "Запрос опубликован. Telegram-уведомления пока не настроены." : delivery?.sent === 0 && delivery?.failed === 0 ? "Запрос опубликован. Подтверждённых доноров с совпадающей группой в этом городе пока нет." : `Запрос опубликован. Уведомления доставлены: ${delivery?.sent ?? 0}; не доставлено: ${delivery?.failed ?? 0}.`);
      } else setNotice(action === "close" ? "Запрос закрыт." : action === "hide" ? "Запрос скрыт." : "Запрос восстановлен.");
      await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Действие не выполнено"); }
    finally { setBusyId(""); }
  }

  return <section className="grid" aria-labelledby="moderation-list-title">
    <div className="section-head"><div><h2 id="moderation-list-title">Запросы</h2><p className="muted">Перед публикацией модератор проверяет сведения и подтверждение email заявителя.</p></div><button className="btn btn-secondary" type="button" onClick={() => void load()} disabled={!ready}>Обновить</button></div>
    {error && <p className="error" role="alert">{error}</p>}{notice && <p className="success" role="status">{notice}</p>}
    {!ready ? <div className="card" role="status">Загружаем запросы…</div> : rows.length ? rows.map(item => <article className="card grid" key={item.id}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>{item.is_demo && <span className="pill">ДЕМО · не публикуется и не уведомляет доноров</span>}<span className={`pill ${item.status === "active" ? "pill-live" : ""}`}>{item.status === "active" ? "Активен" : item.status === "hidden" ? "Скрыт" : item.status === "rejected" ? "Отклонён" : item.status === "expired" ? "Истёк" : item.status === "pending_verification" ? "Ждёт подтверждения контакта" : item.status === "pending_clinic_confirmation" ? "Ждёт подтверждения клиники" : item.status === "pending_moderation" ? "Ждёт модератора" : "Статус запроса"}</span><h3 style={{ margin: "10px 0 4px" }}>{item.city} · {item.blood_group} Rh{item.rh}</h3><p style={{ marginBottom: 0 }}>{item.hospital} · {item.doses} доз · до {new Date(item.needed_until).toLocaleString("ru-RU")}</p><small className="muted">{item.clinics?.name || (item.clinic_id ? "Клиника" : "Без подтверждения клиникой")} · {item.requester_type === "clinic" ? "создан клиникой" : "обращение пациента / близкого"}</small></div>
        {item.status === "pending_moderation" && !item.clinic_id && <p className="muted">Этот запрос проверит модератор. До публикации он не виден донорам.</p>}
        <span className="muted">Жалобы: {item.report_count}</span>
      </div>
      <div className="filter-actions">
        {item.status === "pending_moderation" && !item.is_demo && <button className="btn" type="button" disabled={busyId === item.id} onClick={() => void act(item, "publish")}>{busyId === item.id ? "Публикуем…" : "Опубликовать и уведомить доноров"}</button>}
        {item.status === "pending_moderation" && item.is_demo && <span className="muted">Демо-запрос: публикация и уведомления отключены.</span>}
        {item.status === "pending_verification" && <span className="muted">Сначала автор должен подтвердить контакт в Telegram.</span>}
        {item.status === "pending_clinic_confirmation" && <span className="muted">Ожидаем подтверждение выбранной клиники.</span>}
        {item.status.startsWith("pending_") && <button className="btn btn-secondary" type="button" disabled={busyId === item.id} onClick={() => void act(item, "hide")}>Скрыть</button>}
        {item.status === "active" && <><button className="btn btn-secondary" type="button" disabled={busyId === item.id} onClick={() => void act(item, "close")}>Закрыть запрос</button><button className="btn btn-secondary" type="button" disabled={busyId === item.id} onClick={() => void act(item, "hide")}>Скрыть</button></>}
        {item.status === "hidden" && <button className="btn btn-secondary" type="button" disabled={busyId === item.id} onClick={() => void act(item, "restore")}>Восстановить</button>}
      </div>
    </article>) : <div className="empty-state"><h3>Запросов для модерации пока нет</h3><p>Новые запросы появятся здесь после подтверждения автором.</p></div>}
    <h2 style={{ marginTop: 18 }}>Жалобы</h2><p className="muted">Число жалоб отображается рядом с запросом. Контакты заявителей в этом списке не показываются.</p>
  </section>;
}
