"use client";

import { useEffect, useState } from "react";
import { CITIES } from "@/lib/constants";

interface Staff { id: string; telegram_id: number; is_active: boolean; can_confirm_requests: boolean }
interface Clinic { id: string; name: string; city: string; is_active: boolean; is_demo:boolean; clinic_staff: Staff[] }

export function AdminClinics() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setReady(false);
    try {
      const response = await fetch("/api/admin/clinics");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setClinics(data.clinics);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось загрузить клиники");
    } finally {
      setReady(true);
    }
  }

  useEffect(() => { void load(); }, []);

  async function post(body: Record<string, unknown>) {
    setError("");
    setNotice("");
    const response = await fetch("/api/admin/clinics", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Не удалось сохранить");
      return false;
    }
    setNotice("Изменения сохранены.");
    await load();
    return true;
  }

  async function createClinic(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    if (await post({ action: "create_clinic", name: form.get("name"), city: form.get("city") })) element.reset();
  }

  async function addStaff(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    if (await post({ action: "add_staff", clinic_id: form.get("clinic_id"), telegram_id: form.get("telegram_id"), can_confirm_requests: form.get("can_confirm_requests") === "on" })) element.reset();
  }

  return <section className="grid section">
    <div><h2>Клиники и допущенные сотрудники</h2><p className="muted">Сотрудник может войти в закрытый кабинет только после добавления его Telegram ID. ID сотрудник получает командой <code>/myid</code> в боте.</p></div>
    <div className="admin-form-grid">
      <form className="card grid" onSubmit={createClinic}>
        <h3>Добавить клинику</h3>
        <label className="field">Название<input name="name" maxLength={120} required/></label>
        <label className="field">Город<select name="city">{CITIES.map(city => <option key={city}>{city}</option>)}</select></label>
        <button className="btn" type="submit">Сохранить клинику</button>
      </form>
      <form className="card grid" onSubmit={addStaff}>
        <h3>Допустить сотрудника</h3>
        <label className="field">Клиника<select name="clinic_id" required>{clinics.filter(clinic => clinic.is_active && !clinic.is_demo).map(clinic => <option value={clinic.id} key={clinic.id}>{clinic.name} · {clinic.city}</option>)}</select></label>
        <label className="field">Telegram ID<input name="telegram_id" type="number" min="1" step="1" required/></label>
        <label className="field"><span><input name="can_confirm_requests" type="checkbox"/> Разрешить подтверждать запросы клинике</span></label>
        <button className="btn" type="submit" disabled={!clinics.some(clinic => clinic.is_active && !clinic.is_demo)}>Добавить сотрудника</button>
      </form>
    </div>
    {error && <p role="alert" className="error">{error}</p>}
    {notice && <p role="status" className="success">{notice}</p>}
    {!ready ? <p role="status" className="muted">Загрузка списка клиник…</p> : clinics.length ? clinics.map(clinic => <article className="card grid" key={clinic.id}>
      <h3>{clinic.name} · {clinic.city}</h3>
      {clinic.is_demo&&<span className="pill">Демо · скрыта от реальных пользователей</span>}{clinic.clinic_staff?.length ? <ul className="admin-staff-list">{clinic.clinic_staff.map(staff => <li key={staff.id}>
        <span>Telegram ID {staff.telegram_id} · {staff.is_active ? "доступ активен" : "доступ отключён"} · {staff.can_confirm_requests ? "может подтверждать запросы" : "без права подтверждать запросы"}</span>
        {staff.is_active&&<button className="btn btn-secondary" type="button" onClick={() => void post({ action:"set_request_permission",staff_id:staff.id,enabled:!staff.can_confirm_requests })}>{staff.can_confirm_requests?"Отозвать право подтверждения":"Разрешить подтверждать запросы"}</button>}
        {staff.is_active && <button className="btn btn-secondary" type="button" onClick={() => void post({ action: "disable_staff", staff_id: staff.id })}>Отключить</button>}
      </li>)}</ul> : <p className="muted">Сотрудников пока нет.</p>}
    </article>) : <p className="card">Клиники ещё не добавлены.</p>}
  </section>;
}
