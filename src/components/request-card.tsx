import Link from "next/link";
import { bloodLabel } from "@/lib/constants";
import type { RequestItem } from "@/lib/queries";
import { DemoRequestActions } from "@/components/demo-request-actions";

const demoStatus: Record<string, { ru: string; ky: string }> = {
  pending_verification: { ru: "Ожидает проверки контакта", ky: "Байланыш текшерилүүдө" },
  pending_clinic_confirmation: { ru: "Ожидает клинику", ky: "Клиника ырастоодо" },
  pending_moderation: { ru: "Ожидает модератора", ky: "Модератор текшерүүдө" },
  active: { ru: "Активный пример", ky: "Активдүү мисал" },
  closed: { ru: "Закрытый пример", ky: "Жабылган мисал" },
  expired: { ru: "Истёкший пример", ky: "Мөөнөтү өткөн мисал" },
};

export function RequestCard({ item, lang = "ru" }: { item: RequestItem; lang?: string }) {
  const deadline = new Date(item.needed_until);
  const urgent = deadline.getTime() - Date.now() < 24 * 60 * 60 * 1000;
  const locale = lang === "ky" ? "ky-KG" : "ru-RU";
  return <article className="card request-card">
    <div className="blood-type">{bloodLabel(item.blood_group, item.rh)}</div>
    <div className="request-summary"><h3>{item.city} · {item.hospital}</h3><p className="request-meta">{lang === "ky" ? `${item.doses} доза · керек убакыт` : `${item.doses} доз · нужно до`} {deadline.toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" })}</p>{urgent && <span className="pill pill-warning request-urgency">{lang === "ky" ? "Мөөнөтү 24 сааттан аз" : "Нужно в течение суток"}</span>}</div>
    <Link className="btn btn-secondary" href={`/requests/${item.id}`}>{lang === "ky" ? "Өтүнүчтү көрүү" : "Подробнее"}</Link>
  </article>;
}

export function DemoRequestCard({ item, lang = "ru" }: { item: RequestItem; lang?: string }) {
  const deadline = new Date(item.needed_until);
  const locale = lang === "ky" ? "ky-KG" : "ru-RU";
  const status = demoStatus[item.status]?.[lang === "ky" ? "ky" : "ru"] || item.status;
  const seed = [...item.id].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 7);
  const digits = String(seed).padStart(9, "0").slice(-9);
  const demoPhone = `+996 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  return <article className="card request-card demo-request-card">
    <div className="blood-type">{bloodLabel(item.blood_group, item.rh)}</div>
    <div className="request-summary">
      <h3>{item.city} · {item.hospital}</h3>
      <p className="request-meta">{lang === "ky" ? `${item.doses} доза · мөөнөтү` : `${item.doses} доз · нужно до`} {deadline.toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" })}</p>
      <p className="request-meta demo-phone">{lang === "ky" ? "Демо номер (чалуу симуляциясы):" : "Демо-номер (звонок симулируется):"} {demoPhone}</p>
    </div>
    <span className="pill demo-status">{status}</span>
    <DemoRequestActions phone={demoPhone} lang={lang}/>
  </article>;
}
