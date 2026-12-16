import {cookies} from "next/headers";
import {getStats} from "@/lib/queries";

export const dynamic="force-dynamic";
export default async function Stats(){
  const s=await getStats(),ky=(await cookies()).get("lang")?.value==="ky";
  const c=ky?{title:"Статистика",unavailable:"Статистика убактылуу жеткиликсиз",pending:"Маалыматтар базага туташуу даяр болгондо көрсөтүлөт.",found:"Кан табылган жабык өтүнүчтөр",active:"Активдүү өтүнүчтөр",donors:"Тастыкталган донорлор",average:"Жабылганга чейинки орточо убакыт",none:"Маалымат жок",hours:"саат"}:{title:"Статистика",unavailable:"Статистика временно недоступна",pending:"Показатели появятся, когда подключение к базе будет готово.",found:"Закрытые запросы, где кровь найдена",active:"Активные запросы",donors:"Подтверждённые доноры",average:"Среднее время до закрытия",none:"Нет данных",hours:"ч"};
  return <div className="wrap page"><span className="eyebrow">Кан-SOS</span><h1 style={{fontSize:"clamp(2rem,4vw,2.8rem)"}}>{c.title}</h1>
    {!s?<div className="empty-state"><h2>{c.unavailable}</h2><p>{c.pending}</p></div>:<div className="stat-grid">{[[c.found,s.found],[c.active,s.active],[c.donors,s.donors],[c.average,s.avg_hours==null?c.none:`${s.avg_hours} ${c.hours}`]].map(([k,v])=><div className="card" key={String(k)}><strong className="stat">{v}</strong><div className="muted">{k}</div></div>)}</div>}
  </div>;
}
