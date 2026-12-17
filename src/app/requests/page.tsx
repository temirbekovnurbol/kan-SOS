import Link from "next/link";
import { cookies } from "next/headers";
import { getDemoRequests, getRequests } from "@/lib/queries";
import { DemoRequestCard, RequestCard } from "@/components/request-card";
import { CITIES, BLOOD_GROUPS, GROUP_LABEL } from "@/lib/constants";
import ru from "@/messages/ru.json";
import ky from "@/messages/ky.json";

export const dynamic = "force-dynamic";
export default async function Requests({ searchParams }: { searchParams: Promise<{ city?: string; group?: string; rh?: string; order?: string }> }) {
  const f = await searchParams;
  const lang = (await cookies()).get("lang")?.value === "ky" ? "ky" : "ru";
  const t = lang === "ky" ? ky : ru;
  const filters = { city: CITIES.find(x => x === f.city), group: BLOOD_GROUPS.find(x => x === f.group), rh: f.rh === "+" || f.rh === "-" ? f.rh : undefined, order: f.order };
  const [rows, demoRows] = await Promise.all([getRequests(filters), getDemoRequests({ ...filters, limit: 18 })]);
  const hasFilters = Boolean(f.city || f.group || f.rh || (f.order && f.order !== "newest"));
  return <div className="wrap page">
    <div className="section-head"><div><span className="eyebrow">{lang === "ky" ? "Жарыяланган өтүнүчтөр" : "Опубликованные обращения"}</span><h1>{t.allRequests}</h1><p className="muted">{lang === "ky" ? "Өтүнүчтөр шаар, кан тобу жана керектүү мөөнөт боюнча көрсөтүлөт." : "Подберите запрос по городу, группе крови и сроку."}</p></div><Link className="btn" href="/requests/new">{t.create}</Link></div>
    <form className="card grid filter-grid" action="/requests">
      <label className="field">{t.city}<select name="city" defaultValue={f.city || ""}><option value="">{lang === "ky" ? "Бардык шаарлар" : "Все города"}</option>{CITIES.map(x => <option key={x} value={x}>{x}</option>)}</select></label>
      <label className="field">{t.blood}<select name="group" defaultValue={f.group || ""}><option value="">{lang === "ky" ? "Бардык топтор" : "Все группы"}</option>{BLOOD_GROUPS.map(x => <option key={x} value={x}>{GROUP_LABEL[x]}</option>)}</select></label>
      <label className="field">{t.rh}<select name="rh" defaultValue={f.rh || ""}><option value="">{lang === "ky" ? "Баары" : "Любой"}</option><option value="+">+ {lang === "ky" ? "оң" : "положительный"}</option><option value="-">− {lang === "ky" ? "терс" : "отрицательный"}</option></select></label>
      <label className="field">{lang === "ky" ? "Ирети" : "Сортировка"}<select name="order" defaultValue={f.order || "newest"}><option value="newest">{lang === "ky" ? "Жаңылары" : "Сначала новые"}</option><option value="urgent">{lang === "ky" ? "Мөөнөтү жакын" : "Сначала ближайший срок"}</option></select></label>
      <div className="filter-actions form-wide"><button className="btn" type="submit">{lang === "ky" ? "Көрсөтүү" : "Применить фильтры"}</button>{hasFilters && <Link className="btn btn-secondary" href="/requests">{lang === "ky" ? "Тазалоо" : "Сбросить"}</Link>}</div>
    </form>
    <section className="section" aria-live="polite">
      {rows.length ? <><p className="muted">{lang === "ky" ? `Табылды: ${rows.length}` : `Запросов: ${rows.length}`}</p><div className="request-list">{rows.map(x => <RequestCard key={x.id} item={x} lang={lang}/>)}</div></> : <div className="empty-state"><h2>{hasFilters ? (lang === "ky" ? "Бул шарттарга ылайык өтүнүч жок" : "По этим условиям запросов нет") : t.empty}</h2><p>{lang === "ky" ? "Фильтрлерди өзгөртүңүз же кийинчерээк кайра караңыз." : "Измените фильтры или вернитесь позже."}</p>{hasFilters && <Link className="btn btn-secondary" href="/requests">{lang === "ky" ? "Бардык өтүнүчтөр" : "Показать все запросы"}</Link>}</div>}
    </section>
    {demoRows.length > 0 && <section className="section demo-requests-section" aria-labelledby="demo-requests-title">
      <div className="demo-requests-notice">
        <span className="pill demo-request-badge">{lang === "ky" ? "ДЕМО МИСАЛДАР" : "ДЕМО-ПРИМЕРЫ"}</span>
        <h2 id="demo-requests-title">{lang === "ky" ? "Окуу үчүн тесттик өтүнүчтөр" : "Тестовые заявки для просмотра"} <span className="muted">({demoRows.length})</span></h2>
        <p>{lang === "ky" ? "Бул маалымат көрсөтүү үчүн гана ойдон чыгарылган. Жооп берүү жана чалуу баскычтары симуляцияланат: базага маалымат жөнөтүлбөйт жана чыныгы чалуу болбойт." : "Все записи вымышлены и предназначены только для показа. Кнопки отклика и звонка работают как демонстрация: данные не отправляются в базу, реальный вызов не выполняется."}</p>
      </div>
      <div className="request-list">{demoRows.map(item => <DemoRequestCard key={item.id} item={item} lang={lang}/>)}</div>
    </section>}
  </div>;
}
