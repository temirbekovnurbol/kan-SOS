import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import "./globals.css";
import ru from "@/messages/ru.json";
import ky from "@/messages/ky.json";
import { botUrl, officialUrl } from "@/lib/constants";
import { Preferences } from "./preferences";
export const metadata:Metadata={title:"Кан-SOS — поиск доноров",description:"Срочные запросы на донорскую помощь в Кыргызстане",robots:{index:true,follow:true}};
export default async function RootLayout({children}:{children:React.ReactNode}){const jar=await cookies();const lang=jar.get("lang")?.value==="ky"?"ky":"ru";const t=lang==="ky"?ky:ru;return <html lang={lang}><body><header className="site-header"><nav className="wrap"><Link className="brand" href="/" aria-label="Кан-SOS — главная"><span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 28" fill="none"><path d="M12 1.8C9.4 6.2 3.7 12.4 3.7 17.4a8.3 8.3 0 1 0 16.6 0C20.3 12.4 14.6 6.2 12 1.8Z" fill="currentColor"/><path d="M8.4 18.1c.3 2.1 1.5 3.2 3.5 3.7" stroke="#b83e49" strokeWidth="1.8" strokeLinecap="round"/></svg></span><span>Кан-SOS</span></Link><div className="links"><Link href="/requests">{t.navRequests}</Link><Link href="/donor">{t.navDonor}</Link><Link href="/about">{t.navAbout}</Link><Link className="btn nav-cta" href="/requests/new">{t.create}</Link><Preferences lang={lang}/></div></nav></header><main>{children}</main><footer className="footer"><div className="wrap footer-inner"><p>{t.emergency}</p><div className="footer-links"><Link href="/privacy">{t.privacy}</Link><Link href="/about">{t.navAbout}</Link>{officialUrl()?<a href={officialUrl()} target="_blank" rel="noreferrer">{t.official}</a>:null}</div></div></footer></body></html>}
