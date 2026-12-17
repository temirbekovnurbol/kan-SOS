import Link from "next/link";
import { cookies } from "next/headers";
import ru from "@/messages/ru.json";
import ky from "@/messages/ky.json";
import { getRequests, getStats } from "@/lib/queries";
import { officialUrl } from "@/lib/constants";
import { RequestCard } from "@/components/request-card";
import { UiIcon } from "@/components/ui-icon";

export const dynamic = "force-dynamic";

function StepIcon({ type }: { type: "edit" | "check" | "people" }) {
  if (type === "check") return <UiIcon name="check" size={25}/>;
  if (type === "people") return <UiIcon name="users" size={25}/>;
  return <UiIcon name="pencil" size={25}/>;
}

function StatIcon({ type }: { type: "drop" | "check" | "people" | "clock" }) {
  // The CSS class keeps the legacy "people" name; the icon set calls it "users".
  return <UiIcon name={type === "people" ? "users" : type} size={34}/>;
}

function EmptyRequestsIcon() {
  return <UiIcon name="search" size={48}/>;
}

export default async function Home() {
  const lang = (await cookies()).get("lang")?.value === "ky" ? "ky" : "ru";
  const t = lang === "ky" ? ky : ru;
  const [requests, stats] = await Promise.all([getRequests({ limit: 3 }), getStats()]);
  const steps = lang === "ky"
    ? ["Сурам түзүп, байланыш номерин жазыңыз", "Модератор жарыялоого чейин сурамды текшерет", "Донор жооп берип, сизге чалат"]
    : ["Создайте запрос и укажите номер для связи", "Модератор проверит запрос перед публикацией", "Донор откликнется и позвонит вам"];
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
            <Link className="btn btn-secondary hero-secondary" href="/requests"><UiIcon name="list" size={20}/><span>{t.allRequests}</span></Link>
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
            <span className={`step-icon step-icon-${index + 1}`}><StepIcon type={index === 0 ? "edit" : index === 1 ? "check" : "people"}/></span>
              <span className="step-label"><strong>{index + 1}.</strong> {label}</span>
            </div>
            {index < steps.length - 1 && <UiIcon className="step-arrow" name="arrow" size={22}/>}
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
        <span className="medical-icon"><UiIcon name="alert" size={23}/></span>
        <strong>{lang === "ky" ? "Бул медициналык жардам эмес!" : "Это не медицинская помощь!"}</strong>
        <span className="medical-copy">{lang === "ky" ? "Шашылыш учурда ооруканага кайрылыңыз." : "В экстренной ситуации обратитесь в больницу."}</span>
        {official ? <a className="official-link" href={official} target="_blank" rel="noreferrer">{lang === "ky" ? "Расмий эрежелер" : "Официальные правила"}<span aria-hidden="true">→</span></a> : null}
      </aside>
    </div>
  </div>;
}
