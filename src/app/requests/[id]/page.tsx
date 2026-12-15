import Link from "next/link";
import { notFound } from "next/navigation";
import { getRequest } from "@/lib/queries";
import { bloodLabel, botUrl, officialUrl } from "@/lib/constants";
import { ReportForm } from "@/components/report-form";
import ru from "@/messages/ru.json";

export const dynamic = "force-dynamic";
export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const request = await getRequest(id);
  if (!request) notFound();
  const rules = officialUrl();
  return <div className="wrap page" style={{ maxWidth: 820 }}>
    <Link href="/requests">← Все запросы</Link>
    <article className="card" style={{ marginTop: 18 }}>
      <span className="pill pill-live">Активный запрос</span>
      <h1 style={{ marginTop: 14, color: "var(--brand)", fontSize: "clamp(2rem,5vw,3rem)" }}>{bloodLabel(request.blood_group, request.rh)}</h1>
      <p className="muted">Запрос опубликован после проверки. Свяжитесь с автором через Telegram, если готовы откликнуться.</p>
      <dl className="detail-grid">{[["Город", request.city], ["Больница или отделение", request.hospital], ["Количество доз", String(request.doses)], ["Нужно до", new Date(request.needed_until).toLocaleString("ru-RU", { dateStyle: "long", timeStyle: "short" })], ["Создан", new Date(request.created_at).toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short" })], ["Отклики", String(request.responses_count ?? 0)]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {request.comment && <div className="card card-soft"><strong>Комментарий</strong><p style={{ margin: "6px 0 0", overflowWrap: "anywhere" }}>{request.comment}</p></div>}
      {request.is_demo && <p><span className="pill">Демо-данные</span></p>}
      <div style={{ marginTop: 22 }}>{botUrl(`help_${request.id}`) ? <a className="btn" href={botUrl(`help_${request.id}`)} target="_blank" rel="noreferrer">{ru.help}</a> : <p className="muted">Отклик через Telegram пока не настроен.</p>}</div>
    </article>
    <section className="card card-soft" style={{ marginTop: 14 }}><h2>Перед сдачей крови</h2><p>{ru.medical}. Платформа не оценивает медицинскую совместимость и не заменяет консультацию специалиста.</p>{rules ? <a href={rules} target="_blank" rel="noreferrer">Официальные правила Службы крови</a> : <span className="muted">Официальная ссылка пока не настроена.</span>}</section>
    <div style={{ marginTop: 14 }}><ReportForm id={request.id}/></div>
  </div>;
}
