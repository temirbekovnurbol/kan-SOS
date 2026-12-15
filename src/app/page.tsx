import Link from "next/link";
import { cookies } from "next/headers";
import ru from "@/messages/ru.json";
import ky from "@/messages/ky.json";
import { getRequests, getStats } from "@/lib/queries";
import { officialUrl } from "@/lib/constants";
import { RequestCard } from "@/components/request-card";

export const dynamic = "force-dynamic";

function StepIcon({ type }: { type: "edit" | "telegram" | "people" }) {
  if (type === "telegram") return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="m5 15.2 21-8.1-5.2 19.5-6.1-6.2-3.4 3.1.6-6.2 10.3-7.1-12.7 5.5-4.5-.5Z" fill="currentColor"/></svg>;
  if (type === "people") return <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="9" r="5" fill="currentColor"/><circle cx="6.5" cy="12" r="3.5" fill="currentColor"/><circle cx="25.5" cy="12" r="3.5" fill="currentColor"/><path d="M7 25v-2.2a9 9 0 0 1 18 0V25H7Z" fill="currentColor"/><path d="M2 23v-1.5a5 5 0 0 1 4-4.9M30 23v-1.5a5 5 0 0 0-4-4.9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>;
  return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="m7 22 14-14 5 5-14 14H7v-5Z" fill="currentColor"/><path d="m19 10 3-3a2.8 2.8 0 0 1 4 4l-3 3M6 26h21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>;
}

function StatIcon({ type }: { type: "drop" | "check" | "people" | "clock" }) {
  if (type === "check") return <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="currentColor"/><path d="m11.5 20.5 5.6 5.2L28.5 14" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
  if (type === "people") return <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="12" r="6" fill="currentColor"/><circle cx="7.5" cy="15" r="4" fill="currentColor"/><circle cx="32.5" cy="15" r="4" fill="currentColor"/><path d="M8 32v-3a12 12 0 0 1 24 0v3H8Z" fill="currentColor"/><path d="M2.5 29v-2a6 6 0 0 1 5-6M37.5 29v-2a6 6 0 0 0-5-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/></svg>;
  if (type === "clock") return <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="3.5"/><path d="M20 10v10l7 4" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
  return <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3C16 10 7 20 7 28a13 13 0 0 0 26 0C33 20 24 10 20 3Z" fill="currentColor"/><path d="M14.5 27c.5 3.5 2.3 5.2 5.5 6" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="2.5" strokeLinecap="round"/></svg>;
}

function EmptyRequestsIcon() {
  return <svg viewBox="0 0 180 104" aria-hidden="true">
    <path d="M16 39h35M5 52h34M18 65h32M129 39h35M140 52h35M128 65h36" stroke="#d9dff7" strokeWidth="5" strokeLinecap="round"/>
    <rect x="49" y="10" width="80" height="83" rx="13" fill="#e8eaff"/>
    <rect x="63" y="27" width="51" height="7" rx="3.5" fill="#8193ed"/>
    <rect x="63" y="42" width="42" height="6" rx="3" fill="#a9b4f2"/>
    <rect x="63" y="56" width="48" height="6" rx="3" fill="#a9b4f2"/>
    <circle cx="120" cy="75" r="19" fill="#fff" stroke="#7689e8" strokeWidth="4"/>
    <path d="M120 64v12l8 5" fill="none" stroke="#7689e8" strokeWidth="3.5" strokeLinecap="round"/>
  </svg>;
}

