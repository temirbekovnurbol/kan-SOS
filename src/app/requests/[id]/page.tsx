import Link from "next/link";
import {cookies} from "next/headers";
import {notFound} from "next/navigation";
import {getRequest} from "@/lib/queries";
import {bloodLabel,botUrl,officialUrl} from "@/lib/constants";
import {ReportForm} from "@/components/report-form";

export const dynamic="force-dynamic";
export default async function Detail({params}:{params:Promise<{id:string}>}){
  const {id}=await params,request=await getRequest(id);
  if(!request)notFound();
  const ky=(await cookies()).get("lang")?.value==="ky",rules=officialUrl(),help=botUrl(`help_${request.id}`);
  const c=ky?{
    back:"← Бардык өтүнүчтөр",status:"Активдүү өтүнүч",intro:"Өтүнүч текшерүүдөн кийин жарыяланды. Жардам берүүгө даяр болсоңуз, автор менен Telegram аркылуу байланышыңыз.",city:"Шаар",hospital:"Оорукана же бөлүм",doses:"Дозалардын саны",deadline:"Керектүү убакыт",created:"Түзүлгөн",responses:"Жооптор",comment:"Комментарий",demo:"Демо маалымат",help:"Жардам бере алам",notConfigured:"Telegram аркылуу жооп берүү азырынча жөндөлө элек.",medicalTitle:"Кан тапшыруудан мурун",medical:"Кан тапшыруудан мурун каршы көрсөтмөлөрдү дарыгерден тактаңыз. Платформа медициналык шайкештикти аныктабайт жана адистин кеңешин алмаштырбайт.",rules:"Кан кызматынын расмий эрежелери",missingRules:"Расмий шилтеме азырынча жөндөлө элек."
  }:{
    back:"← Все запросы",status:"Активный запрос",intro:"Запрос опубликован после проверки. Если готовы помочь, свяжитесь с автором через Telegram.",city:"Город",hospital:"Больница или отделение",doses:"Количество доз",deadline:"Нужно до",created:"Создан",responses:"Отклики",comment:"Комментарий",demo:"Демо-данные",help:"Могу помочь",notConfigured:"Отклик через Telegram пока не настроен.",medicalTitle:"Перед сдачей крови",medical:"Перед сдачей крови уточните противопоказания у врача. Платформа не оценивает медицинскую совместимость и не заменяет консультацию специалиста.",rules:"Официальные правила Службы крови",missingRules:"Официальная ссылка пока не настроена."
  };
  const locale=ky?"ky-KG":"ru-RU";
  const details:[[string,string],[string,string],[string,string],[string,string],[string,string],[string,string]]=[
    [c.city,request.city],[c.hospital,request.hospital],[c.doses,String(request.doses)],
    [c.deadline,new Date(request.needed_until).toLocaleString(locale,{dateStyle:"long",timeStyle:"short"})],
    [c.created,new Date(request.created_at).toLocaleString(locale,{dateStyle:"medium",timeStyle:"short"})],
    [c.responses,String(request.responses_count??0)]
  ];
  return <div className="wrap page" style={{maxWidth:820}}>
    <Link href="/requests">{c.back}</Link>
    <article className="card" style={{marginTop:18}}>
      <span className="pill pill-live">{c.status}</span>
      <h1 style={{marginTop:14,color:"var(--brand)",fontSize:"clamp(2rem,5vw,3rem)"}}>{bloodLabel(request.blood_group,request.rh)}</h1>
      <p className="muted">{c.intro}</p>
      <dl className="detail-grid">{details.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {request.comment&&<div className="card card-soft"><strong>{c.comment}</strong><p style={{margin:"6px 0 0",overflowWrap:"anywhere"}}>{request.comment}</p></div>}
      {request.is_demo&&<p><span className="pill">{c.demo}</span></p>}
      <div style={{marginTop:22}}>{help?<a className="btn" href={help} target="_blank" rel="noreferrer">{c.help}</a>:<p className="muted">{c.notConfigured}</p>}</div>
    </article>
    <section className="card card-soft" style={{marginTop:14}}><h2>{c.medicalTitle}</h2><p>{c.medical}</p>{rules?<a href={rules} target="_blank" rel="noreferrer">{c.rules}</a>:<span className="muted">{c.missingRules}</span>}</section>
    <div style={{marginTop:14}}><ReportForm id={request.id} lang={ky?"ky":"ru"}/></div>
  </div>;
}
