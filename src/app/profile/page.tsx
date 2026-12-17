"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { BLOOD_GROUPS, CITIES, GROUP_LABEL } from "@/lib/constants";

interface Profile {
  user_id: string;
  role: "donor" | "requester";
  display_name: string | null;
  phone: string | null;
  city: string | null;
  blood_group: string | null;
  rh: string | null;
  donor_blood_verified_at: string | null;
  phone_verified_at: string | null;
}

export default function ProfilePage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    void supabaseBrowser().auth.getSession().then(async ({ data }) => {
      if (!data.session) {
        router.replace("/login");
        return;
      }
      if (!live) return;
      setEmail(data.session.user.email || "");
      const response = await fetch("/api/profile", {
        headers: { authorization: `Bearer ${data.session.access_token}` },
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Не удалось загрузить профиль.");
      if (live) {
        setProfile(result.profile || null);
        setLoading(false);
      }
    }).catch((reason: unknown) => {
      if (live) {
        setError(reason instanceof Error ? reason.message : "Не удалось загрузить профиль.");
        setLoading(false);
      }
    });
    return () => { live = false; };
  }, [router]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // React clears currentTarget after the synchronous event handler finishes.
    // Read the form data before the first await so OAuth users can save too.
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await supabaseBrowser().auth.getSession();
      if (!data.session) throw new Error("Войдите в аккаунт заново.");
      const payload = {
        display_name: String(form.get("display_name") || ""),
        phone: String(form.get("phone") || ""),
        city: String(form.get("city") || "") || null,
        blood_group: String(form.get("blood_group") || "") || null,
        rh: String(form.get("rh") || "") || null,
        consent: true,
      };
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${data.session.access_token}`,
        },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Не удалось сохранить профиль.");
      setProfile(result.profile);
      setNotice("Профиль сохранён. Указанный телефон не подтверждён.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось сохранить профиль.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await supabaseBrowser().auth.signOut();
    router.replace("/login");
  }

  if (loading) return <div className="wrap page"><div className="card">Загружаем профиль…</div></div>;

  return <div className="wrap page">
    <span className="eyebrow">Личный кабинет</span>
    <h1>Мой профиль</h1>
    <p className="muted">{email}</p>
    <form className="card grid" style={{ maxWidth: 720 }} onSubmit={save}>
      <h2>{profile ? "Данные профиля" : "Завершите регистрацию"}</h2>
      <p className="muted">Аккаунт автоматически получает роль донора. Заполните сведения, чтобы клиника могла подтвердить группу крови и резус.</p>
      <label className="field">Имя для обращения
        <input name="display_name" maxLength={100} defaultValue={profile?.display_name || ""}/>
      </label>
      <label className="field">Номер телефона
        <input name="phone" type="tel" autoComplete="tel" placeholder="+996…" defaultValue={profile?.phone || ""}/>
        <small>Номер не проверяется кодом и не считается подтверждённым контактом.</small>
      </label>
      <label className="field">Город
        <select name="city" defaultValue={profile?.city || ""}>
          <option value="">Выберите город</option>
          {CITIES.map(city => <option key={city}>{city}</option>)}
        </select>
      </label>
      <fieldset className="grid">
        <legend>Данные донора</legend>
        <label className="field">Группа крови
          <select name="blood_group" defaultValue={profile?.blood_group || ""}>
            <option value="">Укажите группу крови</option>
            {BLOOD_GROUPS.map(group => <option key={group} value={group}>{GROUP_LABEL[group]}</option>)}
          </select>
        </label>
        <label className="field">Резус
          <select name="rh" defaultValue={profile?.rh || ""}>
            <option value="">Укажите резус-фактор</option>
            <option value="+">Положительный (+)</option>
            <option value="-">Отрицательный (−)</option>
          </select>
        </label>
        <small className="muted">До проверки клиникой сведения о крови не участвуют в подборе.</small>
        {profile?.donor_blood_verified_at && <small className="success">Данные подтверждены клиникой.</small>}
      </fieldset>
      <p className="muted">Профиль можно использовать и для связи по запросу крови для себя или близкого. Не вводите имя и диагноз пациента.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="success" role="status">{notice}</p>}
      <div className="filter-actions">
        <button className="btn" disabled={busy}>{busy ? "Сохраняем…" : "Сохранить профиль"}</button>
        <button className="btn btn-secondary" type="button" onClick={() => void logout()}>Выйти</button>
      </div>
    </form>
  </div>;
}
