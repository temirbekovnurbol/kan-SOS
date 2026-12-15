"use client";
import {useState} from "react";
import {CITIES,BLOOD_GROUPS,GROUP_LABEL} from "@/lib/constants";
import ru from "@/messages/ru.json";
import ky from "@/messages/ky.json";

export function RequestForm({lang="ru"}:{lang?:string}){
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [link,setLink]=useState("");
  const t=lang==="ky"?ky:ru;
  const copy=lang==="ky"
    ? {next:"Кийинки кадам",confirm:"Telegram'да байланышты ырастаңыз",pending:"Өтүнүч азырынча жарыялана элек. Номер ырасталгандан кийин текшерүүгө өтөт.",open:"Telegram'ды ачуу",info:"Өтүнүч жөнүндө маалымат",positive:"Оң (+)",negative:"Терс (−)",deadlineHint:"Жети күндөн ашпаган мөөнөттү көрсөтүңүз.",commentHint:"Жеке же медициналык маалыматтарды жазбаңыз.",publish:"Байланыш Telegram аркылуу ырасталышы керек. Өтүнүч модератор текшергенден кийин жарыяланат."}
    : {next:"Следующий шаг",confirm:"Подтвердите контакт в Telegram",pending:"Запрос пока не опубликован. После подтверждения номера он перейдёт на проверку.",open:"Открыть Telegram",info:"Информация о запросе",positive:"Положительный (+)",negative:"Отрицательный (−)",deadlineHint:"Укажите срок не дальше семи дней.",commentHint:"Не добавляйте личные и медицинские данные.",publish:"Контакт потребуется подтвердить в Telegram. Публикация — после проверки модератором."};
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setError("");setBusy(true);
    try{const data=Object.fromEntries(new FormData(e.currentTarget));const res=await fetch("/api/requests",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({...data,doses:Number(data.doses),needed_until:new Date(String(data.needed_until)).toISOString()})});const json=await res.json();if(!res.ok)throw Error(json.error||t.error);setLink(json.telegram_url)}
    catch(err){setError(err instanceof Error?err.message:t.error)}finally{setBusy(false)}
  }
  if(link)return <section className="card request-confirmation" role="status"><span className="pill pill-live">{copy.next}</span><h2>{copy.confirm}</h2><p>{copy.pending}</p><a className="btn" href={link} target="_blank" rel="noreferrer">{copy.open}</a></section>;
  return <form className="card grid" onSubmit={submit} aria-describedby="request-form-note">
    <h2>{copy.info}</h2><div className="form-grid">
      <label className="field">{t.city}<select name="city" required>{CITIES.map(c=><option key={c}>{c}</option>)}</select></label>
      <label className="field">{t.hospital}<input name="hospital" maxLength={120} required autoComplete="organization"/></label>
      <label className="field">{t.blood}<select name="blood_group" required>{BLOOD_GROUPS.map(x=><option key={x} value={x}>{GROUP_LABEL[x]}</option>)}</select></label>
      <label className="field">{t.rh}<select name="rh"><option value="+">{copy.positive}</option><option value="-">{copy.negative}</option></select></label>
      <label className="field">{t.doses}<input name="doses" type="number" min="1" max="10" defaultValue="1" required/></label>
      <label className="field">{t.deadline}<input name="needed_until" type="datetime-local" min={new Date().toISOString().slice(0,16)} max={new Date(Date.now()+7*86400000).toISOString().slice(0,16)} required/><small>{copy.deadlineHint}</small></label>
      <label className="field form-wide">{t.comment}<textarea name="comment" maxLength={200} rows={3} aria-describedby="comment-hint"/><small id="comment-hint">{copy.commentHint}</small></label>
    </div>
    {error&&<p role="alert" className="error">{error}</p>}
    <button className="btn" disabled={busy}>{busy?t.loading:t.submit}</button>
    <p id="request-form-note" className="muted">{t.medical} {copy.publish}</p>
  </form>
}
