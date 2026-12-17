import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getRequest } from "@/lib/queries";
import { bloodLabel, officialUrl } from "@/lib/constants";
import { ReportForm } from "@/components/report-form";
import { RequestResponse } from "@/components/request-response";

export const dynamic = "force-dynamic";

export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const request = await getRequest(id);
  if (!request) notFound();

  const ky = (await cookies()).get("lang")?.value === "ky";
  const rules = officialUrl();
  const copy = ky ? {
    back: "← Бардык өтүнүчтөр", status: "Активдүү өтүнүч",
    intro: "Өтүнүч жарыяланганга чейин модератор тарабынан текшерилди. Жардам бере алсаңыз, email аркылуу кирип жооп жөнөтүңүз. Заказчынын телефону жооптон кийин ачылат.",
    city: "Шаар", hospital: "Оорукана же бөлүм", doses: "Дозалардын саны",
    deadline: "Керектүү убакыт", created: "Түзүлгөн", responses: "Жооптор",
    comment: "Комментарий", medicalTitle: "Кан тапшыруудан мурун",
    medical: "Кан тобу менен шайкештикти клиникадан тактаңыз. Платформа медициналык кеңеш бербейт.",
    rules: "Кан кызматынын расмий эрежелери", missingRules: "Расмий шилтеме азырынча жөндөлө элек.",
  } : {
    back: "← Все запросы", status: "Активный запрос",
    intro: "Перед публикацией запрос проверил модератор. Если готовы помочь, войдите по email и отправьте отклик. Номер заказчика откроется после отклика.",
    city: "Город", hospital: "Больница или отделение", doses: "Количество доз",
    deadline: "Нужно до", created: "Создан", responses: "Отклики",
    comment: "Комментарий", medicalTitle: "Перед сдачей крови",
    medical: "Уточните совместимость и возможность сдачи в клинике. Платформа не даёт медицинских рекомендаций.",
    rules: "Официальные правила Службы крови", missingRules: "Официальная ссылка пока не настроена.",
  };
  const locale = ky ? "ky-KG" : "ru-RU";
  const details: [string, string][] = [
    [copy.city, request.city],
    [copy.hospital, request.hospital],
    [copy.doses, String(request.doses)],
    [copy.deadline, new Date(request.needed_until).toLocaleString(locale, { dateStyle: "long", timeStyle: "short" })],
    [copy.created, new Date(request.created_at).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" })],
    [copy.responses, String(request.responses_count ?? 0)],
  ];

  return <div className="wrap page page-narrow">
    <Link href="/requests">{copy.back}</Link>
    <article className="card" style={{ marginTop: 18 }}>
      <span className="pill pill-live">{copy.status}</span>
      <h1 className="detail-blood-title">{bloodLabel(request.blood_group, request.rh)}</h1>
      <p className="muted">{copy.intro}</p>
      <dl className="detail-grid">
        {details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      {request.comment && <div className="card card-soft"><strong>{copy.comment}</strong><p style={{ margin: "6px 0 0", overflowWrap: "anywhere" }}>{request.comment}</p></div>}
    </article>
    <div style={{ marginTop: 14 }}><RequestResponse requestId={request.id} lang={ky ? "ky" : "ru"}/></div>
    <section className="card card-soft" style={{ marginTop: 14 }}>
      <h2>{copy.medicalTitle}</h2>
      <p>{copy.medical}</p>
      {rules ? <a href={rules} target="_blank" rel="noreferrer">{copy.rules}</a> : <span className="muted">{copy.missingRules}</span>}
    </section>
    <div style={{ marginTop: 14 }}><ReportForm id={request.id} lang={ky ? "ky" : "ru"}/></div>
  </div>;
}
