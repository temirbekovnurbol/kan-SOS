import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import ru from "@/messages/ru.json";
import ky from "@/messages/ky.json";
import { officialUrl } from "@/lib/constants";
import { SiteHeader } from "@/components/site-header";
import Link from "next/link";
import { UiIcon } from "@/components/ui-icon";

export const metadata: Metadata = {
  title: "Кан-SOS — поиск доноров",
  description: "Срочные запросы на донорскую помощь в Кыргызстане",
  robots: { index: true, follow: true },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const lang = jar.get("lang")?.value === "ky" ? "ky" : "ru";
  const t = lang === "ky" ? ky : ru;

  return <html lang={lang}><body>
    <SiteHeader lang={lang} labels={{ home: t.brand, requests: t.navRequests, about: t.navAbout, create: t.create }}/>
    <main>{children}</main>
    <footer className="footer">
      <div className="wrap footer-inner">
        <div className="footer-about">
          <strong>Кан-SOS</strong>
          <p>{lang === "ky"
            ? "Кыргызстанда кан донорлоруна муктаж адамдар менен жардам берүүгө даяр донорлорду байланыштырган платформа. Сервис медициналык жардамды алмаштырбайт; донорлук боюнча чечимди медициналык адис кабыл алат."
            : "Платформа помогает людям, которым нужна донорская кровь, найти потенциальных доноров в Кыргызстане и связаться напрямую. Кан-SOS не заменяет медицинскую помощь; решение о донорстве принимает медицинский специалист."}</p>
        </div>
        <nav className="footer-links" aria-label={lang === "ky" ? "Кошумча маалымат" : "Дополнительная информация"}>
          <Link href="/privacy">{t.privacy}</Link>
          <Link href="/about">{t.navAbout}</Link>
          {officialUrl() ? <a href={officialUrl()} target="_blank" rel="noreferrer">{t.official}</a> : null}
        </nav>
        <p className="footer-slogan"><UiIcon name="heart" size={18}/>{lang === "ky" ? "Кан-SOS — бирге биз көбүрөөк жардам бере алабыз." : "Кан-SOS — вместе мы можем больше!"}</p>
      </div>
    </footer>
  </body></html>;
}
