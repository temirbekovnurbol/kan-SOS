import Link from "next/link";
import { bloodLabel } from "@/lib/constants";
import type { RequestItem } from "@/lib/queries";

export function RequestCard({ item }: { item: RequestItem }) {
  const deadline = new Date(item.needed_until);
  const urgent = deadline.getTime() - Date.now() < 24 * 60 * 60 * 1000;
  return <article className="card request-card">
    <div className="blood-type">{bloodLabel(item.blood_group, item.rh)}</div>
    <div><h3>{item.city} · {item.hospital}</h3><p className="request-meta">{item.doses} доз · нужно до {deadline.toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short" })}</p>{urgent && <span className="pill pill-live" style={{ marginTop: 7 }}>Срок — менее суток</span>}</div>
    <Link className="btn btn-secondary" href={`/requests/${item.id}`}>Подробнее</Link>
  </article>;
}
