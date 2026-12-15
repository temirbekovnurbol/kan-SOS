import Link from "next/link";
import { cookies } from "next/headers";
import ru from "@/messages/ru.json";
import ky from "@/messages/ky.json";
import { getRequests, getStats } from "@/lib/queries";
import { RequestCard } from "@/components/request-card";

export const dynamic = "force-dynamic";

export default async function Home() {
  const lang = (await cookies()).get("lang")?.value === "ky" ? "ky" : "ru";
  const t = lang === "ky" ? ky : ru;
  const [requests, stats] = await Promise.all([getRequests({ limit: 3 }), getStats()]);
  const steps = lang === "ky"
    ? ["Керектүү топ, шаар жана мөөнөт менен өтүнүч түзүңүз", "Номериңизди Telegram аркылуу ырастаңыз", "Өтүнүчтү көргөн донорлор менен түз байланышыңыз"]
    : ["Укажите группу крови, город и срок", "Подтвердите контакт через Telegram", "Свяжитесь с откликнувшимися донорами"];
  const metrics = stats ? (lang === "ky"
    ? [["Активдүү өтүнүчтөр", stats.active], ["Табылган кан", stats.found], ["Ырасталган донорлор", stats.donors], ["Орточо жабылуу убактысы", stats.avg_hours == null ? "—" : `${stats.avg_hours} саат`]]
    : [["Активные запросы", stats.active], ["Кровь найдена", stats.found], ["Подтверждённые доноры", stats.donors], ["Среднее время закрытия", stats.avg_hours == null ? "—" : `${stats.avg_hours} ч`]]) : [];

  return <div className="wrap">
    <section className="hero">
      <div className="hero-copy">
        <span className="eyebrow">{lang === "ky" ? "Ыктыярдуу жардам · Кыргызстан" : "Взаимопомощь · Кыргызстан"}</span>
        <h1>{lang === "ky" ? "Кан шашылыш керекпи? Өтүнүчүңүздү донорлорго жеткиребиз" : "Когда нужна кровь, важно быстро найти отклик"}</h1>
        <p>{lang === "ky" ? "Кан-SOS шашылыш өтүнүчтү жарыялап, шаарыңыздагы ылайыктуу донорлор менен байланышууга жардам берет." : "Кан-SOS помогает передать срочный запрос донорам в вашем городе и связать людей, готовых помочь."}</p>
        <div className="hero-actions">
          <Link className="btn" href="/requests/new">{t.create}</Link>
          <Link className="btn btn-secondary" href="/requests">{t.allRequests}</Link>
        </div>
        <p className="hero-note">{t.emergency}</p>
      </div>

      <aside className="hero-visual" aria-label={lang === "ky" ? "Кан-SOS тууралуу" : "О Кан-SOS"}>
        <span className="visual-kicker">{lang === "ky" ? "Жардам жакын жерде" : "Отклик может быть рядом"}</span>
        <svg className="hero-drop" viewBox="0 0 180 220" fill="none" aria-hidden="true">
          <path d="M90 8C70 43 23 94 23 139a67 67 0 1 0 134 0C157 94 110 43 90 8Z" fill="#C64E58"/>
          <path d="M58 143c3 20 14 31 34 35" stroke="#F5DADB" strokeWidth="8" strokeLinecap="round"/>
          <circle cx="90" cy="139" r="66" stroke="#F7E8E9" strokeOpacity=".15" strokeWidth="2"/>
        </svg>
        <div className="visual-bottom">
          <strong>{lang === "ky" ? "Адамдарга убакыт маанилүү" : "Каждый отклик может помочь"}</strong>
          <p>{lang === "ky" ? "Текшерилген өтүнүчтөр гана жарыяланат." : "Публикуем только запросы после проверки."}</p>
        </div>
        <div className="visual-count" aria-label={lang === "ky" ? "Активдүү өтүнүчтөр" : "Активные запросы"}>
          <strong>{stats?.active ?? "—"}</strong>
          <span>{lang === "ky" ? "активдүү өтүнүч" : "активных\nзапросов"}</span>
        </div>
      </aside>
    </section>

    {metrics.length > 0 && <section className="section metrics-section" aria-labelledby="stats-title">
      <div className="section-head"><div><span className="eyebrow">{lang === "ky" ? "Ачык маалымат" : "Открытые данные"}</span><h2 id="stats-title">{t.stats}</h2></div></div>
      <div className="stat-grid">{metrics.map(([label, value]) => <div className="card" key={String(label)}><div className="stat">{value}</div><span className="muted">{label}</span></div>)}</div>
    </section>}

    <section className="section" aria-labelledby="how-title">
      <div className="section-head"><div><span className="eyebrow">{lang === "ky" ? "Үч жөнөкөй кадам" : "Три понятных шага"}</span><h2 id="how-title">{t.how}</h2></div></div>
      <div className="section-grid">
        {steps.map((text, i) => <article className="card step-card" key={text}><span className="step-mark">{i + 1}</span><p>{text}</p></article>)}
      </div>
      <p className="section-footnote">{lang === "ky" ? "Модерациядан кийин шаар, кан тобу жана резусу дал келген ырасталган донорлорго Telegram аркылуу билдирүү жөнөтүлөт." : "После проверки Telegram уведомление получают подтверждённые доноры с подходящей группой крови, резусом и городом."}</p>
    </section>

    <section className="section" aria-labelledby="latest-title">
      <div className="section-head"><div><span className="eyebrow">{lang === "ky" ? "Жардамга муктаждар" : "Тем, кому нужна помощь"}</span><h2 id="latest-title">{t.latest}</h2></div><Link href="/requests">{t.allRequests}</Link></div>
      {requests.length ? <div className="request-list">{requests.map(item => <RequestCard key={item.id} item={item} lang={lang}/>)}</div> : <div className="empty-state"><h3>{t.empty}</h3><p>{lang === "ky" ? "Жаңы өтүнүчтөр жарыяланганда бул жерден көрөсүз." : "Новые обращения появятся здесь после проверки."}</p><Link className="btn btn-secondary" href="/requests">{t.allRequests}</Link></div>}
    </section>
  </div>;
}
