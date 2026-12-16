"use client";
import {useEffect,useState} from "react";
import {CITIES,BLOOD_GROUPS,GROUP_LABEL} from "@/lib/constants";
import ru from "@/messages/ru.json";
import ky from "@/messages/ky.json";
import {supabaseBrowser} from "@/lib/supabase-browser";

export function RequestForm({lang="ru"}:{lang?:string}){
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [submitted,setSubmitted]=useState(false);
  const [city,setCity]=useState<string>(CITIES[0]);
  const [clinics,setClinics]=useState<{id:string;name:string}[]>([]);
  const [clinicsLoading,setClinicsLoading]=useState(true);
  const t=lang==="ky"?ky:ru;
  useEffect(()=>{let alive=true;setClinicsLoading(true);fetch(`/api/clinics?city=${encodeURIComponent(city)}`).then(r=>r.json()).then(j=>{if(alive)setClinics(j.clinics||[])}).catch(()=>{if(alive)setClinics([])}).finally(()=>{if(alive)setClinicsLoading(false)});return()=>{alive=false}},[city]);
  const copy=lang==="ky"
    ? {next:"Даяр",confirm:"Өтүнүч кабыл алынды",pending:"Өтүнүч клиникага текшерүүгө жөнөтүлдү. Клиника ырастагандан кийин модератор аны жарыялоону чечет.",open:"Профилди ачуу",info:"Өтүнүч жөнүндө маалымат",positive:"Оң (+)",negative:"Терс (−)",deadlineHint:"Жети күндөн ашпаган мөөнөттү көрсөтүңүз.",phone:"Байланыш телефону",phoneHint:"Номерди өтүнүчкө жооп берген донор гана көрөт.",commentHint:"Жеке же медициналык маалыматтарды жазбаңыз.",publish:"Өтүнүч адегенде клиника тарабынан, андан кийин модератор тарабынан текшерилет."}
    : {next:"Готово",confirm:"Запрос принят",pending:"Запрос отправлен клинике на проверку. После подтверждения клиникой модератор решит вопрос о публикации.",open:"Открыть профиль",info:"Информация о запросе",positive:"Положительный (+)",negative:"Отрицательный (−)",deadlineHint:"Укажите срок не дальше семи дней.",commentHint:"Не добавляйте личные и медицинские данные.",phone:"Номер для связи",phoneHint:"Номер увидит только донор после отклика.",publish:"Запрос сначала проверит клиника, затем модератор решит вопрос о публикации."};
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget;setError("");setBusy(true);
    try{const session=await supabaseBrowser().auth.getSession();if(!session.data.session)throw Error("Войдите через Google или email, чтобы создать запрос.");const data=Object.fromEntries(new FormData(form));const res=await fetch("/api/requests",{method:"POST",headers:{"content-type":"application/json",authorization:`Bearer ${session.data.session.access_token}`},body:JSON.stringify({...data,doses:Number(data.doses),needed_until:new Date(String(data.needed_until)).toISOString()})});const json=await res.json();if(!res.ok)throw Error(json.error||t.error);setSubmitted(true)}
    catch(err){setError(err instanceof Error?err.message:t.error)}finally{setBusy(false)}
  }
  if(submitted)return <section className="card request-confirmation" role="status"><span className="pill pill-live">{copy.next}</span><h2>{copy.confirm}</h2><p>{copy.pending}</p><a className="btn" href="/profile">{copy.open}</a></section>;
  return <form className="card grid" onSubmit={submit} aria-describedby="request-form-note">
    <h2>{copy.info}</h2><div className="form-grid">
      <label className="field">{t.city}<select name="city" value={city} onChange={e=>setCity(e.target.value)} required>{CITIES.map(c=><option key={c}>{c}</option>)}</select></label>
      <label className="field">{lang==="ky"?"Клиника":"Участвующая клиника"}<select name="clinic_id" required disabled={clinicsLoading||clinics.length===0} defaultValue=""><option value="" disabled>{clinicsLoading?"Загружаем клиники…":clinics.length?"Выберите клинику":"В этом городе пока нет участвующих клиник"}</option>{clinics.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><small>{lang==="ky"?"Клиника өтүнүчтү ырастайт.":"Клиника подтвердит запрос до проверки модератором."}</small></label>
      <label className="field">{t.hospital}<input name="hospital" maxLength={120} required autoComplete="organization"/></label>
      <label className="field">{copy.phone}<input name="requester_phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={32} placeholder="+996 555 123 456" required/><small>{copy.phoneHint}</small></label>
      <label className="field">{t.blood}<select name="blood_group" required>{BLOOD_GROUPS.map(x=><option key={x} value={x}>{GROUP_LABEL[x]}</option>)}</select></label>
      <label className="field">{t.rh}<select name="rh"><option value="+">{copy.positive}</option><option value="-">{copy.negative}</option></select></label>
      <label className="field">{t.doses}<input name="doses" type="number" min="1" max="10" defaultValue="1" required/></label>
      <label className="field">{t.deadline}<input name="needed_until" type="datetime-local" min={new Date().toISOString().slice(0,16)} max={new Date(Date.now()+7*86400000).toISOString().slice(0,16)} required/><small>{copy.deadlineHint}</small></label>
      <label className="field form-wide">{t.comment}<textarea name="comment" maxLength={200} rows={3} aria-describedby="comment-hint"/><small id="comment-hint">{copy.commentHint}</small></label>
    </div>
    {error&&<p role="alert" className="error">{error}</p>}
    <button className="btn" disabled={busy||clinicsLoading||clinics.length===0}>{busy?t.loading:t.submit}</button>
    <p id="request-form-note" className="muted">{t.medical} {copy.publish}</p>
  </form>
}
