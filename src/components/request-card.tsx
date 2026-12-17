import Link from "next/link";
import { bloodLabel } from "@/lib/constants";
import type { RequestItem } from "@/lib/queries";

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
