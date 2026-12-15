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

  return <div className="wrap">
    <section className="hero">
      <div className="hero-copy">
        <span className="eyebrow">{lang === "ky" ? "Кыргызстандагы ыктыярдуу жардам" : "Взаимопомощь в Кыргызстане"}</span>
        <h1>{lang === "ky" ? "Кан шашылыш керекпи? Өтүнүчтү донорлорго жеткириңиз" : "Когда нужна кровь, важно быстро найти отклик"}</h1>
        <p>{lang === "ky" ? "Кан-SOS шашылыш өтүнүчтү жарыялап, донорлор менен байланышууга жардам берет." : "Кан-SOS помогает опубликовать срочный запрос и найти людей, готовых откликнуться."}</p>
        <div className="hero-actions"><Link className="btn" href="/requests">{t.allRequests}</Link><Link className="btn btn-secondary" href="/donor">{t.navDonor}</Link></div>
        <p className="hero-note">{t.emergency}</p>
      </div>
      <aside className="hero-aside"><span className="pill">{lang === "ky" ? "Кан-SOS кандай жардам берет" : "Как помогает Кан-SOS"}</span><strong>{lang === "ky" ? "Жөнөкөй жана ачык жол" : "Понятный путь к отклику"}</strong><p>{lang === "ky" ? "Өтүнүч түзүңүз, маалыматыңызды текшериңиз жана медицина кызматкерлеринин көрсөтмөсүн аткарыңыз." : "Создайте запрос, подтвердите контакт и следуйте указаниям медицинских специалистов."}</p></aside>
    </section>

    <section className="section">
      <div className="section-head"><h2>{t.how}</h2></div>
      <div className="section-grid">
        {[lang === "ky" ? "Керектүү топ, шаар жана мөөнөт менен өтүнүч түзүңүз" : "Создайте запрос: группа крови, город и срок", lang === "ky" ? "Телефон номериңизди Telegram аркылуу ырастаңыз" : "Подтвердите номер телефона через Telegram", lang === "ky" ? "Өтүнүчтү көргөн донорлор менен түз байланышта болуңуз" : "Свяжитесь с откликнувшимися донорами напрямую"].map((text, i) => <article className="card step-card" key={text}><span className="step-mark">{i + 1}</span><p>{text}</p></article>)}
      </div>
      <p className="muted" style={{ marginTop: 14 }}>{lang === "ky" ? "Модерациядан кийин ошол шаардагы тобу жана резусу ырасталган донорлорго Telegram аркылуу билдирүү жөнөтүлөт." : "После проверки запрос увидят и получат в Telegram подтверждённые доноры с совпадающей группой, резусом и городом."}</p>
    </section>

    {stats && <section className="section">
      <div className="section-head"><h2>{t.stats}</h2></div>
      <div className="stat-grid">{[["Закрыто: кровь найдена", stats.found], ["Активные запросы", stats.active], ["Подтверждённые доноры", stats.donors], ["Среднее время закрытия", stats.avg_hours == null ? "—" : `${stats.avg_hours} ч`]].map(([label, value]) => <div className="card" key={String(label)}><div className="stat">{value}</div><span className="muted">{label}</span></div>)}</div>
    </section>}

    <section className="section">
      <div className="section-head"><h2>{t.latest}</h2><Link href="/requests">{t.allRequests}</Link></div>
      {requests.length ? <div className="request-list">{requests.map(item => <RequestCard key={item.id} item={item}/>)}</div> : <div className="empty-state"><h3>{t.empty}</h3><p>{lang === "ky" ? "Азыр жарыяланган активдүү өтүнүчтөр жок." : "Сейчас нет опубликованных активных запросов."}</p><Link className="btn btn-secondary" href="/requests">{t.allRequests}</Link></div>}
    </section>
  </div>;
}
