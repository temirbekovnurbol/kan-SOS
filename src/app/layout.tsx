import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import "./globals.css";
import ru from "@/messages/ru.json";
import ky from "@/messages/ky.json";
import { botUrl, officialUrl } from "@/lib/constants";
import { Preferences } from "./preferences";
export const metadata:Metadata={title:"Кан-SOS — поиск доноров",description:"Срочные запросы на донорскую помощь в Кыргызстане",robots:{index:true,follow:true}};
export default async function RootLayout({children}:{children:React.ReactNode}){const jar=await cookies();const lang=jar.get("lang")?.value==="ky"?"ky":"ru";const t=lang==="ky"?ky:ru;return <html lang={lang}><body><header className="site-header"><nav className="wrap"><Link className="brand" href="/" aria-label="Кан-SOS — главная"><span className="brand-mark" aria-hidden="true">К</span><span>Кан-SOS</span></Link><div className="links"><Link href="/requests">{t.navRequests}</Link><Link href="/donor">{t.navDonor}</Link><Link href="/about">{t.navAbout}</Link><Link className="btn nav-cta" href="/requests/new">{t.create}</Link><Preferences lang={lang}/></div></nav></header><main>{children}</main><footer className="footer"><div className="wrap footer-inner"><p>{t.emergency}</p><div className="footer-links"><Link href="/privacy">{t.privacy}</Link><Link href="/about">{t.navAbout}</Link>{officialUrl()?<a href={officialUrl()} target="_blank" rel="noreferrer">{t.official}</a>:null}</div></div></footer></body></html>}
