"use client";
import {useState} from "react";

export function ReportForm({id,lang="ru"}:{id:string;lang?:string}){
  const [msg,setMsg]=useState("");
  const ky=lang==="ky";
  const c=ky?{title:"Даттануу",reason:"Себеби",fake:"Жалган маалымат",duplicate:"Кайталанган өтүнүч",outdated:"Мааниси жоголгон",other:"Башка",send:"Даттанууну жөнөтүү",sent:"Даттануу модераторлорго жөнөтүлдү.",error:"Даттанууну жөнөтүү мүмкүн болгон жок."}:{title:"Пожаловаться",reason:"Причина",fake:"Фейк",duplicate:"Дубликат",outdated:"Неактуален",other:"Другое",send:"Отправить жалобу",sent:"Жалоба передана модераторам.",error:"Не удалось отправить жалобу."};
  async function send(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setMsg("");const reason=String(new FormData(e.currentTarget).get("reason"));const r=await fetch(`/api/requests/${id}/report`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({reason})});const j=await r.json();setMsg(r.ok?c.sent:j.error||c.error)}
  return <form className="card grid" onSubmit={send}><h2>{c.title}</h2><label className="field">{c.reason}<select name="reason"><option value="fake">{c.fake}</option><option value="duplicate">{c.duplicate}</option><option value="outdated">{c.outdated}</option><option value="other">{c.other}</option></select></label><button className="btn btn-secondary">{c.send}</button>{msg&&<p role="status">{msg}</p>}</form>;
}