export default async function Home() {
  const lang = (await cookies()).get("lang")?.value === "ky" ? "ky" : "ru";
  const t = lang === "ky" ? ky : ru;
  const [requests, stats] = await Promise.all([getRequests({ limit: 3 }), getStats()]);
  const steps = lang === "ky"
    ? ["Өтүнүч түзүңүз", "Telegram аркылуу байланышты ырастаңыз", "Жооп берген донорлор менен байланышыңыз"]
    : ["Создайте запрос на кровь", "Подтвердите контакт в Telegram", "Свяжитесь с откликнувшимися"];
  const statsData = lang === "ky"
    ? [
      { label: "Активдүү өтүнүчтөр", value: stats?.active ?? "—", icon: "drop" as const },
      { label: "Кан табылган өтүнүчтөр", value: stats?.found ?? "—", icon: "check" as const },
      { label: "Ырасталган донорлор", value: stats?.donors ?? "—", icon: "people" as const },
      { label: "Орточо жабылуу убактысы", value: stats?.avg_hours == null ? "—" : `${stats.avg_hours} саат`, icon: "clock" as const },
    ]
    : [
      { label: "Активные запросы", value: stats?.active ?? "—", icon: "drop" as const },
      { label: "Кровь найдена", value: stats?.found ?? "—", icon: "check" as const },
      { label: "Подтверждённые доноры", value: stats?.donors ?? "—", icon: "people" as const },
      { label: "Среднее время закрытия", value: stats?.avg_hours == null ? "—" : `${stats.avg_hours} ч`, icon: "clock" as const },
    ];
  const official = officialUrl();

  return <div className="home-page">
    <section className="hero-banner">
      <div className="hero-image" aria-hidden="true"/>
      <div className="hero-overlay" aria-hidden="true"/>
      <div className="wrap hero-content">
        <div className="hero-copy">
          <h1>{lang === "ky" ? <>Кан шашылыш керекпи?<span> Донордук кан.</span></> : <>Срочно нужна<span> донорская кровь?</span></>}</h1>
          <p>{lang === "ky" ? "Кан-SOS шаарыңыздагы донорлорду тез табууга жардам берет." : "Кан-SOS поможет быстро найти доноров в вашем городе."}</p>
          <div className="hero-actions">
            <Link className="btn hero-primary" href="/requests/new"><StatIcon type="drop"/><span>{t.create}</span><span aria-hidden="true">→</span></Link>
            <Link className="btn btn-secondary hero-secondary" href="/requests"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/></svg><span>{t.allRequests}</span></Link>
          </div>
        </div>
      </div>
    </section>

    <div className="wrap home-content">
      <section className="how-section" aria-labelledby="how-title">
        <div className="how-intro"><h2 id="how-title">{t.how}</h2><p>{lang === "ky" ? "Болгону 3 жөнөкөй кадам:" : "Всего 3 простых шага:"}</p></div>
        <div className="steps-row">
          {steps.map((label, index) => <div className="step-wrap" key={label}>
            <div className="step-item">
              <span className={`step-icon step-icon-${index + 1}`}><StepIcon type={index === 0 ? "edit" : index === 1 ? "telegram" : "people"}/></span>
              <span className="step-label"><strong>{index + 1}.</strong> {label}</span>
            </div>
            {index < steps.length - 1 && <svg className="step-arrow" viewBox="0 0 32 18" aria-hidden="true"><path d="M2 9h24m-7-7 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
          </div>)}
        </div>
      </section>

      <section className="stats-strip" aria-label={lang === "ky" ? "Кан-SOS статистикасы" : "Статистика Кан-SOS"}>
        {statsData.map((stat, index) => <article className="stat-card" key={stat.label}>
          <span className={`stat-icon stat-icon-${stat.icon}`}><StatIcon type={stat.icon}/></span>
          <div className="stat-copy"><span>{stat.label}</span><strong>{stat.value}</strong></div>
        </article>)}
      </section>

      <section className="latest-panel" aria-labelledby="latest-title">
        <header className="latest-head">
          <div><h2 id="latest-title">{t.latest}</h2><p>{lang === "ky" ? "Учурдагы актуалдуу өтүнүчтөр" : "Актуальные обращения на данный момент"}</p></div>
          <Link className="btn latest-all" href="/requests"><span>{t.allRequests}</span><span aria-hidden="true">→</span></Link>
        </header>
        {requests.length ? <div className="latest-list">{requests.map(item => <RequestCard key={item.id} item={item} lang={lang}/>)}</div> : <div className="latest-empty">
          <EmptyRequestsIcon/>
          <h3>{t.empty}</h3>
          <p>{lang === "ky" ? "Кийинчерээк текшериңиз же өтүнүч түзүңүз." : "Проверьте позже или создайте запрос"}</p>
          <Link className="btn latest-create" href="/requests/new">{t.create}</Link>
        </div>}
      </section>

      <aside className="medical-banner">
        <span className="medical-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2 1.7 20h20.6L12 2Z" fill="currentColor"/><path d="M12 8v5m0 3.2v.1" stroke="#fff" strokeWidth="2.3" strokeLinecap="round"/></svg></span>
        <strong>{lang === "ky" ? "Бул медициналык жардам эмес!" : "Это не медицинская помощь!"}</strong>
        <span className="medical-copy">{lang === "ky" ? "Шашылыш учурда ооруканага кайрылыңыз." : "В экстренной ситуации обратитесь в больницу."}</span>
        {official ? <a className="official-link" href={official} target="_blank" rel="noreferrer">{lang === "ky" ? "Расмий эрежелер" : "Официальные правила"}<span aria-hidden="true">→</span></a> : null}
      </aside>
    </div>
  </div>;
}
